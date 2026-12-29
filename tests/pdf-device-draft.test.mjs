import test from 'node:test';
import assert from 'node:assert/strict';
import {deviceDraftRoute,matchesDeviceDraft,deviceDraftLink} from '../worker/device-draft-route.js';
import {browserEvidence,candidateRows,compareCandidates,localCommercial,manualCommercialCandidate} from '../management-pdf-draft/local-evidence.mjs';
function ev(pages){return browserEvidence({sha256:'a'.repeat(64),byteLength:100,pageCount:pages.length,pages:pages.map((rows,i)=>({page:i+1,lines:rows.map((text,j)=>({text,line:j+1}))}))})}
test('device draft never returns trusted evidence, unknown quantity stays held, historical terms excluded',()=>{
 const a=ev([['Item #: 6','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Currency CAD','Delivery destination: Sample office'],['Currency EUR','Delivery destination: Historical depot']]);
 const b=ev([['Width Height','W/mm H/mm QTY',"In'' In''",'16 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50'],['Currency CAD','Named place: Sample warehouse']]);
 const r=candidateRows(a,'item-block',[1]),o=candidateRows(b,'inch-table',[1]),c=compareCandidates(r,o);
 assert.equal(c.requested,2);assert.equal(c.offered,2);assert.equal(c.geometryCandidates[0].requested,2);assert.equal(c.verified,false);assert.equal(c.priceComparable,false);
 assert.equal(localCommercial(a,[2]).destination.value,'Sample office');assert.equal(localCommercial(a,[2]).currency.value,'CAD');
 assert.equal(candidateRows(ev([['Poz: 001, A Poz: 002, A','Adt: 1 Adt: 1']]),'drawing-system',[1]).quantity,null);
 assert.throws(()=>candidateRows({...a,schema:'werkar-native-pdf-evidence-v1'},'item-block',[1]),/candidate/)
});
test('device draft gate is off by default and every asset is authenticated, role scoped, no POST or network CSP',async()=>{
 let reads=0,lookups=0;
 const env={ASSETS:{fetch:async()=>{reads++;return new Response('asset')}}};
 const req=new Request('https://stage.example/management-pdf-draft/vendor/pdf.worker.min.mjs');
 const auth=async()=>{lookups++;return {roles:['procurement']}};
 assert.equal(matchesDeviceDraft('/management-pdf-draft/vendor/pdf.worker.min.mjs'),true);
 assert.equal((await deviceDraftRoute(req,env,auth)).status,404);assert.equal(lookups,0);
 env.PDF_DEVICE_DRAFT_ENABLED='true';
 assert.equal((await deviceDraftRoute(req,env,async()=>null)).status,401);
 assert.equal((await deviceDraftRoute(req,env,async()=>({roles:['finance']}))).status,403);
 assert.equal((await deviceDraftRoute(new Request(req.url,{method:'POST'}),env,auth)).status,405);
 assert.equal((await deviceDraftRoute(new Request('https://stage.example/management-pdf-draft/unknown'),env,auth)).status,404);
 assert.equal(reads,0);
 const r=await deviceDraftRoute(req,env,auth);assert.equal(r.status,200);assert.equal(reads,1);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.doesNotMatch(r.headers.get('content-security-policy'),/unsafe-eval/);
 env.ASSETS.fetch=async()=>new Response(null,{status:302,headers:{location:'https://other.example/secret'}});
 assert.equal((await deviceDraftRoute(req,env,auth)).status,404)
});

