/* Layout-specific, review-only adapters. All inputs remain private.
 * A native text layer is not proof of what is visibly printed. */
import {validateEvidence,exactMillimetres} from './quote-pdf-evidence.js';
const pos=s=>String(Number(s));
const qty=s=>Number(s);
const num=/^(?:\d{1,12}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,6})?$/;
function amount(s){if(!num.test(s))throw Error('invalid-amount');return s.replaceAll(',','')}
function micros(s){const [a,b='']=amount(s).split('.');return BigInt(a)*1000000n+BigInt(b.padEnd(6,'0')||'0')}
function decimal(n){const a=n<0n?-n:n;return (n<0n?'-':'')+a/1000000n+'.'+String(a%1000000n).padStart(6,'0')}
const ref=(e,p,l)=>({sha256:e.sha256,page:p.page,line:l.line});
function start(e,kind,selectedPages,order){
 validateEvidence(e);
 if(e.extractionOrder!==order||!Array.isArray(selectedPages)||!selectedPages.length||new Set(selectedPages).size!==selectedPages.length||selectedPages.some(n=>!Number.isInteger(n)||n<1||n>e.pages.length))throw Error('explicit-layout-page-selection');
 return {schema:'werkar-layout-review-v1',sha256:e.sha256,kind,status:'manual-review-required',priceComparable:false,selectedPages:[...selectedPages],rows:[],services:[],issues:[],scope:{},amounts:{},systemTotals:[],currency:null,incoterm:null,commercialEvidence:{},quantityCandidate:null}
}
function dimensions(w,h,unit){return {width:w,height:h,unit,widthMm:exactMillimetres(w,unit),heightMm:exactMillimetres(h,unit)}}
function add(r,row,rfq=false){
 const prev=r.rows.find(x=>x.position===row.position);
 if(prev){const {sources,...a}=prev,{sources:_,...b}=row;
  if(rfq&&JSON.stringify(a)===JSON.stringify(b))prev.sources.push(...row.sources);
  else r.issues.push({code:'position-conflict',sources:[...prev.sources,...row.sources]});
 }else if(r.rows.length>=200)r.issues.push({code:'position-limit'});
 else r.rows.push(row)
}
function finish(r){
 if(!r.rows.length)r.issues.push({code:'no-position-rows'});
 r.quantityCandidate=r.rows.length&&!r.issues.some(i=>i.code.includes('position')||i.code==='no-native-text')?r.rows.reduce((a,b)=>a+b.qty,0):null;
 return r
}
function selected(e,pages){return e.pages.filter(p=>pages.includes(p.page))}
const missing=(r,p)=>{if(p.status==='no-native-text')r.issues.push({code:'no-native-text',page:p.page});if(p.lines.some(l=>l.anomalous||l.text.includes('\ufffd')))r.issues.push({code:'position-text-anomaly',page:p.page})};

