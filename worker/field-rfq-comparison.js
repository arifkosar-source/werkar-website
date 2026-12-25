/* Pure comparison preview for frozen RFQs. No storage, network, supplier contact or order creation. */
const rateScale=10n**8n, priceScale=10n**6n;
const flags=['glassSupply','factoryGlazing','siteInstallation','freight','tax'];
const modes=['supply','installed'];
const inclusion=['include','exclude'];
const id=v=>typeof v==='string'&&v.length>0&&v.length<=80&&v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v);
const currency=v=>typeof v==='string'&&/^[A-Z]{3}$/.test(v);
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const decimal=(v,places)=>{if(typeof v!=='string'||!new RegExp(`^\\d{1,12}(?:\\.\\d{1,${places}})?$`).test(v))throw Error('decimal');const [a,b='']=v.split('.');return BigInt(a)*10n**BigInt(places)+BigInt(b.padEnd(places,'0')||'0')};
const money=(n,scale)=>{const cents=(n*100n+scale/2n)/scale;return `${cents/100n}.${String(cents%100n).padStart(2,'0')}`};
const key=v=>v.toUpperCase();
const scopes=(value)=>value&&flags.every(k=>inclusion.includes(value[k]))&&((value.mode==='installed'&&value.siteInstallation==='include')||(value.mode==='supply'&&value.siteInstallation==='exclude'));
const sameScope=(a,b)=>scopes(a)&&scopes(b)&&a.mode===b.mode&&flags.every(k=>a[k]===b[k]);
function basisFor(row,basis,freightNormalization=false){
 if(!scopes(basis)||!modes.includes(basis.mode)||!(row.scope==='both'||row.scope===basis.mode))throw Error('basisScope');
 for(const f of flags.filter(x=>x!=='tax'&&(!freightNormalization||x!=='freight')))if(inclusion.includes(row[f])&&row[f]!==basis[f])throw Error('basisConflict');
 return {mode:basis.mode,...Object.fromEntries(flags.map(f=>[f,basis[f]]))};
}
/* Verified snapshot wrapper is returned by GET field_rfq; callers must fetch it by project/id and authorize separately. */
function compareRfqInternal({snapshot,sha256},replies,options,freightNormalization=false){
 if(snapshot?.schema!=='werkar-rfq-v1'||!id(snapshot.id)||!id(snapshot.projectId)||!digest(sha256)||!Array.isArray(snapshot.rows)||!snapshot.rows.length||snapshot.rows.length>100)throw Error('snapshot');
 if(!Array.isArray(replies)||replies.length>100||!currency(options?.baseCurrency)||!date(options?.comparisonDate)||!Array.isArray(options?.basis)||!Array.isArray(options?.rates)||options.rates.length>100)throw Error('options');
 const positions=new Map(),basisMap=new Map();
 for(const row of snapshot.rows){if(!id(row.pos)||!Number.isInteger(row.qty)||row.qty<1||row.qty>999||positions.has(key(row.pos)))throw Error('snapshotPosition');positions.set(key(row.pos),row)}
 for(const r of options.basis){if(!id(r?.pos)||!positions.has(key(r.pos))||basisMap.has(key(r.pos)))throw Error('basisPosition');basisMap.set(key(r.pos),basisFor(positions.get(key(r.pos)),r,freightNormalization))}
 if(basisMap.size!==positions.size)throw Error('basisCoverage');
 const rates=new Map();for(const r of options.rates){if(!currency(r?.currency)||r.currency===options.baseCurrency||rates.has(r.currency)||!date(r.asOf)||r.asOf!==options.comparisonDate||typeof r.source!=='string'||!r.source.trim()||r.source.length>160)throw Error('rateMetadata');const amount=decimal(r.rate,8);if(!amount)throw Error('rate');rates.set(r.currency,{amount,value:r.rate,asOf:r.asOf,source:r.source})}
 const observed=new Set();
 const suppliers=replies.map(q=>{
   if(!id(q?.quotationId)||!id(q.supplierId)||observed.has(q.quotationId)||!currency(q.currency)||!date(q.quoteDate)||q.quoteDate>options.comparisonDate||!Array.isArray(q.lines)||q.lines.length>200)throw Error('reply');observed.add(q.quotationId);
   if(q.projectId!==snapshot.projectId||q.rfqId!==snapshot.id||q.snapshotSha256!==sha256)throw Error('replySnapshot');
   if(q.validUntil!==null&&q.validUntil!==undefined&&(!date(q.validUntil)||q.validUntil<q.quoteDate))throw Error('validUntil');
   const expired=q.validUntil!==null&&q.validUntil!==undefined&&q.validUntil<options.comparisonDate;
   const lineMap=new Map();for(const l of q.lines){if(!id(l?.pos)||!positions.has(key(l.pos))||!modes.includes(l.mode))throw Error('replyPosition');const k=key(l.pos)+'/'+l.mode;if(lineMap.has(k))throw Error('duplicateReplyPosition');lineMap.set(k,l)}
   const fx=q.currency===options.baseCurrency?{amount:rateScale,value:'1',asOf:options.comparisonDate,source:'same-currency'}:rates.get(q.currency);
   let quoted=0,comparable=0,qtyCovered=0,total=0n;
   const lines=[...positions].map(([k,row])=>{
     const expected=basisMap.get(k),l=lineMap.get(k+'/'+expected.mode);const result={pos:row.pos,requestedQty:row.qty,mode:expected.mode,quotedQty:null,originalAmount:null,normalizedAmount:null,reason:null};
     if(!l){result.reason=lineMap.has(k+'/'+(expected.mode==='supply'?'installed':'supply'))?'different-mode':'not-quoted';return result}
     quoted++;if(!Number.isInteger(l.qty)||l.qty<1||l.qty>999)throw Error('replyQuantity');result.quotedQty=l.qty;
     let p;try{p=decimal(l.unitPrice,6)}catch{result.reason='invalid-price';return result} result.originalAmount=money(p*BigInt(l.qty),priceScale);
     if(l.qty!==row.qty){result.reason='quantity-mismatch';return result}
     qtyCovered+=row.qty;
     if(!sameScope(l,expected)){result.reason='scope-mismatch-or-unknown';return result}
     if(l.technicalMatch!=='confirmed-by-supplier'){result.reason='technical-match-unconfirmed';return result}
     if(expired){result.reason='expired';return result}
     if(!q.validUntil){result.reason='validity-unconfirmed';return result}
     if(!fx){result.reason='missing-rate';return result}
     const exact=p*BigInt(l.qty)*fx.amount;total+=exact;comparable++;result.normalizedAmount=money(exact,priceScale*rateScale);return result;
   });
   return {quotationId:q.quotationId,supplierId:q.supplierId,currency:q.currency,baseCurrency:options.baseCurrency,rate:fx?{value:fx.value,asOf:fx.asOf,source:fx.source}:null,expired,positions:positions.size,quoted,comparable,requestedQty:snapshot.rows.reduce((s,r)=>s+r.qty,0),qtyCovered,fullComparable:comparable===positions.size,normalizedTotal:comparable===positions.size?money(total,priceScale*rateScale):null,lines};
 });
 return {schema:'werkar-rfq-comparison-preview-v1',projectId:snapshot.projectId,rfqId:snapshot.id,snapshotSha256:sha256,baseCurrency:options.baseCurrency,comparisonDate:options.comparisonDate,basis:options.basis.map(r=>({pos:positions.get(key(r.pos)).pos,...basisMap.get(key(r.pos))})),suppliers};
}

export function compareRfq(frozen,replies,options){return compareRfqInternal(frozen,replies,options)}
/* Internal review-only entry: caller must first validate target basis against
 * frozen RFQ and explicitly reconcile freight scope, route and amounts.
 * This relaxes only frozen freight conflict, not quantity, original line
 * freight flag, technical match, other scope or dates. C2 API stays strict. */
export function compareRfqFreightReview(frozen,replies,options){return compareRfqInternal(frozen,replies,options,true)}
