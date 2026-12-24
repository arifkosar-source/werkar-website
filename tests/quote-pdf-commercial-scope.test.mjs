import test from 'node:test';
import assert from 'node:assert/strict';
import {readCurrentCommercialScope,compareCurrentCommercialScope} from '../worker/quote-pdf-commercial-scope.js';
import {createPdfMappingPreview,reviewPdfMappings} from '../worker/quote-pdf-mapping.js';
function ev(pages,sha='a',order='object-order'){
 return {schema:'werkar-native-pdf-evidence-v1',sha256:sha.repeat(64),byteLength:123,extractionOrder:order,pages:pages.map((lines,i)=>({page:i+1,status:lines.length?'native-text':'no-native-text',lines:lines.map((line,j)=>({line:j+1,...(typeof line==='string'?{text:line}:line)}))}))}
}
const a=['Currency CAD','Base delivery term DAP','Delivery destination: Sample office','DDP option: requested separately','Insurance: included','Glass breakage cover: included','Insurance exclusions: War damage only','Insurance deductible: 0.00 CAD','Unloading: separately priced','Special equipment: separately priced','Lead time start: deposit and signed drawings','Lead time end: named destination delivery','Lead time duration: 6 weeks','Quote date: 2026-01-01','Valid until: 2026-01-20'];
const b=['Currency CAD','Trade term DAP','Named place: Sample warehouse','DDP option: not offered','Insurance: excluded','Glass breakage cover: excluded','Gross shipment weight: 300.500 kg','Net profile weight: 100 kg','Lead time start: deposit and signed drawings','Lead time end: factory ready','Lead time duration: 6 weeks','Validity: 7 calendar days'];
const historical=['Currency EUR','Delivery term EXW','Named place: Historic depot','Insurance: excluded'];
const block=['Item #: 71','SAMPLE ROOM','Quantity: 2','Frame Dimensions:','W: 12 x H: 33 inch'];
const offerRows=['Width Height','W/mm H/mm QTY',"In'' In''",'Currency CAD','Trade term DAP','52 12.0 33.0 305 838 Sample 0.45 2 set 0.25 m² 0.50 ㎡ $82.50','Qty. 2 0.5 ㎡ $82.50'];
const rfq={projectId:'P',layout:'item-block',selection:{pages:[1],commercialPages:[2]},evidence:ev([block,a,historical])};
const offer={projectId:'P',layout:'inch-table',selection:{pages:[1],commercialPages:[2]},evidence:ev([offerRows,b],'b','layout')};
test('explicit current commercial pages never mix historic terms or layout-only metadata',()=>{
 const p=compareCurrentCommercialScope(rfq,offer);
 assert.equal(p.request.fields.currency.value,'CAD');
 assert.equal(p.request.fields.incoterm.value,'DAP');assert.equal(p.request.fields.destination.value,'Sample office');
 assert.deepEqual(p.request.fields.destination.sources,[{sha256:'a'.repeat(64),page:2,line:3}]);
 assert.equal(p.comparison.destination.status,'different');assert.equal(p.comparison.ddpOption.status,'different');
 assert.equal(p.comparison.currency.status,'literal-match');assert.equal(p.comparison.insurance.status,'different');
 assert.equal(p.comparison.glassBreakage.status,'different');assert.equal(p.offer.fields.insuranceExclusions.status,'unknown');
 assert.equal(p.request.fields.insuranceDeductible.value,'0 CAD');assert.equal(p.priceComparable,false);
 assert.ok(!JSON.stringify(p).includes('Historic depot'));
 const u=compareCurrentCommercialScope({...rfq,selection:{pages:[1]}},{...offer,selection:{pages:[1]}});
 assert.equal(u.comparison.currency.status,'unknown');assert.ok(u.blockers.some(x=>x.field==='commercialPages'))
});
test('gross shipment weight is not net weight; duration match does not equal delivered lead time; validity duration not expiry',()=>{
 const p=compareCurrentCommercialScope(rfq,offer);
 assert.equal(p.offer.fields.grossShipmentWeight.value,'300.5 kg');assert.equal(p.offer.fields.netProfileWeight.value,'100 kg');
 assert.equal(p.comparison.leadDuration.status,'literal-match');assert.equal(p.comparison.leadEnd.status,'different');
 assert.equal(p.offer.fields.validityDuration.value,'7 calendar days');assert.equal(p.offer.fields.validUntil.value,null);
 const q=readCurrentCommercialScope(ev([['Net profile weight: 25 kg','Lead time end: material procurement']]),[1]);
 assert.equal(q.fields.grossShipmentWeight.status,'unknown');assert.equal(q.fields.leadEnd.value,'material-procurement')
});
test('conflicts remain conflicts, invalid dates/durations, scans and ambiguous symbols never inferred',()=>{
 const s=readCurrentCommercialScope(ev([['Currency CAD','Currency EUR','Currency CAD','Delivery term DAP','Delivery term EXW','Delivery term DAP','Insurance: included','Insurance: excluded','Insurance: included','Quote date: 2026-02-28','Valid until: 2026-02-30','Lead time duration: 8-2 weeks','Gross shipment weight: 0 kg','Currency $',{text:'Named place: corrupted',anomalous:true}],[]]),[1,2]);
 for(const field of ['currency','incoterm','insurance','validUntil','leadDuration','grossShipmentWeight'])assert.equal(s.fields[field].status,'conflict',field);
 assert.equal(s.fields.destination.status,'unknown');assert.ok(s.issues.some(x=>x.code==='commercial-no-native-text'));
 assert.throws(()=>readCurrentCommercialScope(rfq.evidence,[2,2]),/commercial-page-selection/);
 assert.throws(()=>readCurrentCommercialScope(rfq.evidence,[4]),/commercial-page-selection/);
 const t=readCurrentCommercialScope(ev([['Currency $','EXW somewhere','Lead time: 6-8 weeks','Weight: 100 kg']]),[1]);
 assert.equal(t.fields.currency.value,null);assert.equal(t.fields.incoterm.value,null);assert.equal(t.fields.leadDuration.value,null);assert.equal(t.fields.grossShipmentWeight.value,null)
});
test('commercial-page selection and exact evidence change invalidate a prior mapping review',async()=>{
 const input={projectId:'P',rfqSource:rfq,offerSource:offer};
 const p=await createPdfMappingPreview(input);assert.equal(p.currentCommercial.comparison.destination.status,'different');
 const decision={previewSha256:p.previewSha256,links:[]};const actor={id:'B',projectId:'P',status:'active',roles:['procurement']};
 const r=await reviewPdfMappings({...input,actor,decision});assert.equal(r.commercial.currentCommercial.priceComparable,false);
 await assert.rejects(()=>reviewPdfMappings({...input,rfqSource:{...rfq,selection:{pages:[1],commercialPages:[3]}},actor,decision}),/stale-pdf-preview/);
 const change=structuredClone(offer);change.evidence.pages[1].lines[2].text='Named place: Sample office';
 await assert.rejects(()=>reviewPdfMappings({...input,offerSource:change,actor,decision}),/stale-pdf-preview/);
});