// Object-order native RFQ line blocks: Item #, room, Quantity, explicitly named Frame Dimensions.
// Summary / dimensional notes / old commercial pages are not selected automatically.
export function reviewItemBlockRfq(e,pages){
 const r=start(e,'rfq',pages,'object-order');
 for(const p of selected(e,pages)){
  missing(r,p);
  const ls=p.lines, starts=ls.flatMap((l,i)=>/^Item #:\s*\d{1,3}$/.test(l.text.trim())?[i]:[]);
  if(!starts.length&&p.lines.length)r.issues.push({code:'no-position-block',page:p.page});
  for(let j=0;j<starts.length;j++){
   const i=starts[j],rows=ls.slice(i,starts[j+1]??ls.length),head=rows[0],id=pos(head.text.trim().match(/\d+$/)[0]);
   const name=rows[1]?.text.trim(),q=/^Quantity:\s*(\d{1,3})$/.exec(rows[2]?.text.trim()||'');
   const frames=rows.flatMap((l,k)=>l.text.trim()==='Frame Dimensions:'?[k]:[]);
   if(!q||qty(q[1])<1||!name){r.issues.push({code:'unreadable-position',source:ref(e,p,head)});continue}
   if(/^INSTALLATION$/i.test(name)&&!frames.length){
     if(r.services.some(s=>s.position===id)||r.rows.some(s=>s.position===id))r.issues.push({code:'position-conflict',source:ref(e,p,head)});
     else r.services.push({position:id,description:name,qty:qty(q[1]),sources:rows.slice(0,3).map(x=>ref(e,p,x))});continue
   }
   if(r.services.some(s=>s.position===id)||frames.length!==1){r.issues.push({code:'frame-position-unresolved',source:ref(e,p,head)});continue}
   const dim=rows[frames[0]+1],m=/^W:\s*([\d ./]+)\s*x\s*H:\s*([\d ./]+)\s*(inch|in|mm|cm)$/i.exec(dim?.text.trim()||'');
   try{
    if(!m)throw Error('frame');
    const unit=m[3].toLowerCase()==='inch'?'in':m[3].toLowerCase();
    add(r,{position:id,description:name,qty:qty(q[1]),...dimensions(m[1].trim(),m[2].trim(),unit),lineTotal:null,sources:[...rows.slice(0,3),rows[frames[0]],dim].map(x=>ref(e,p,x))},true)
   }catch{r.issues.push({code:'frame-position-unresolved',source:ref(e,p,head)})}
  }
 }
 return finish(r)
}

// Table with inch dimensions, rounded separately printed mm, U-factor, quantity,
// areas and line amount. Only rows with full column anchors can become candidates.
const TABLE=/^(\d{1,3})\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+)\s+(\d+)\s+(.+?)\s+(\d+\.\d+)\s+(\d{1,3})\s+set\s+\d+(?:\.\d+)?\s*m²\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+\$([\d,.]+)$/i;
function put(r,key,value,source){
 if(r.amounts[key]&&micros(r.amounts[key].value)!==micros(value))r.issues.push({code:'total-conflict',source});
 else r.amounts[key]={value:amount(value),source}
}
function term(r,key,value,source){
 if(r[key]&&r[key]!==value){r.issues.push({code:key+'-conflict',source});r[key]=null;return}
 if(!r.issues.some(i=>i.code===key+'-conflict')){r[key]=value;r.commercialEvidence[key]=source}
}
export function reviewInchTableOffer(e,pages){
 const r=start(e,'supplier-quote',pages,'layout');
 let reportedQty=null, sawDollar=false, header=false, orientation=false, metricColumns=false;
 for(const p of selected(e,pages)){
  missing(r,p);
  for(const l of p.lines){
   const s=l.text.trim(),source=ref(e,p,l),m=TABLE.exec(s);
   if(/\bWidth\s+Height\b/i.test(s))orientation=true;
   if(/\bW\/mm\s+H\/mm\b/.test(s)&&/\bQTY\b/.test(s)&&orientation)metricColumns=true;
   if(/\bIn''\s+In''/.test(s)&&metricColumns)header=true;
   if(m){
    try{
     if(!header||qty(m[8])<1)throw Error('table');
     add(r,{position:pos(m[1]),description:m[6],qty:qty(m[8]),...dimensions(m[2],m[3],'in'),printedWidthMm:m[4],printedHeightMm:m[5],lineTotal:amount(m[9]),sources:[source]});
     sawDollar=true
    }catch{r.issues.push({code:'table-position-unresolved',source})}
    continue
   }
   if(/^\d{1,3}\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s+\d+\s+\d+\b/.test(s))r.issues.push({code:'table-position-unresolved',source});
   let a=/\bTrade Term\s+(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\s*$/i.exec(s);
   if(a)term(r,'incoterm',a[1].toUpperCase(),source);
   a=/^Currency\s*:?\s+(USD|CAD|EUR|GBP|TRY|CNY)\s*$/i.exec(s);if(a)term(r,'currency',a[1].toUpperCase(),source);
   a=/^Qty\.\s+(\d+)\s+\d+(?:\.\d+)?\s*(?:㎡|m²)\s+\$([\d,.]+)$/.exec(s);
   if(a){if(reportedQty!==null&&reportedQty!==qty(a[1]))r.issues.push({code:'position-total-conflict',source});reportedQty=qty(a[1]);put(r,'PRODUCT SUBTOTAL',a[2],source)}
   a=/\bExport Wooden Case Fee\s+\$([\d,.]+)$/.exec(s);if(a)put(r,'PACKAGING COST',a[1],source);
   a=/\bTotal Order Amount\s+\$([\d,.]+)$/.exec(s);if(a)put(r,'GRAND TOTAL',a[1],source)
  }
 }
 finish(r);r.reportedQty=reportedQty;
 if(reportedQty===null||r.quantityCandidate!==reportedQty)r.issues.push({code:'position-total-review'});
 if(r.rows.length&&!r.issues.some(i=>i.code==='position-total-review'))r.reportedQuantityMatches=true;
 if(!r.currency)r.issues.push({code:sawDollar?'ambiguous-currency-symbol':'currency-unresolved'});
 if(!r.incoterm)r.issues.push({code:'incoterm-review'});
 if(r.rows.length){
  const sum=r.rows.reduce((n,x)=>n+micros(x.lineTotal),0n);r.lineSubtotal=decimal(sum);
  if(r.amounts['PRODUCT SUBTOTAL']){const delta=sum-micros(r.amounts['PRODUCT SUBTOTAL'].value);if(delta)r.issues.push({code:'subtotal-mismatch',difference:decimal(delta)})}
 }
 if(r.amounts['PRODUCT SUBTOTAL']&&r.amounts['PACKAGING COST']&&r.amounts['GRAND TOTAL']){
  const delta=micros(r.amounts['PRODUCT SUBTOTAL'].value)+micros(r.amounts['PACKAGING COST'].value)-micros(r.amounts['GRAND TOTAL'].value);
  if(delta)r.issues.push({code:'grand-total-review',difference:decimal(delta)})
 }
 return r
}

// Drawing layout: quantity anchors belong to a column only when uniquely aligned.
// No dimension or price allocation from flattened drawing numbers.
export function reviewDrawingSystemOffer(e,{drawingPages,summaryPages}={}){
 const r=start(e,'supplier-quote',[...(drawingPages||[]),...(summaryPages||[])],'layout');
 if(!drawingPages?.length||!summaryPages?.length)throw Error('explicit-drawing-summary-pages');
 for(const p of selected(e,drawingPages)){
  missing(r,p);
  const ls=p.lines;
  for(let i=0;i<ls.length;i++){
   const heads=[...ls[i].text.matchAll(/Poz:\s*(\d{1,3}),/g)];if(!heads.length)continue;
   const quantities=heads.map(()=>[]);
   for(let j=i+1;j<Math.min(i+5,ls.length);j++){
    if(/Poz:\s*\d/.test(ls[j].text))break;
    for(const m of ls[j].text.matchAll(/Adt:\s*(\d{1,3})\b/g)){
     const near=heads.flatMap((h,k)=>Math.abs(h.index-m.index)<=4?[k]:[]);
     if(near.length===1)quantities[near[0]].push({qty:qty(m[1]),line:ls[j]});
     else r.issues.push({code:'drawing-position-quantity-unresolved',source:ref(e,p,ls[j])})
    }
   }
   for(let k=0;k<heads.length;k++){
    const matches=quantities[k],source=ref(e,p,ls[i]);
    if(matches.length!==1||matches[0].qty<1){r.issues.push({code:'drawing-position-quantity-unresolved',source});continue}
    add(r,{position:pos(heads[k][1]),qty:matches[0].qty,widthMm:null,heightMm:null,lineTotal:null,sources:[source,ref(e,p,matches[0].line)],geometryStatus:'visual-review-required'})
   }
  }
 }
 for(const p of selected(e,summaryPages)){
  missing(r,p);
  const ls=p.lines;let header=false;
  for(const l of ls){
   const s=l.text.trim(),source=ref(e,p,l);
   if(/^SYSTEM\s+SCOPE\s+QTY\s*\(pcs\).*AMOUNT\s*\([A-Z]{3}\)/i.test(s)){header=true;continue}
   let m=/^Currency\s+(USD|CAD|EUR|GBP|TRY|CNY)\b/i.exec(s);if(m)term(r,'currency',m[1].toUpperCase(),source);
   m=/^Delivery term\s+(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\b/i.exec(s);if(m)term(r,'incoterm',m[1].toUpperCase(),source);
   m=/^(.+?)\s{2,}Ready-made units\s*[^\d]*\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([\d,.]+)$/.exec(s);
   if(m&&header){r.systemTotals.push({system:m[1],qty:qty(m[2]),areaM2:m[3],amount:amount(m[6]),source});continue}
   m=/^TOTAL\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([\d,.]+)$/.exec(s);
   if(m&&header){r.reportedQty=qty(m[1]);put(r,'GRAND TOTAL',m[4],source)}
   if(/^Scope\s+READY-MADE UNITS\s*[^\w]*\s*GLASS INCLUDED$/i.test(s))r.scope.glassSupply={value:'included',source};
   if(/^✕\s*Factory glazing\b/i.test(s))r.scope.factoryGlazing={value:'excluded',source};
   if(/^✕\s*Installation labor\b/i.test(s))r.scope.siteInstallation={value:'excluded',source};
   if(/shipping insurance, customs clearance and duties at destination are not included\.$/i.test(s)){r.scope.insurance={value:'excluded',source};r.scope.customs={value:'excluded',source}}
  }
 }
 finish(r);
 if(r.reportedQty!==r.quantityCandidate||r.systemTotals.reduce((a,b)=>a+b.qty,0)!==r.reportedQty)r.issues.push({code:'position-total-review'});
 if(r.amounts['GRAND TOTAL']&&r.systemTotals.length){const delta=r.systemTotals.reduce((a,b)=>a+micros(b.amount),0n)-micros(r.amounts['GRAND TOTAL'].value);if(delta)r.issues.push({code:'aggregate-total-mismatch',difference:decimal(delta)})}
 r.issues.push({code:'drawing-visual-review-required'},{code:'aggregate-price-no-position-allocation'});
 return r
}
