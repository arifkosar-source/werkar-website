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
 for(const p of pages){if(!Number.isInteger(p.page)||p.page<1||p.page>pageCount||selected.has(p.page)||!Array.isArray(p.lines)||p.lines.length>10000)throw Error('page');if(p.issues!==undefined&&(!Array.isArray(p.issues)||p.issues.length>1||p.issues.some(i=>i!=='rotated-text-review')))throw Error('page-issues');if(p.itemBlockLines!=null&&(!Array.isArray(p.itemBlockLines)||p.itemBlockLines.length>1000))throw Error('item-block-lines');if(p.drawingBlockLines!=null&&(!Array.isArray(p.drawingBlockLines)||p.drawingBlockLines.length>400||typeof p.drawingIncomplete!=='boolean'))throw Error('drawing-block-lines');selected.add(p.page);for(const l of [...p.lines,...(p.itemBlockLines??[]),...(p.drawingBlockLines??[])]){if(typeof l.text!=='string'||l.text.length>10000||!Number.isSafeInteger(l.line)||l.line<1)throw Error('text');size+=new TextEncoder().encode(l.text).length;if(size>MAX_TEXT)throw Error('text-limit')}}
 return {schema:'werkar-device-pdf-candidate-v1',sha256,byteLength,pageCount,pages,verified:false,priceComparable:false}
}
const table=/^(\d{1,3})\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+)\s+(\d+)\s+(.+?)\s+(\d+\.\d+)\s+(\d{1,3})\s+set\s+\d+(?:\.\d+)?\s*m²\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+\$([\d,.]+)$/i;
export function candidateRows(e,layout,selectedPages){
 if(e?.schema!=='werkar-device-pdf-candidate-v1'||e.verified!==false||!['item-block','inch-table','drawing-system'].includes(layout))throw Error('candidate');
 validatePageSelection(selectedPages,e.pageCount);
 const rows=[],issues=[],services=[],map=new Map(),serviceMap=new Map();let header=false;
 const add=(row,dedup=false)=>{if(rows.length>=MAX_ROWS){issues.push('row-limit');return}if(serviceMap.has(row.position)){issues.push('duplicate-position');return}const old=map.get(row.position);
  if(old){if(dedup&&[old.qty,old.width,old.height,old.unit,old.description].join('|')===[row.qty,row.width,row.height,row.unit,row.description].join('|'))return;issues.push('duplicate-position');return}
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
    if(!g.geometry){issues.push('position-review');continue}add({position:pos(m[1]),description:block[1],qty:qty(q[0][1]),page,...g,amount:null},true)
   }
  }else if(layout==='inch-table'){
   if(ls.some(x=>/\bWidth\s+Height\b/i.test(x))&&ls.some(x=>/\bW\/mm\s+H\/mm\b/.test(x)&&/\bQTY\b/.test(x))&&ls.some(x=>/\bIn''\s+In''/.test(x)))header=true;
   for(const x of ls){const m=table.exec(x);if(m&&header&&qty(m[8])){const g=geom(m[2],m[3],'in');if(!g.geometry){issues.push('position-review');continue}add({position:pos(m[1]),description:m[6],qty:qty(m[8]),page,...g,amount:m[9]})}else if(/^\d{1,3}\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+\d+\s+\d+\b/.test(x))issues.push('position-review')}
  }else{
   // Browser text cannot safely associate multiple drawing columns. Only an
   // isolated position plus one quantity on the next bounded lines is suggested.
   for(let i=0;i<ls.length;i++){const heads=[...ls[i].matchAll(/Poz:\s*(\d{1,3}),/g)];if(!heads.length)continue;
    if(heads.length!==1){issues.push('drawing-review');continue}let end=i+1;while(end<Math.min(i+5,ls.length)&&!(/Poz:\s*\d/.test(ls[end])))end++;
    const values=ls.slice(i+1,end).flatMap(x=>[...x.matchAll(/Adt:\s*(\d{1,3})\b/g)]);if(values.length!==1||!qty(values[0][1])){issues.push('drawing-review');continue}
    add({position:pos(heads[0][1]),description:null,qty:qty(values[0][1]),page,width:null,height:null,unit:null,geometry:null,amount:null})
   }
  }
 }
 // Strict, explicit labelled per-position pricing only. The trailing amount of
 // the legacy inch-table has ambiguous unit/line semantics; do not infer either.
 if(layout!=='item-block')for(const r of rows){
   const p=e.pages.find(x=>x.page===r.page);
   const candidates=(p?.lines??[]).map(x=>/^Position:\s*(\d{1,3})\s*\|\s*Unit price:\s*(CAD|USD|EUR|TRY|CNY|GBP)\s+(\d{1,9}\.\d{2})\s*\|\s*Line total:\s*(CAD|USD|EUR|TRY|CNY|GBP)\s+(\d{1,9}\.\d{2})$/i.exec(x.text.trim())).filter(m=>m&&pos(m[1])===r.position);
   const m=candidates[0],cents=x=>BigInt(x.replace('.',''));
   if(candidates.length===1&&m[2].toUpperCase()===m[4].toUpperCase()&&cents(m[3])*BigInt(r.qty)===cents(m[5])&&!issues.length){
    r.unitPrice=m[3];r.lineTotal=m[5];r.priceCurrency=m[2].toUpperCase()
   }else if(candidates.length)issues.push('position-price-review');
 }
 if(!rows.length)issues.push('no-rows');if(issues.length)for(const r of rows){delete r.unitPrice;delete r.lineTotal;delete r.priceCurrency;}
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
  }else{
   if(/(?:^|\s)Supply Only\s*$/i.test(s))add('siteInstallation','excluded',n);
   if(/✕\s*Factory glazing\b/i.test(s))add('factoryGlazing','excluded',n);
   if(/✕\s*Installation labor\b/i.test(s))add('siteInstallation','excluded',n);
   if(/Site survey, shipping insurance, customs clearance and duties at destination are not included\.?/i.test(s)){add('insurance','excluded',n);add('customs','excluded',n)}
  }
  let date=/^Prices valid until\s+([A-Za-z]{3,9}\s+\d{1,2}\s+\d{4})\.?$/i.exec(s);if(date)add('validUntil',date[1],n);
  date=/^Validity\s+(.{1,120})$/i.exec(s);if(date)add('validUntil',date[1],n);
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