test('actual Worker dispatcher gates draft routes in every state without exposing ASSETS',async()=>{
 const {default:worker}=await import('../worker/index.js');
 let reads=0;const env={ASSETS:{fetch:async()=>{reads++;return new Response('asset')}},AUTH_PROVIDER:'google'};
 for(const suffix of ['/management-pdf-draft','/management-pdf-draft/','/management-pdf-draft/vendor/pdf.worker.min.mjs']){
  assert.equal((await worker.fetch(new Request('https://stage.example'+suffix),env)).status,404);
  const result=await worker.fetch(new Request('https://stage.example'+suffix),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'});
  assert.equal(result.status,suffix.endsWith('.mjs')?401:303);
  if(result.status===303)assert.equal(result.headers.get('location'),'/auth/google/start?draft=pdf&lang=en');
 }
 assert.equal((await worker.fetch(new Request('https://stage.example/%6danagement-pdf-draft/index.html'),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'})).status,404);
 for(const lang of ['tr','en','de','fr']){
  for(const suffix of ['', '/', '/index.html']){
   const r=await worker.fetch(new Request('https://stage.example/management-pdf-draft'+suffix+'?lang='+lang),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'});
   assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/auth/google/start?draft=pdf&lang='+lang);
   assert.equal(r.headers.get('cache-control'),'private, no-store');
  }
 }
 const hostile=await worker.fetch(new Request('https://stage.example/management-pdf-draft/?lang=https://other.example'),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'});
 assert.equal(hostile.headers.get('location'),'/auth/google/start?draft=pdf&lang=en');
 assert.equal((await worker.fetch(new Request('https://stage.example/management-pdf-draft/', {method:'HEAD'}),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'})).status,401);
 assert.equal(reads,0)
});

test('management entry link only appears when enabled and authorized, with four language paths',()=>{
 const actor={roles:['procurement']},env={PDF_DEVICE_DRAFT_ENABLED:'true'};
 assert.equal(deviceDraftLink({},actor,new URL('https://stage.example/management?lang=tr')),null);
 assert.equal(deviceDraftLink(env,{roles:['finance']},new URL('https://stage.example/management?lang=tr')),null);
 for(const lang of ['tr','en','de','fr']){const x=deviceDraftLink(env,actor,new URL('https://stage.example/management?lang='+lang));assert.equal(x.href,'/management-pdf-draft/?lang='+lang);assert.ok(x.label)}
});

test('mixed visual columns and rotated annotations hold quantities and geometry while preserving source candidates',()=>{
 const e=ev([['Item #: 1   Item #: 2','Quantity: 1   Quantity: 2','Frame Dimensions:   Frame Dimensions:','W: 12 x H: 24 inch W: 14 x H: 28 inch'],['Item #: 3','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 x H: 24 inch']]);
 const a=candidateRows(e,'item-block',[1,2]);
 assert.deepEqual(a.issues,['column-review']);assert.equal(a.rows.length,1);assert.equal(a.quantity,null);
 const b=ev([['Poz: 003, SAMPLE','Adt: 2']]);b.pages[0].issues=['rotated-text-review'];
 const c=candidateRows(b,'drawing-system',[1]);assert.equal(c.quantity,null);assert.equal(c.rows.length,1);assert.ok(c.issues.includes('rotated-text-review'));
 assert.deepEqual(compareCandidates(a,c).geometryCandidates,[]);
 assert.equal(compareCandidates(a,c).difference,null);
 const d=ev([['Currency CAD']]);d.pages[0].issues=['rotated-text-review'];
 assert.equal(localCommercial(d,[1]).currency.value,null);
});

test('explicit installation service is deduplicated without contributing to item quantity; conflicts hold',()=>{
 const item=['Item #: 1','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 x H: 24 inch'];
 const service=['Item #: 2','INSTALLATION','Quantity: 1'];
 const r=candidateRows(ev([[...item,...service,...service]]),'item-block',[1]);
 assert.equal(r.quantity,2);assert.equal(r.services.length,1);assert.equal(r.services[0].page,1);
 const bad=candidateRows(ev([[...item,...service,'Item #: 2','INSTALLATION','Quantity: 2']]),'item-block',[1]);assert.equal(bad.quantity,null);assert.ok(bad.issues.includes('duplicate-position'));
});

test('source drawing pairs preserve provenance but an incomplete page cannot supply a total or geometry comparison',()=>{
 const e=ev([['Poz: 001, SAMPLE Poz: 002, SAMPLE','Adt: 1 Adt: 2']]);
 e.pages[0].drawingBlockLines=[{line:1,text:'Poz: 001, SAMPLE'},{line:2,text:'Adt: 1'}];
 e.pages[0].drawingIncomplete=true;
 const r=candidateRows(e,'drawing-system',[1]);assert.equal(r.quantity,null);assert.equal(r.rows.length,1);assert.equal(r.rows[0].page,1);assert.equal(r.rows[0].geometry,null);assert.ok(r.issues.includes('drawing-review'));
 const x=compareCandidates(r,r);assert.equal(x.difference,null);assert.deepEqual(x.geometryCandidates,[]);
});


test('manual commercial candidate is bounded, page-selected, separate and untrusted',()=>{
 const a={field:'currency',value:'CAD',page:2,selectedPages:[2,3],pageCount:4};
 const v=manualCommercialCandidate(a);assert.equal(v.value,'CAD');assert.equal(v.page,2);assert.equal(v.manual,true);assert.equal(v.verified,false);assert.equal(v.priceComparable,false);
 for(const x of [{value:''},{page:1},{page:5},{value:'INVALID'},{field:'arbitrary'},{selectedPages:[]},{selectedPages:[2,2]},{field:'destination',value:'a'.repeat(241)},{field:'destination',value:'bad\nvalue'}])assert.throws(()=>manualCommercialCandidate({...a,...x}));
 assert.equal(manualCommercialCandidate({...a,field:'destination',value:'  Sample location  '}).value,'Sample location');
 const e=ev([['Currency CAD'],['Currency EUR']]);const c=localCommercial(e,[1,2]);assert.equal(c.currency.conflict,true);manualCommercialCandidate({...a,value:'USD'});assert.equal(c.currency.conflict,true);assert.equal(c.currency.value,null);
});
test('labelled supplier aggregate totals do not imply currency from dollar sign, and conflicts remain held',()=>{
 const e=ev([['Total Qty 4 Subtotal 2,400.00','Discount -200.00','Net Total 2,200.00','GST : 2,200.71 x 5% 110.00','Total $2,310.00']]);
 const c=localCommercial(e,[1]);assert.equal(c.reportedQty.value,'4');assert.equal(c.subtotal.value,'2,400.00');assert.equal(c.discount.value,'-200.00');assert.equal(c.netTotal.value,'2,200.00');assert.equal(c.taxAmount.value,'110.00');assert.equal(c.total.value,'$2,310.00');assert.equal(c.currency.value,null);assert.equal(c.total.page,1);
 const d=localCommercial(ev([['Currency USD — VAT excluded (export)','Delivery term EXW Sample','QTY (pcs) AMOUNT (USD)','TOTAL 3 4.50 10.00 890.00','GRAND TOTAL (USD, VAT 890.00']]),[1]);assert.equal(d.reportedQty.value,'3');assert.equal(d.total.value,'890.00');assert.equal(d.currency.value,'USD');assert.equal(d.tax.value,'excluded');
 const x=localCommercial(ev([['Total 1,000.00'],['Total 2,000.00']]),[1,2]);assert.ok(x.total.conflict);assert.equal(x.total.value,null);
});
test('explicit request terms and supplier exclusions are role-sensitive and retain source candidates only',()=>{
 const e=ev([['Base quotation: DAP, Incoterms 2020. If possible, provide an alternative DDP quotation including Canadian import','Door-to-door cargo insurance is mandatory. Clearly specify coverage','Include and itemize export crating, loading, international freight']]);
 const r=localCommercial(e,[1],true,true);assert.equal(r.incoterm.value,'DAP');assert.equal(r.insurance.value,'required');assert.equal(r.freight.value,'required');
 assert.equal(localCommercial(e,[1],true,false).incoterm.value,null);
 const s=localCommercial(ev([['Customer: Sample Supply Only','Prices valid until Jan 1 2027.','✕ Factory glazing','Site survey, shipping insurance, customs clearance and duties at destination are not included.']]),[1],true,false);
 assert.equal(s.siteInstallation.value,'excluded');assert.equal(s.factoryGlazing.value,'excluded');assert.equal(s.insurance.value,'excluded');assert.equal(s.customs.value,'excluded');assert.equal(s.validUntil.value,'Jan 1 2027');
});

test('explicit position prices need same-page unique position, currency and exact quantity arithmetic; ambiguous trailing amount never inferred',()=>{
 const header=['Width Height','W/mm H/mm QTY',"In'' In''",'6 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50'];
 const base=candidateRows(ev([header]),'inch-table',[1]);assert.equal(base.rows[0].unitPrice,undefined);assert.equal(base.rows[0].lineTotal,undefined);
 const price='Position: 6 | Unit price: USD 82.50 | Line total: USD 165.00';
 const good=candidateRows(ev([[...header,price]]),'inch-table',[1]);assert.equal(good.rows[0].unitPrice,'82.50');assert.equal(good.rows[0].lineTotal,'165.00');assert.equal(good.rows[0].priceCurrency,'USD');assert.equal(good.priceComparable,false);
 for(const lines of [[price,price],[price.replace('165.00','166.00')],[price.replace('total: USD','total: EUR')]]){
  const held=candidateRows(ev([[...header,...lines]]),'inch-table',[1]);assert.equal(held.rows[0].unitPrice,undefined);assert.ok(held.issues.includes('position-price-review'));assert.equal(held.priceComparable,false)
 }
 const other=candidateRows(ev([header,[price]]),'inch-table',[1,2]);assert.equal(other.rows[0].unitPrice,undefined);
});

test('native amount column remains a line amount, calculated unit exact, and group cannot be assigned to one RFQ item', async()=>{
 const {matchPosition,frameMaterial,systemTotals}=await import('../management-pdf-draft/local-evidence.mjs');
 const request=candidateRows(ev([['Item #: 1','Foyer','Quantity: 2','Frame Dimensions:','W: 17 x H: 29 inch','Product description: Sample picture window','Item #: 2','Door','Quantity: 1','Frame Dimensions:','W: 45 x H: 82 inch','Product description: Sample slide door']]),'item-block',[1]);
 const offerDoc=ev([['Width Height CONFIGURATION Amount','NO W/mm H/mm QTY', "In'' In'' Profile Price",'A1 Series Thermal','Fixed/Picture','1 17 29 432 737 Tempered Glass 0.31 2 set 0.32 m² 0.64 ㎡ $48','Standard Aluminum','B2 Series Thermal','Lift & Slide Door','2 45 82 1143 2083 Glass 0.31 2 set 1.20 m² 2.40 ㎡ $520','Standard Aluminum','Qty. 4 3.04 ㎡ $568','Total Order Amount $580']]);
 const offer=candidateRows(offerDoc,'inch-table',[1]);assert.equal(offer.rows[0].lineTotal,'48.00');assert.equal(offer.rows[0].unitPrice,'24.00');assert.equal(offer.rows[0].unitCalculated,true);assert.equal(offer.rows[0].priceCurrency,'$');assert.equal(matchPosition(request.rows[0],request,offer).position,'1');assert.equal(matchPosition(request.rows[1],request,offer),null);
 assert.equal(localCommercial(offerDoc,[1],true).total.value,'$580');assert.equal(localCommercial(offerDoc,[1],true).currency.value,null);assert.equal(frameMaterial(offerDoc).value,'aluminum');assert.equal(frameMaterial(ev([['Wooden packaging included']]),true).value,null);
 const systems=systemTotals(ev([['SYSTEM SCOPE QTY (pcs) AREA (m²) ALUMINIUM RATE (USD/m²) AMOUNT (USD)','SAMPLE Ready-made units — 3 4.20 51.23 100.00 420.00']]));assert.equal(systems[0].amount,'420.00');assert.equal(systems[0].rate,'100.00');assert.equal(systems[0].page,1);
});
test('alphabetic layout requires dimension in actual-size column and rejects swapped dimensions, quantities, and ambiguous duplicate geometry',async()=>{
 const {matchPosition}=await import('../management-pdf-draft/local-evidence.mjs');
 const e=ev([['# Qty Location Style Product W x H inches','A 2 Foyer Tilt & Turn Fixed Actual Size','17 x 29','B 1 Door Single Slider L2R Actual Size','30 x 40']]);e.pages[0].actualSizes=['17 x 29','30 x 40'];
 const o=candidateRows(e,'letter-table',[1]);assert.equal(o.quantity,3);assert.equal(o.rows[0].position,'A');assert.equal(o.rows[0].lineTotal,undefined);
 const r=candidateRows(ev([['Item #: 1','Foyer','Quantity: 2','Frame Dimensions:','W: 17 x H: 29 inch','Product description: Picture window']]),'item-block',[1]);
 assert.equal(matchPosition(r.rows[0],r,o).position,'A');assert.equal(matchPosition({...r.rows[0],geometry:'x|y'},r,o),null);
 e.pages[0].actualSizes.reverse();assert.equal(candidateRows(e,'letter-table',[1]).rows.length,0);
});
test('affirmative explicit frame materials only; mixed materials never silently chosen',async()=>{
 const {frameMaterial,lineTotalAudit}=await import('../management-pdf-draft/local-evidence.mjs');
 for(const [line,expected] of [['PVC windows and doors','pvc'],['uPVC frames','pvc'],['Frame material uPVC','pvc'],['Aluminium profiles','aluminum'],['Material: aluminum frames','aluminum'],['Material: PVC','null'],['PVC trim','null'],['Frame material: not PVC','null'],['Wooden packaging included','null'],['Aluminum windows and PVC doors','null'],['PVC windows excluded','null']]){
  assert.equal(frameMaterial(ev([[line]]),true).value,expected==='null'?null:expected,line)
 }
 assert.equal(frameMaterial(ev([['PVC windows'],['Aluminum doors']])).value,null);
 assert.equal(frameMaterial(ev([['Aluminium weight is the net profile weight of the systems. Excludes hardware and packing.']])).value,'aluminum');
 assert.equal(lineTotalAudit({quantity:2,rows:[{documentAmount:true,lineTotal:'20.00'},{documentAmount:true,lineTotal:'33.00'}]},{subtotal:{value:'$51.00',page:2}}).difference,'2.00');
});

test('issuer identity is read from quote header or explicit seller and never inferred from buyer or unrelated bank holder',async()=>{
 const {supplierIdentity}=await import('../management-pdf-draft/local-evidence.mjs');
 assert.deepEqual(supplierIdentity(ev([['Synthetic Windows Ltd. Quote 901','Synthetic Windows Ltd. Quote 901','Customer Buyer Inc.','Quote created 2026']])),{value:'Synthetic Windows Ltd.',page:1});
 assert.deepEqual(supplierIdentity(ev([['Supplier: Example Fabricator GmbH','Quotation','Customer: Buyer Inc.']])),{value:'Example Fabricator GmbH',page:1});
 assert.equal(supplierIdentity(ev([['Quote','Customer: Buyer Ltd.','Account holder Example Vendor Ltd.']])).value,null);
 assert.equal(supplierIdentity(ev([['Quote','Delivery term EXW Example Factory','Account holder Example Vendor Ltd.']])).value,'Example Vendor Ltd.');
 assert.equal(supplierIdentity(ev([['Quote','Supplier: Sample A Ltd.','Seller: Sample B Ltd.']])).value,null);
});
test('same numbered row is reviewable even when dimensions differ; unknown and different technical fields remain distinct',async()=>{
 const {positionEvidence,positionRequirements,commercialRequirements}=await import('../management-pdf-draft/local-evidence.mjs');
 const r={position:'1',description:'Room',product:'Picture window',geometry:'100/1|200/1',qty:2,glass:'Dual glazing'};
 const different={position:'1',description:'Room',product:'Sliding door',geometry:'100/1|201/1',qty:1,glass:'Triple glazing'};
 const request={rows:[r],issues:[],material:{value:'pvc'}},offer={rows:[different],issues:[],material:{value:'aluminum'}};
 assert.deepEqual(positionEvidence(r,request,offer),{row:different,association:'same'});
 assert.deepEqual(positionRequirements(r,different,request,offer),{description:'different',dimensions:'different',quantity:'different',material:'different',glass:'review'});
 const unmeasured={position:'1',description:null,qty:2};
 assert.equal(positionRequirements(r,unmeasured,request,{}).dimensions,'unknown');
 assert.equal(positionRequirements(r,unmeasured,request,{}).material,'unknown');
 const terms=commercialRequirements({currency:{value:'CAD'},incoterm:{value:'DAP'},insurance:{value:'required'},freight:{value:'required'}},{currency:{value:'USD'},incoterm:{value:'EXW'},insurance:{value:'excluded'}});
 assert.deepEqual(terms.map(x=>x.status),['different','different','unknown','different']);
});
test('performance eligibility keeps field values, unknown units and unverified NAFS evidence out of price review',async()=>{
 const {wholePerformance,performanceCheck,eligibilityAssessment}=await import('../management-pdf-draft/local-evidence.mjs');
 const ref={performance:['NFRC reference: Field #1, U-Value:0.25, SHGC:0.35 · Metric U-Value: 1.42']};
 const target={performance:['Explicit performance: Uw: 1.4 W/m²K']};
 const supplier={performance:['U-Factor: 0.31 (unit unspecified)']};
 assert.deepEqual(wholePerformance(ref),{});
 assert.equal(performanceCheck(ref,supplier),'unknown');
 assert.equal(performanceCheck(target,supplier),'unknown');
 assert.equal(performanceCheck(target,{performance:['Explicit performance: Uf: 1.2 W/m²K']}),'unknown');
 assert.equal(performanceCheck(target,{performance:['Explicit performance: Uw: 1.2 W/m²K']}),'match');
 assert.equal(performanceCheck(target,{performance:['Explicit performance: Uw: 1.8 W/m²K']}),'different');
 assert.equal(performanceCheck(target,{performance:['Explicit performance: Uw: 1.2 W/m²K','Explicit performance: Uw: 1.9 W/m²K']}),'unknown');
 const base={checks:{description:'match',dimensions:'match',quantity:'match',material:'match',glass:'match'},terms:[{field:'currency',status:'match'},{field:'incoterm',status:'match'}],performance:'match',association:'same'};
 assert.equal(eligibilityAssessment(base),'eligible');
 assert.equal(eligibilityAssessment({...base,hasNafsRequirement:true}),'pending');
 assert.equal(eligibilityAssessment({...base,performance:'unknown'}),'pending');
 assert.equal(eligibilityAssessment({...base,terms:[{field:'currency',status:'match'},{field:'incoterm',status:'different'}]}),'ineligible');
 assert.equal(eligibilityAssessment({...base,terms:[{field:'currency',status:'match'}]}),'pending');
});
