/* Review-only evidence and arithmetic. No DB, OCR, model inference or network. */
const HASH=/^[a-f0-9]{64}$/;
const AMOUNT=/^\d{1,12}(?:\.\d{1,6})?$/;
const asMicros=v=>{if(typeof v!=='string'||!AMOUNT.test(v))throw Error('invalid-decimal');const [a,b='']=v.split('.');return BigInt(a)*1000000n+BigInt(b.padEnd(6,'0')||'0')};
const decimal=n=>{const x=n<0n?-n:n;return (n<0n?'-':'')+x/1000000n+'.'+String(x%1000000n).padStart(6,'0')};
const gcd=(a,b)=>b?gcd(b,a%b):a;
function fraction(n,d){if(n<=0n||d<=0n)throw Error('invalid-dimension');const g=gcd(n,d);return {numerator:String(n/g),denominator:String(d/g)}}
export function exactMillimetres(value,unit){
 if(typeof value!=='string'||value.length>28||!['mm','cm','in'].includes(unit))throw Error('invalid-dimension');
 let n,d;
 if(AMOUNT.test(value)){n=asMicros(value);d=1000000n}
 else if(unit==='in'){
   const m=/^(?:(\d{1,6}) )?(\d{1,4})\/(\d{1,4})$/.exec(value);
   if(!m||Number(m[2])>=Number(m[3])||!Number(m[3]))throw Error('invalid-dimension');
   d=BigInt(m[3]);n=BigInt(m[1]||0)*d+BigInt(m[2]);
 }else throw Error('invalid-dimension');
 if(unit==='in'){n*=254n;d*=10n}else if(unit==='cm')n*=10n;
 return fraction(n,d)
}
export function validateEvidence(e){
 if(e?.schema!=='werkar-native-pdf-evidence-v1'||!HASH.test(e.sha256)||!Number.isSafeInteger(e.byteLength)||e.byteLength<=0||e.byteLength>12*1024*1024||!Array.isArray(e.pages)||e.pages.length<1||e.pages.length>80)throw Error('invalid-evidence');
 let size=0;
 const byRef=new Map();
 for(let i=0;i<e.pages.length;i++){
   const p=e.pages[i];
   if(p.page!==i+1||!['native-text','no-native-text'].includes(p.status)||!Array.isArray(p.lines)||p.lines.length>10000||(p.status==='no-native-text')!==(!p.lines.length))throw Error('invalid-page');
   let last=0;
   for(const row of p.lines){
     if(!Number.isSafeInteger(row.line)||row.line<=last||typeof row.text!=='string'||!row.text.trim()||row.text.length>10000||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(row.text))throw Error('invalid-line');
     size+=new TextEncoder().encode(row.text).length;if(size>2*1024*1024)throw Error('text-limit');
     last=row.line;byRef.set(p.page+':'+row.line,row.text)
   }
 }
 return byRef
}
// Only a column format whose boundary and unit are explicit can suggest rows.
// Unknown vendor tables/drawings remain raw evidence, not guessed.
const ROW=/^POS\s+(\S+)\s*\|\s*([^|]+?)\s*\|\s*([\d ./]+?)\s*[x×]\s*([\d ./]+?)\s+(mm|cm|in)\s*\|\s*QTY\s+(\d{1,3})(?:\s*\|\s*TOTAL\s+(\d{1,12}(?:\.\d{1,6})?))?$/i;
export function reviewPdfEvidence(e,{kind,selectedPages}={}){
 validateEvidence(e);
 if(!['rfq','supplier-quote'].includes(kind)||!Array.isArray(selectedPages)||!selectedPages.length||new Set(selectedPages).size!==selectedPages.length||selectedPages.some(p=>!Number.isInteger(p)||p<1||p>e.pages.length))throw Error('explicit-page-classification-required');
 const rows=[],issues=[],unclassified=[],currencies=new Set(),incoterms=new Set(),scope={};
 const amounts={},commercialEvidence={currency:[],incoterm:[]};let moneySymbol=false;
 const refs=(p,l)=>({sha256:e.sha256,page:p,line:l});
 for(const page of e.pages.filter(p=>selectedPages.includes(p.page))){
   if(page.status==='no-native-text')issues.push({code:'no-native-text',page:page.page});
   for(const l of page.lines){
     const s=l.text.trim(),source=refs(page.page,l.line),m=ROW.exec(s);
     if(l.anomalous||s.includes('\ufffd')){issues.push({code:'position-text-anomaly',source});continue}
     if(m){
       try{
         const qty=Number(m[6]);if(qty<1)throw Error('qty');
         const row={position:m[1],description:m[2],width:m[3],height:m[4],unit:m[5].toLowerCase(),qty,widthMm:exactMillimetres(m[3],m[5].toLowerCase()),heightMm:exactMillimetres(m[4],m[5].toLowerCase()),lineTotal:m[7]??null,sources:[source]};
         const previous=rows.find(r=>r.position===row.position);
         if(previous){
           const {sources,...a}=previous,{sources:_,...b}=row;
           if(JSON.stringify(a)===JSON.stringify(b)&&kind==='rfq')previous.sources.push(source);
           else issues.push({code:kind==='rfq'?'conflicting-position':'duplicate-supplier-position',sources:[...previous.sources,source]});
         }else if(rows.length>=200)issues.push({code:'position-limit',source});else rows.push(row);
       }catch{issues.push({code:'unreadable-position',source})}
       continue;
     }
     let term=/^CURRENCY:\s*([A-Z]{3}|\$)$/i.exec(s);
     if(term){commercialEvidence.currency.push(source);if(term[1]==='$')moneySymbol=true;else currencies.add(term[1].toUpperCase());continue}
     term=/^INCOTERM:\s*(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)$/i.exec(s);if(term){commercialEvidence.incoterm.push(source);incoterms.add(term[1].toUpperCase());continue}
     term=/^(GLASS SUPPLY|FACTORY GLAZING|SITE INSTALLATION|FREIGHT|TAX|INSURANCE|PACKAGING|CUSTOMS):\s*(INCLUDED|EXCLUDED)$/i.exec(s);
     if(term){const k=term[1].toUpperCase(),v=term[2].toLowerCase();if(scope[k]&&scope[k].value!==v){scope[k].value='conflict';issues.push({code:'scope-conflict',source})}else scope[k]={value:v,source};continue}
     term=/^(PRODUCT SUBTOTAL|PACKAGING COST|GRAND TOTAL):\s*(\d{1,12}(?:\.\d{1,6})?)$/i.exec(s);
     if(term){const k=term[1].toUpperCase();if(amounts[k]&&asMicros(amounts[k].value)!==asMicros(term[2]))issues.push({code:'total-conflict',source});else amounts[k]={value:term[2],source};continue}
     unclassified.push(source);
   }
 }
 if(currencies.size!==1&&kind==='supplier-quote')issues.push({code:currencies.size>1?'currency-conflict':moneySymbol?'ambiguous-currency-symbol':'currency-missing'});
 if(incoterms.size!==1&&kind==='supplier-quote')issues.push({code:'incoterm-review'});
 if(!rows.length)issues.push({code:'no-structured-rows'});
 let lineSubtotal=null;
 if(rows.length&&rows.every(r=>r.lineTotal!==null)){
   const sum=rows.reduce((a,r)=>a+asMicros(r.lineTotal),0n);lineSubtotal=decimal(sum);
   if(amounts['PRODUCT SUBTOTAL']){
     const d=sum-asMicros(amounts['PRODUCT SUBTOTAL'].value);
     if(d)issues.push({code:'subtotal-mismatch',difference:decimal(d),source:amounts['PRODUCT SUBTOTAL'].source});
   }
 }
 if(amounts['PRODUCT SUBTOTAL']&&amounts['PACKAGING COST']&&amounts['GRAND TOTAL']){
   const d=asMicros(amounts['PRODUCT SUBTOTAL'].value)+asMicros(amounts['PACKAGING COST'].value)-asMicros(amounts['GRAND TOTAL'].value);
   if(d)issues.push({code:'grand-total-review',difference:decimal(d),source:amounts['GRAND TOTAL'].source})
 }
 // Never authorize comparable or persisted values from extracted text.
 return {schema:'werkar-pdf-review-v1',sha256:e.sha256,kind,status:'manual-review-required',priceComparable:false,selectedPages:[...selectedPages],rows,issues,unclassified,currency:currencies.size===1?[...currencies][0]:null,incoterm:incoterms.size===1?[...incoterms][0]:null,scope,amounts,commercialEvidence,lineSubtotal,quantityCandidate:issues.some(i=>i.code.includes('position')||i.code==='no-native-text')?null:rows.length?rows.reduce((a,r)=>a+r.qty,0):null}
}

