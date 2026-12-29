/* DEVICE-LOCAL ONLY. A browser candidate is not trusted native evidence and is
 * never accepted by the private server registry. No data transfer/price ranking. */
const MAX_TEXT=2*1024*1024, MAX_ROWS=200;
const exact=(v,u)=>{if(typeof v!=='string'||v.length>28)return null;let n,d;const dec=/^(\d{1,8})(?:\.(\d{1,6}))?$/.exec(v);const frac=/^(?:(\d{1,6}) )?(\d{1,4})\/(\d{1,4})$/.exec(v);
 if(dec){d=10n**BigInt((dec[2]||'').length);n=BigInt(dec[1])*d+BigInt(dec[2]||0)}
 else if(frac&&u==='in'&&Number(frac[2])<Number(frac[3])){d=BigInt(frac[3]);n=BigInt(frac[1]||0)*d+BigInt(frac[2])}else return null;
 if(n<=0n||d<=0n)return null;if(u==='in'){n*=254n;d*=10n}else if(u==='cm')n*=10n;else if(u!=='mm')return null;const gcd=(a,b)=>b?gcd(b,a%b):a,g=gcd(n,d);return (n/g)+'/'+(d/g)};
const qty=s=>/^\d{1,3}$/.test(String(s))&&Number(s)>0?Number(s):null;
const pos=s=>String(Number(s));
const bad=s=>typeof s!=='string'||!s.trim()||s.length>10000||/[\x00-\x08\x0b-\x1f\x7f\ufffd]/.test(s);
export function validatePageSelection(v,count){if(!Array.isArray(v)||v.length<1||v.length>80||new Set(v).size!==v.length||v.some(x=>!Number.isInteger(x)||x<1||x>count))throw Error('pages');return [...v]}
export function browserEvidence({sha256,byteLength,pageCount,pages}){
 if(!/^[a-f0-9]{64}$/.test(sha256)||!Number.isSafeInteger(byteLength)||byteLength<5||byteLength>12*1024*1024||!Number.isInteger(pageCount)||pageCount<1||pageCount>80||!Array.isArray(pages)||pages.length>pageCount)throw Error('evidence');
 let size=0;const selected=new Set();
 for(const p of pages){if(!Number.isInteger(p.page)||p.page<1||p.page>pageCount||selected.has(p.page)||!Array.isArray(p.lines)||p.lines.length>10000)throw Error('page');if(p.issues!==undefined&&(!Array.isArray(p.issues)||p.issues.length>1||p.issues.some(i=>i!=='rotated-text-review')))throw Error('page-issues');if(p.actualSizes!==undefined&&(!Array.isArray(p.actualSizes)||p.actualSizes.length>200||p.actualSizes.some(x=>typeof x!=='string'||x.length>80)))throw Error('actual-sizes');if(p.itemBlockLines!=null&&(!Array.isArray(p.itemBlockLines)||p.itemBlockLines.length>1000))throw Error('item-block-lines');if(p.drawingBlockLines!=null&&(!Array.isArray(p.drawingBlockLines)||p.drawingBlockLines.length>400||typeof p.drawingIncomplete!=='boolean'))throw Error('drawing-block-lines');selected.add(p.page);size+=(p.actualSizes??[]).reduce((n,x)=>n+new TextEncoder().encode(x).length,0);for(const l of [...p.lines,...(p.itemBlockLines??[]),...(p.drawingBlockLines??[])]){if(typeof l.text!=='string'||l.text.length>10000||!Number.isSafeInteger(l.line)||l.line<1)throw Error('text');size+=new TextEncoder().encode(l.text).length;if(size>MAX_TEXT)throw Error('text-limit')}}
 return {schema:'werkar-device-pdf-candidate-v1',sha256,byteLength,pageCount,pages,verified:false,priceComparable:false}
}
const table=/^(\d{1,3})\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+)\s+(\d+)\s+(.+?)\s+(\d+\.\d+)\s+(\d{1,3})\s+set\s+\d+(?:\.\d+)?\s*m²\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+\$([\d,.]+)$/i;
export function candidateRows(e,layout,selectedPages){
 if(e?.schema!=='werkar-device-pdf-candidate-v1'||e.verified!==false||!['item-block','inch-table','letter-table','drawing-system'].includes(layout))throw Error('candidate');
 validatePageSelection(selectedPages,e.pageCount);
 const rows=[],issues=[],services=[],map=new Map(),serviceMap=new Map();let header=false,amountHeader=false,uFactorHeader=false;
 const add=(row,dedup=false)=>{if(rows.length>=MAX_ROWS){issues.push('row-limit');return}if(serviceMap.has(row.position)){issues.push('duplicate-position');return}const old=map.get(row.position);
  if(old){if(dedup&&[old.qty,old.width,old.height,old.unit,old.description,old.product,JSON.stringify(old.performance??[])].join('|')===[row.qty,row.width,row.height,row.unit,row.description,row.product,JSON.stringify(row.performance??[])].join('|'))return;issues.push('duplicate-position');return}
  map.set(row.position,row);rows.push(row)};
 const geom=(w,h,u)=>({width:w,height:h,unit:u,geometry:[exact(w,u),exact(h,u)].every(Boolean)?exact(w,u)+'|'+exact(h,u):null});
 for(const page of selectedPages){const p=e.pages.find(x=>x.page===page);if(!p?.lines.length){issues.push('no-text');continue}
  if(p.lines.some(l=>bad(l.text))){issues.push('anomaly');continue}
  if(p.issues?.length)issues.push(...p.issues);if(layout==='drawing-system'&&p.drawingIncomplete)issues.push('drawing-review');const ls=(layout==='item-block'&&p.itemBlockLines?p.itemBlockLines:layout==='drawing-system'&&p.drawingBlockLines?p.drawingBlockLines:p.lines).map(x=>x.text.trim());
  if(layout==='item-block'){
   if(Object.hasOwn(p,'itemBlockLines')&&!p.itemBlockLines){issues.push('column-review');continue}
   if(!ls.some(x=>/Item #:/i.test(x))){issues.push('position-review');continue}
   // Do not infer reading order for mixed visual columns. An embedded or composite
   // item marker/quantity/label can belong to another column; hold the page.
   if(ls.some(x=>/Item #:/i.test(x)&&!/^Item #:\s*\d{1,3}$/i.test(x)||/Quantity:/i.test(x)&&!/^Quantity:\s*\d{1,3}$/i.test(x)||/Frame Dimensions:/i.test(x)&&!/^Frame Dimensions:$/i.test(x))){issues.push('column-review');continue}
   for(let i=0;i<ls.length;i++){const m=/^Item #:\s*(\d{1,3})$/i.exec(ls[i]);if(!m)continue;let end=i+1;while(end<ls.length&&!/^Item #:/i.test(ls[end]))end++;
    const block=ls.slice(i,end),q=block.map(x=>/^Quantity:\s*(\d{1,3})$/i.exec(x)).filter(Boolean),frames=block.flatMap((x,j)=>/^Frame Dimensions:$/i.test(x)?[j]:[]);
    if(q.length!==1||!qty(q[0][1])){issues.push('position-review');continue}
    if(/^INSTALLATION$/i.test(block[1]||'')&&!frames.length){const position=pos(m[1]),count=qty(q[0][1]),old=serviceMap.get(position);if(map.has(position)||old&&old.qty!==count){issues.push('duplicate-position');continue}if(!old){const service={position,qty:count,page};services.push(service);serviceMap.set(position,service)}continue}
    const dim=frames.length===1?/^W:\s*([\d ./]+)\s*x\s*H:\s*([\d ./]+)\s*(inch|in|mm|cm)$/i.exec(block[frames[0]+1]||''):null;
    if(!dim){issues.push('position-review');continue}const g=geom(dim[1].trim(),dim[2].trim(),dim[3].toLowerCase()==='inch'?'in':dim[3].toLowerCase());
    if(!g.geometry){issues.push('position-review');continue}add({position:pos(m[1]),description:block[1],product:block.find(x=>x.startsWith('Product description: '))?.slice(21)??null,glass:block.find(x=>x.startsWith('Glazing specification: '))?.slice(23)??null,performance:block.filter(x=>/^(?:NFRC reference:|NAFS reference:|Explicit performance:)/.test(x)).slice(0,20),qty:qty(q[0][1]),page,...g,amount:null},true)
   }
  }else if(layout==='inch-table'){
   if(ls.some(x=>/\bWidth\s+Height\b/i.test(x))&&ls.some(x=>/\bW\/mm\s+H\/mm\b/.test(x)&&/\bQTY\b/.test(x))&&ls.some(x=>/\bIn''\s+In''/.test(x)))header=true;
   if(header&&ls.some(x=>/\bU-Factor\b/i.test(x)))uFactorHeader=true;
   if(header&&ls.some(x=>/\bAmount\s*$/i.test(x))&&ls.some(x=>/\bPrice\s*$/i.test(x)))amountHeader=true;
   const heads=ls.flatMap((x,i)=>/^[A-Za-z0-9-]{1,20} Series Thermal\b/i.test(x)?[i]:[]);
   for(let i=0;i<ls.length;i++){const x=ls[i],m=table.exec(x);if(m&&header&&qty(m[8])){const g=geom(m[2],m[3],'in');if(!g.geometry){issues.push('position-review');continue}
    const start=heads.filter(h=>h<i).at(-1),end=heads.find(h=>h>i)??ls.length,block=start===undefined?[]:ls.slice(start,end);
    const single=block.filter(v=>table.test(v)).length===1,bc=single?block.join(' '):'',product=/Fixed\/Pictur(?:e)?/i.test(bc)?'Fixed/Picture':/Lift & Slide Door|Lift & Slide/i.test(bc)?'Lift & Slide Door':/Crank-out.*Awing|Crank-out.*Awning/i.test(bc)?'Crank-out Awning':/Inswing\(90°\)/i.test(bc)?'Inswing (90°)':null;
    const profile=single&&/\balumini?um\b/i.test(bc)?'aluminum':null;
    const glass=single?block.find(v=>/^\d+mm\+\d+(?:Ar)?\+\d+mm$/i.test(v)):null;
    const row={position:pos(m[1]),description:product??m[6],originalDescription:single&&product?[block[0],product].filter(Boolean).join(' · '):m[6],product,profile,glass,performance:uFactorHeader?['U-Factor: '+m[7]+' (unit unspecified)']:[],qty:qty(m[8]),page,...g,amount:m[9]};
    if(amountHeader&&single&&/^\d{1,3}(?:,\d{3})*(?:\.\d{2})?$|^\d{1,8}(?:\.\d{2})?$/.test(m[9])){
      const n=Number(m[9].replaceAll(',',''));if(Number.isFinite(n)&&n>=0){row.lineTotal=n.toFixed(2);row.priceCurrency='$';const cents=Math.round(n*100);if(cents%row.qty===0){row.unitPrice=(cents/row.qty/100).toFixed(2);row.unitCalculated=true}row.documentAmount=true}
    }
    add(row)}else if(/^\d{1,3}\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+\d+\s+\d+\b/.test(x))issues.push('position-review')}
  }else if(layout==='letter-table'){
   if(ls.some(x=>/^# Qty Location Style Product W x H inches$/i.test(x)))header=true;
   if(!header)continue;
   const lines=ls.flatMap((x,i)=>/^[A-Z] \d{1,3} .+ Actual Size$/i.test(x)?[i]:[]);
   // The original PDF text stream must independently anchor the overall size to the Actual Size column.
   if(lines.length!==(p.actualSizes??[]).length){if(lines.length)issues.push('position-review');continue}
   for(const [j,i] of lines.entries()){const m=/^([A-Z]) (\d{1,3}) (.+?) ((?:Tilt & Turn|Single Slider).+?) Actual Size$/i.exec(ls[i]),d=/^([\d ./]+) x ([\d ./]+)$/i.exec(p.actualSizes[j]);if(!m||!d||!qty(m[2])||!(ls[i+1]===p.actualSizes[j]||/^(?:[a-z]\)|\*\))/.test(ls[i+1]??'')&&ls[i+1].endsWith(' '+p.actualSizes[j]))){issues.push('position-review');continue}
    const g=geom(d[1],d[2],'in');if(!g.geometry){issues.push('position-review');continue}
    const block=ls.slice(i+1,lines[j+1]??ls.length),glass=block.find(x=>/^Glass:/i.test(x))?.slice(6);
    add({position:m[1].toUpperCase(),description:m[3],product:m[4],glass,qty:qty(m[2]),page,...g,amount:null})
   }
  }else{
   // Browser text cannot safely associate multiple drawing columns. Only an
   // isolated position plus one quantity on the next bounded lines is suggested.
   for(let i=0;i<ls.length;i++){const heads=[...ls[i].matchAll(/Poz:\s*(\d{1,3}),/g)];if(!heads.length)continue;
    if(heads.length!==1){issues.push('drawing-review');continue}let end=i+1;while(end<Math.min(i+5,ls.length)&&!(/Poz:\s*\d/.test(ls[end])))end++;
    const values=ls.slice(i+1,end).flatMap(x=>[...x.matchAll(/Adt:\s*(\d{1,3})\b/g)]);if(values.length!==1||!qty(values[0][1])){issues.push('drawing-review');continue}
    add({position:pos(heads[0][1]),description:ls[i].replace(/^Poz:\s*\d{1,3},\s*/i,'').trim()||null,qty:qty(values[0][1]),page,width:null,height:null,unit:null,geometry:null,amount:null})
   }
  }
 }
 // Strict, explicit labelled per-position pricing only. The trailing amount of
 // the legacy inch-table has ambiguous unit/line semantics; do not infer either.
 if(layout!=='item-block')for(const r of rows){
   const p=e.pages.find(x=>x.page===r.page);
   const candidates=(p?.lines??[]).map(x=>/^Position:\s*(\d{1,3})\s*\|\s*Unit price:\s*(CAD|USD|EUR|TRY|CNY|GBP)\s+(\d{1,9}\.\d{2})\s*\|\s*Line total:\s*(CAD|USD|EUR|TRY|CNY|GBP)\s+(\d{1,9}\.\d{2})$/i.exec(x.text.trim())).filter(m=>m&&pos(m[1])===r.position);
   const explicit=(p?.lines??[]).map(x=>/^Position:\s*(\d{1,3})\s*\|\s*((?:Uw|Uf|Ug|Ud)\s*:\s*\d+(?:[.,]\d+)?\s*W\/m²[·.]?K)$/i.exec(x.text.trim())).filter(m=>m&&pos(m[1])===r.position);
   if(explicit.length)r.performance=[...(r.performance??[]),...explicit.map(m=>'Explicit performance: '+m[2])];
   const m=candidates[0],cents=x=>BigInt(x.replace('.',''));
   if(candidates.length===1&&m[2].toUpperCase()===m[4].toUpperCase()&&cents(m[3])*BigInt(r.qty)===cents(m[5])&&!issues.length){
    r.unitPrice=m[3];r.lineTotal=m[5];r.priceCurrency=m[2].toUpperCase()
   }else if(candidates.length)issues.push('position-price-review');
 }
 if(!rows.length)issues.push('no-rows');if(issues.length)for(const r of rows){if(!r.documentAmount){delete r.unitPrice;delete r.lineTotal;delete r.priceCurrency;}}
 return {schema:'werkar-device-row-candidate-v1',rows,services,quantity:issues.length?null:rows.reduce((n,r)=>n+r.qty,0),issues:[...new Set(issues)],verified:false,priceComparable:false}
}
export function compareCandidates(a,b){
 const grouped=new Map();if(a.quantity===null||b.quantity===null)return {schema:'werkar-device-comparison-draft-v1',requested:a.quantity,offered:b.quantity,difference:null,geometryCandidates:[],verified:false,priceComparable:false};for(const [side,c] of [['request',a],['offer',b]])for(const r of c.rows){if(!r.geometry)continue;const k=r.geometry,g=grouped.get(k)||{requested:0,offered:0,rfqPositions:[],offerPositions:[]};g[side==='request'?'requested':'offered']+=r.qty;g[side==='request'?'rfqPositions':'offerPositions'].push(r.position);grouped.set(k,g)}
 return {schema:'werkar-device-comparison-draft-v1',requested:a.quantity,offered:b.quantity,difference:a.quantity===null||b.quantity===null?null:b.quantity-a.quantity,geometryCandidates:[...grouped.values()],verified:false,priceComparable:false}
}
const commercialFields=['currency','incoterm','destination','glassSupply','factoryGlazing','siteInstallation','freight','insurance','glassBreakage','tax','customs','unloading','grossWeight','netWeight','leadStart','leadEnd','leadDuration','validUntil','subtotal','discount','netTotal','taxAmount','total','reportedQty'];
const scopes=['glassSupply','factoryGlazing','siteInstallation','freight','insurance','glassBreakage','tax','customs','unloading'];
export function manualCommercialChoices(field){
 if(field==='currency')return ['CAD','USD','EUR','TRY','CNY','GBP'];
 if(field==='incoterm')return ['EXW','FCA','CPT','CIP','DAP','DPU','DDP','FAS','FOB','CFR','CIF'];
 if(scopes.includes(field))return ['included','excluded','separately-priced','required'];
 return null
}
// A local user annotation is evidence to inspect, never a replacement for the
// extractor or a trusted price value. Explicit source page and document are
// re-bound by the caller to the current result/snapshot.
export function manualCommercialCandidate({field,value,page,selectedPages,pageCount}){
 if(!commercialFields.includes(field)||typeof value!=='string'||value.length>240||/[\x00-\x1f\x7f\ufffd]/.test(value)||!value.trim())throw Error('manual-invalid');
 validatePageSelection(selectedPages,pageCount);if(!Number.isInteger(page)||!selectedPages.includes(page))throw Error('manual-invalid');
 const clean=value.trim(),choices=manualCommercialChoices(field);
 if(choices&&!choices.includes(clean))throw Error('manual-invalid');
 return {field,value:clean,page,manual:true,verified:false,priceComparable:false}
}
export function localCommercial(e,pages,readableOnly=false,request=false){
 if(e?.schema!=='werkar-device-pdf-candidate-v1')throw Error('candidate');
 if(pages.length)validatePageSelection(pages,e.pageCount);
 const result=Object.fromEntries(commercialFields.map(k=>[k,{value:null,page:null,conflict:false}]));
 if(!readableOnly&&pages.some(n=>{const p=e.pages.find(x=>x.page===n);return !p?.lines.length||p.issues?.length||p.lines.some(l=>bad(l.text))}))return result;

 const names={'glass supply':'glassSupply','factory glazing':'factoryGlazing','site installation':'siteInstallation','freight':'freight','insurance':'insurance','glass breakage cover':'glassBreakage','tax':'tax','customs':'customs','unloading':'unloading'};
 const add=(k,v,p)=>{const z=result[k];if(z.conflict)return;if(z.value!==null&&z.value!==v){z.conflict=true;z.value=null;z.page=null}else{z.value=v;z.page=p}};
 for(const n of pages){const p=e.pages.find(x=>x.page===n);for(const l of p?.lines||[]){const s=l.text.trim();if(bad(s))continue;
  if(request){
   if(/^Base quotation:\s*DAP,\s*Incoterms 2020\b/i.test(s))add('incoterm','DAP',n);
   if(/^Door-to-door cargo insurance is mandatory\b/i.test(s))add('insurance','required',n);
   if(/^Include and itemize export crating,.*international freight/i.test(s))add('freight','required',n);
   if(/^Quote export packaging, freight, insurance and installation \(if applicable\) separately\./i.test(s))add('siteInstallation','separately-priced',n);
  }else{
   if(/\bFor EXW orders:.*Transportation costs shall be settled separately with the customer\b/i.test(s))add('freight','separately-priced',n);
   if(/^Scope READY-MADE UNITS [—-] GLASS INCLUDED$/i.test(s))add('glassSupply','included',n);
   if(/(?:^|\s)Supply Only\s*$/i.test(s))add('siteInstallation','excluded',n);
   if(/✕\s*Factory glazing\b/i.test(s))add('factoryGlazing','excluded',n);
   if(/✕\s*Installation labor\b/i.test(s))add('siteInstallation','excluded',n);
   if(/Site survey, shipping insurance, customs clearance and duties at destination are not included\.?/i.test(s)){add('insurance','excluded',n);add('customs','excluded',n)}
  }
  let date=/^Prices valid until\s+([A-Za-z]{3,9}\s+\d{1,2}\s+\d{4})\.?$/i.exec(s);if(date)add('validUntil',date[1],n);
  date=/^Validity\s+(.{1,120})$/i.exec(s);if(date)add('validUntil',date[1],n);
  if(!request){
   let z=/^Total Order Amount\s+(\$[\d,]+(?:\.\d{2})?)$/i.exec(s);if(z&&p.lines.some(x=>/^Qty\.\s+\d{1,3}\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+\$[\d,]+(?:\.\d{2})?$/i.test(x.text)))add('total',z[1],n);
   z=/^Qty\.\s+(\d{1,3})\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+(\$[\d,]+(?:\.\d{2})?)$/i.exec(s);if(z&&p.lines.some(x=>/^Total Order Amount\s+\$/i.test(x.text))){add('reportedQty',z[1],n);add('subtotal',z[2],n)}
   if(/\bTrade Term EXW\s*$/i.test(s))add('incoterm','EXW',n);
  }
  let m=/^(?:Quotation currency:|Currency)\s*:?\s*(CAD|USD|EUR|TRY|CNY|GBP)\b/i.exec(s);if(m){add('currency',m[1].toUpperCase(),n);if(/VAT excluded/i.test(s))add('tax','excluded',n);continue}
  m=/^Delivery term\s*:?\s+(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\b/i.exec(s);if(m){add('incoterm',m[1].toUpperCase(),n);continue}
  const money='(-?\\$?\\s*[0-9][0-9,]*\\.[0-9]{2})';
  let a=new RegExp('(?:^|\\s)(Subtotal|Discount|Net Total|GST(?:\\s*:[^$]*?%)?|Grand Total(?:\\s*\\([^)]*\\))?|Total)\\s*:?\\s*'+money+'\\s*$','i').exec(s);
  if(a){const key=/^subtotal$/i.test(a[1])?'subtotal':/^discount$/i.test(a[1])?'discount':/^net total$/i.test(a[1])?'netTotal':/^gst/i.test(a[1])?'taxAmount':'total';add(key,a[2].replace(/\s/g,''),n)}
  m=/\b(?:Supplier|Suppler) Pricing\s+(-[\d,]+\.\d{2})\s*$/i.exec(s);if(m)add('discount',m[1],n);
  m=/^TOTAL\s+(\d{1,3})\s+\d+\.\d+\s+\d+\.\d+\s+[\d,]+\.\d{2}$/i.exec(s);if(m&&p.lines.some(x=>/QTY\s*\(pcs\)/i.test(x.text)&&/AMOUNT\s*\(USD\)/i.test(x.text)))add('reportedQty',m[1],n);
  if(/Currency\s+USD\s+[—-]\s+VAT excluded/i.test(s)||/Prices are quoted in USD, VAT excluded/i.test(s))add('tax','excluded',n);
  m=/\bTotal Qty\s+(\d{1,3})\b/i.exec(s);if(m)add('reportedQty',m[1],n);
  m=/^GRAND TOTAL\s*\(\s*(CAD|USD|EUR|TRY|CNY|GBP)\b.*?([\d,]+\.\d{2})\s*$/i.exec(s);if(m){add('currency',m[1].toUpperCase(),n);add('total',m[2],n)}
  m=/^Currency\s*:?\s+(CAD|USD|EUR|TRY|CNY|GBP)$/i.exec(s);if(m){add('currency',m[1].toUpperCase(),n);continue}
  m=/^(?:Base delivery term|Delivery term|Trade term|Incoterm)\s*:?\s+(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)$/i.exec(s);if(m){add('incoterm',m[1].toUpperCase(),n);continue}
  m=/^(?:Delivery destination|Named place)\s*:\s*(.{1,240})$/i.exec(s);if(m){add('destination',m[1],n);continue}
  m=/^(glass supply|factory glazing|site installation|freight|insurance|glass breakage cover|tax|customs|unloading)\s*:\s*(included|excluded|separately priced|required)$/i.exec(s);if(m){add(names[m[1].toLowerCase()],m[2].toLowerCase().replaceAll(' ','-'),n);continue}
  m=/^(Gross shipment weight|Net profile weight)\s*:\s*(\d{1,9}(?:\.\d{1,3})? kg)$/i.exec(s);if(m){add(m[1].toLowerCase().startsWith('gross')?'grossWeight':'netWeight',m[2],n);continue}
  m=/^(Lead time start|Lead time end|Lead time duration|Valid until)\s*:\s*(.{1,240})$/i.exec(s);if(m){add({'lead time start':'leadStart','lead time end':'leadEnd','lead time duration':'leadDuration','valid until':'validUntil'}[m[1].toLowerCase()],m[2],n)}
 }}
 return result
}

export function frameMaterial(e,request=false){
 const hits=new Map(),material='(PVC|uPVC|vinyl|aluminium|aluminum|wood|timber|fiberglass)',context='(?:windows?|doors?|frames?|profiles?)';
 for(const p of e.pages??[])for(const {text} of p.lines){
  const line=text.trim();
  if(!request&&/^Aluminium weight is the net profile weight of the systems\b/i.test(line)){if(!hits.has('aluminum'))hits.set('aluminum',p.page);continue}
  // Only affirmative explicit frame/profile declarations, never incidental
  // trims, handles, finishes, packaging, exclusions or tentative alternatives.
  if(/\b(?:not|except|excluding|excluded|optional|alternative|instead|without|packaging|crates?|trim|hardware|handles?|colour|color|finish)\b/i.test(line))continue;
  const labeled=new RegExp('^(?:Required (?:frame|profile) material|Frame material|Profile material|Material of (?:frame|profile)|(?:Frame|Profile) Material)\\s*:?\\s+'+material+'\\b','i').exec(line);
  const contextual=new RegExp('^(?:Required |Supply of |Supply and manufacture of |Supply: |Offered |Product systems?: )?'+material+'\\s+'+context+'\\b','i').exec(line);
  const clearContext=new RegExp('^Material\\s*:\\s*'+material+'\\s+'+context+'\\b','i').exec(line);
  const found=labeled?.[1]??contextual?.[1]??clearContext?.[1]??(!request&&/\b(?:Standard Aluminum|thermal break aluminum|Aluminium weight is the net profile weight)\b/i.test(line)?'aluminum':null);
  if(found){const key=/alumini?um/i.test(found)?'aluminum':/PVC|vinyl/i.test(found)?'pvc':/wood|timber/i.test(found)?'wood':'fiberglass';if(!hits.has(key))hits.set(key,p.page)}
  // A single affirmative declaration can name both materials.
  if(found){const second=new RegExp('\\b(?:and|/|,|&)\\s*'+material+'\\s+'+context+'\\b','i').exec(line);if(second){const k=/alumini?um/i.test(second[1])?'aluminum':/PVC|vinyl/i.test(second[1])?'pvc':/wood|timber/i.test(second[1])?'wood':'fiberglass';if(!hits.has(k))hits.set(k,p.page)}}
 }return hits.size===1?{value:[...hits.keys()][0],page:[...hits.values()][0]}:{value:null,page:null}
}
const typeOf=s=>{s=String(s??'');if(/picture|\bfixed\b/i.test(s)&&!/2-1|2-0|mulled|transom/i.test(s))return 'fixed';if(/slid(?:e|er|ing)/i.test(s))return 'slide';if(/awning|awing/i.test(s))return 'awning';if(/mulled|transom|2-1|2-0/i.test(s))return 'mulled';if(/casement|inswing|LHH|RHH/i.test(s))return 'casement';return null};
export function matchPosition(r,request,offer){
 if(!r.geometry||request.issues?.includes('duplicate-position')||offer.issues?.includes('duplicate-position'))return null;
 const type=typeOf(r.product??r.description);
 const eligible=offer.rows.filter(x=>x.geometry===r.geometry&&x.qty===r.qty&&type&&typeOf(x.product??x.description)===type);
 const same=eligible.filter(x=>x.position===r.position||(/^[A-Z]$/.test(x.position)&&String(x.position.charCodeAt(0)-64)===r.position&&x.description.toLowerCase().replace(/\s/g,'')===r.description.toLowerCase().replace(/\s/g,'')));
 if(same.length===1)return same[0];
 if(eligible.length===1&&request.rows.filter(x=>x.geometry===r.geometry&&x.qty===r.qty&&typeOf(x.product??x.description)===type).length===1)return eligible[0];
 // Explicit same-position monetary labels supported for simple legacy fixtures, never infer type equivalence.
 const exact=offer.rows.filter(x=>x.position===r.position&&x.geometry===r.geometry&&x.qty===r.qty&&!x.documentAmount&&x.unitPrice&&x.lineTotal);
 return !type&&exact.length===1?exact[0]:null;
}

export function systemTotals(e){
 const result=[];for(const p of e.pages??[]){if(!p.lines.some(l=>/^SYSTEM SCOPE QTY \(pcs\) AREA \(m²\) ALUMINIUM RATE \((USD|CAD|EUR|TRY|CNY|GBP)\/m²\) AMOUNT \(\1\)$/i.test(l.text)))continue;
 const currency=/AMOUNT \((USD|CAD|EUR|TRY|CNY|GBP)\)/i.exec(p.lines.find(l=>/^SYSTEM SCOPE QTY/.test(l.text)).text)?.[1].toUpperCase();
 for(const l of p.lines){const m=/^(.{1,80}) Ready-made units [—-] (\d{1,3}) (\d+(?:\.\d+)?) \d+(?:\.\d+)? (\d+(?:\.\d+)?) ([\d,]+\.\d{2})$/i.exec(l.text);if(m&&qty(m[2]))result.push({description:m[1],qty:qty(m[2]),area:m[3],rate:m[4],amount:m[5],currency,page:p.page})}
 }return result;
}

export function lineTotalAudit(rows,commercial){
 const v=commercial?.subtotal;if(!v?.value||v.conflict||!v.page||!rows?.rows?.length||rows.quantity===null||!rows.rows.every(r=>r.documentAmount&&r.lineTotal!==undefined))return null;
 const cents=x=>{const m=/^\$?([\d,]+)(?:\.(\d{2}))?$/.exec(x);return m?BigInt(m[1].replaceAll(',',''))*100n+BigInt(m[2]??0):null},subtotal=cents(v.value);
 if(subtotal===null)return null;const total=rows.rows.reduce((n,r)=>n+cents(r.lineTotal),0n);if(total===subtotal)return null;
 return {difference:(Number(total-subtotal)/100).toFixed(2),page:v.page};
}

// Read an issuer only from explicit seller fields or a legal-name header with
// quotation marker. Bank account holder requires a separate seller/factory
// corroboration. Customer, contact, domain and file names are never issuers.
const normText=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/\s+/g,' ');
export function supplierIdentity(e){
 const page=e?.pages?.find(p=>p.page===1);if(!page)return {value:null,page:null};
 const lines=page.lines.map(l=>l.text.trim()).filter(l=>!bad(l));
 const candidates=new Map();
 const add=s=>{s=s?.trim().replace(/[,;]$/,'');if(s&&s.length<=160&&!/@|https?:|www\.|\b(?:customer|buyer|consultant|contact|address|iban)\b/i.test(s))candidates.set(normText(s),s)};
 const legal=/^(.{2,140}?\b(?:co\.?\s*,?\s*ltd\.?|limited|ltd\.?|inc\.?|corp\.?|llc|gmbh|a\.ş\.|a\.s\.))(?=\s+(?:PI\s*No\.?|Quote(?:\s+No\.?)?|Quotation(?:\s+No\.?)?|Offer(?:\s+No\.?)?)\b|$)/iu;
 for(const l of lines.slice(0,35)){
  const explicit=/^(?:Supplier(?: name)?|Seller(?: name)?|Vendor(?: name)?|Issued by|Tedarikçi(?: adı)?|Satıcı(?: adı)?|Lieferant|Fournisseur)\s*:\s*(.{2,160})$/iu.exec(l);if(explicit){add(explicit[1]);continue}
  if(!/^(?:customer|buyer|account holder|ship to|bill to|client|kunde|müşteri)\b/i.test(l)){
   const m=legal.exec(l);if(m&&!/^\d/.test(m[1])&&lines.some(x=>/\b(?:quotation|quote|offer|proposal|PI No)\b/i.test(x)))add(m[1])
  }
  const holder=/^Account holder\s+(.{3,160})$/i.exec(l);
  if(holder){const token=normText(holder[1]).split(/\s+/)[0];if(token&&lines.some(x=>/^Delivery term\b/i.test(x)&&normText(x).includes(token+' factory')))add(holder[1])}
 }
 return candidates.size===1?{value:[...candidates.values()][0],page:1}:{value:null,page:null}
}
// Same identifier is evidence to inspect even if geometry, type or quantity
// differs. Letter-to-number is allowed only with matching explicit location.
export function positionEvidence(r,request,offer){
 if(request.issues?.includes('duplicate-position')||offer.issues?.includes('duplicate-position'))return {row:null,association:'unknown'};
 const same=offer.rows.filter(x=>x.position===r.position||(/^[A-Z]$/.test(x.position)&&String(x.position.charCodeAt(0)-64)===r.position&&x.description&&r.description&&normText(x.description).replace(/\s/g,'')===normText(r.description).replace(/\s/g,'')));
 if(same.length===1)return {row:same[0],association:'same'};
 if(same.length!==0)return {row:null,association:'unknown'};
 const candidate=matchPosition(r,request,offer);return {row:candidate,association:candidate?'alternative':'unknown'}
}
export function positionRequirements(r,x,request,offer){
 const eq=(a,b)=>a==null||b==null||a===''||b===''?'unknown':a===b?'match':'different';
 const description=!r||!x?'unknown':eq(normText(r.product??r.description),normText(x.product??x.description));
 const type=eq(typeOf(r?.product??r?.description),typeOf(x?.product??x?.description));
 const material=eq(request?.material?.value??r?.profile,offer?.material?.value??x?.profile);
 const dimensions=!r?.geometry||!x?.geometry?'unknown':eq(r.geometry,x.geometry);
 const quantity=eq(r?.qty,x?.qty);
 // Different free-text glazing configurations and descriptions are not,
 // without semantic certificate evidence, proof of technical non-equivalence.
 const glass=eq(normText(r?.glass),normText(x?.glass));
 return {description:description==='match'||type==='match'?'match':type==='different'?'different':description==='different'?'review':'unknown',dimensions,quantity,material,glass:glass==='different'?'review':glass}
}
export function commercialRequirements(request,offer){
 const fields=['currency','incoterm','destination','glassSupply','factoryGlazing','siteInstallation','freight','insurance','tax','customs','unloading'];
 return fields.filter(f=>request?.[f]?.value!=null||request?.[f]?.conflict).map(field=>{
  const a=request[field],b=offer?.[field];let status='unknown';
  if(!a.conflict&&!b?.conflict&&b?.value!=null){
   if(a.value===b.value||a.value==='required'&&b.value==='included')status='match';
   else if(a.value==='required'&&b.value==='excluded'||['currency','incoterm'].includes(field)||['included','excluded'].includes(a.value)&&['included','excluded'].includes(b.value))status='different';
   else status='review';
  }
  return {field,request:a,offer:b??{value:null,page:null,conflict:false},status};
 })
}

// Exact declared whole-unit Uw/Ud, compared only when units and scope are
// unambiguous. Other field/system values are displayed but never substituted.
export function wholePerformance(row){
 const values=new Map();for(const s of row?.performance??[]){const m=/^Explicit performance: (Uw|Ud)\s*:\s*(\d+(?:[.,]\d+)?)\s*W\/m²[·.]?K$/i.exec(s);if(m){const k=m[1].toLowerCase(),n=Number(m[2].replace(',','.')),a=values.get(k)??new Set();if(Number.isFinite(n)&&n>0&&n<=30)a.add(n);values.set(k,a)}}
 return Object.fromEntries([...values].map(([k,s])=>[k,s.size===1?[...s][0]:null]))
}
export function performanceCheck(r,x){
 const a=wholePerformance(r),b=wholePerformance(x),keys=Object.keys(a);if(!keys.length)return 'unknown';
 const results=keys.map(k=>a[k]==null||b[k]==null?'unknown':b[k]<=a[k]?'match':'different');
 return results.includes('different')?'different':results.every(s=>s==='match')?'match':'unknown'
}
export function eligibilityAssessment({checks,terms,performance,association,requestReady=true,offerReady=true,hasNafsRequirement=false,hasNafsEvidence=false}){
 const technical=[...Object.values(checks),performance],commercial=terms.map(c=>c.status);
 const different=technical.includes('different')||commercial.includes('different');
 if(different)return 'ineligible';
 // No automatic green on unknown or provisional documents. Where RFQ asks
 // for NAFS, the PDF reference is not an independently checked certificate.
 if(!requestReady||!offerReady||association!=='same'||!['currency','incoterm'].every(f=>terms.some(c=>c.field===f&&c.status==='match'))||technical.some(x=>x!=='match')||commercial.some(x=>x!=='match')||(hasNafsRequirement&&!hasNafsEvidence))return 'pending';
 return 'eligible';
}