// Exact geometry grouping is only a coverage hint, never technical equivalence or price allocation.
export function dimensionCoverage(rfq,offer){
 if(rfq?.kind!=='rfq'||offer?.kind!=='supplier-quote'||rfq.status!=='manual-review-required'||offer.status!=='manual-review-required')throw Error('review-input');
 if(rfq.quantityCandidate===null||offer.quantityCandidate===null||offer.issues?.some(i=>i.code==='position-total-review')||[...rfq.rows,...offer.rows].some(r=>!r.widthMm||!r.heightMm))return {status:'unresolved',groups:[],technicalMatch:false};
 function group(rows){
   const map=new Map();
   for(const r of rows){
     const k=[r.widthMm.numerator,r.widthMm.denominator,r.heightMm.numerator,r.heightMm.denominator].join('/');
     const g=map.get(k)||{qty:0,positions:[]};g.qty+=r.qty;g.positions.push(r.position);map.set(k,g)
   }
   return map
 }
 const a=group(rfq.rows),b=group(offer.rows),keys=new Set([...a.keys(),...b.keys()]);
 const groups=[...keys].map(key=>({key,requested:a.get(key)||{qty:0,positions:[]},offered:b.get(key)||{qty:0,positions:[]}}));
 return {status:groups.every(g=>g.requested.qty===g.offered.qty)?'candidate-quantity-match':'candidate-quantity-difference',groups,technicalMatch:false}
}
