/* P4 landed cost preview. Trusted reviewed input only, no API or persistence. */
import {compareRfq,compareRfqFreightReview} from './field-rfq-comparison.js';
import {convertCost} from './fx-calculator.js';
export const landedCategories=Object.freeze(['glassSupply','factoryGlazing','siteInstallation','packaging','domesticFreight','internationalFreight','insurance','glassBreakage','customs','unloading','specialEquipment','tax']);
const flags=['glassSupply','factoryGlazing','siteInstallation','tax'];
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const text=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=240&&!/[\x00-\x1f\x7f]/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const currency=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x);
const decimal=x=>typeof x==='string'&&/^(0|[1-9]\d{0,11})(\.\d{1,6})?$/.test(x);
const terms=new Set(['EXW','FCA','CPT','CIP','DAP','DPU','DDP','FAS','FOB','CFR','CIF']);
const evidence=(e,q,f)=>e?.confirmed===true&&text(e.ref)&&sha(e.sha256)&&e.quoteHash===q.quoteHash&&e.snapshotSha256===f.sha256;
function fraction(v){return [BigInt(v.numerator),BigInt(v.denominator)]}
function add([a,b],[c,d]){const n=a*d+c*b,den=b*d;let x=n,y=den;while(y){[x,y]=[y,x%y]}return [n/x,den/x]}
function cents([n,d]){const v=(n*100n+d/2n)/d;return String(v/100n)+'.'+String(v%100n).padStart(2,'0')}
const none=()=>[0n,1n];
function safeRate(r,c,target,day){return r?.approved===true&&text(r.id)&&text(r.source)&&sha(r.sourceSha256)&&r.source_currency===c&&r.target_currency===target&&r.rate_date===day}
function basisValid(target,basis){
 if(!target||!text(target.namedPlace)||!text(target.leadStart)||!text(target.leadEnd)||!['working-days','calendar-days','weeks'].includes(target.leadUnit)||target.leadEnd!=='named-destination-delivery'&&target.leadEnd!=='site-installation-complete'||!target.required||Object.keys(target.required).length!==landedCategories.length||!landedCategories.every(k=>typeof target.required[k]==='boolean')||!target.required.tax)throw Error('landedTarget');
 if((target.required.insurance||target.required.glassBreakage)&&(!text(target.insurance?.exclusions)||!decimal(target.insurance?.deductible)||!currency(target.insurance?.currency)))throw Error('landedInsuranceTarget');
 // Scope of the original C2 goods quote must not be contradicted by the target.
 for(const b of basis){for(const k of flags)if(b[k]==='include'&&(!target.required[k]||k==='tax'))throw Error('landedBasis');if(b.freight==='include'&&(!target.required.domesticFreight||!target.required.internationalFreight))throw Error('landedBasis')}
}
export function compareLandedCost(frozen,quotes,options){
 if(!Array.isArray(quotes)||!quotes.length||quotes.length>12||!Array.isArray(options?.rates)||options.rates.length>100||!Array.isArray(options?.basis)||!currency(options.baseCurrency)||!date(options.comparisonDate))throw Error('landedOptions');
 if(!['CAD','USD','EUR','GBP','TRY','CNY','CHF','AUD','NZD','HKD','SGD','AED','SAR','INR','MXN','BRL','ZAR','PLN','SEK','NOK','DKK','CZK','HUF','RON'].includes(options.baseCurrency))throw Error('landedTwoDecimalCurrency');
 basisValid(options.target,options.basis);
 // Validate the requested comparison basis on the real frozen snapshot first.
 compareRfq(frozen,[],{basis:options.basis,baseCurrency:options.baseCurrency,comparisonDate:options.comparisonDate,rates:[]});
 const ids=new Set();
 const rates=new Map(),badRates=new Set();
 for(const r of options.rates){const c=r?.source_currency;if(!currency(c)||c===options.baseCurrency)throw Error('landedRate');if(rates.has(c)||!safeRate(r,c,options.baseCurrency,options.comparisonDate)){badRates.add(c)}rates.set(c,r)}
 const result=quotes.map(q=>{
  if(!q||typeof q!=='object')throw Error('landedQuote');if(ids.has(q?.quotationId))throw Error('duplicateQuote');ids.add(q?.quotationId);
  const blockers=[],block=k=>{if(!blockers.includes(k))blockers.push(k)};
  if(!Array.isArray(q.lines)||q.lines.some(l=>!evidence(l.evidence,q,frozen)))block('technical-source-evidence');
  if(q.commercialConfirmed!==true||!sha(q.quoteHash)||!evidence(q.commercialEvidence,q,frozen))block('commercial-evidence');
  if(!terms.has(q.incoterm)||!text(q.namedPlace)||q.delivery?.destination!==options.target.namedPlace||q.delivery?.from!==q.namedPlace||!evidence(q.delivery?.evidence,q,frozen))block('delivery-basis');
  const lead=q.lead;
  if(lead?.start!==options.target.leadStart||lead?.end!==options.target.leadEnd||lead?.unit!==options.target.leadUnit||!Number.isSafeInteger(lead?.min)||!Number.isSafeInteger(lead?.max)||lead.min<1||lead.max<lead.min||lead.max>999||!evidence(lead?.evidence,q,frozen))block('lead-basis');
  const categories=new Map(),costIds=new Set((Array.isArray(q.lines)?q.lines:[]).filter(l=>l?.evidence).map(l=>l.evidence.sha256+':'+l.evidence.ref));
  if(!Array.isArray(q.categories)||q.categories.length!==landedCategories.length)block('category-coverage');
  for(const item of Array.isArray(q.categories)?q.categories:[]){
   if(!landedCategories.includes(item?.category)||categories.has(item.category)){block('category-duplicate-or-unknown');continue}categories.set(item.category,item);
  }
  // Original quotation freight flags, not Incoterm, determine the quoted
  // basis. Both segments must have a confirmed identical state for C2.
  const domestic=categories.get('domesticFreight'),international=categories.get('internationalFreight');
  const freight=domestic?.state===international?.state&&['included','excluded'].includes(domestic?.state)&&evidence(domestic.evidence,q,frozen)&&evidence(international.evidence,q,frozen)?(domestic.state==='included'?'include':'exclude'):null;
  if(!freight)block('freight-split-unconfirmed');
  const quotedBasis=options.basis.map(b=>({...b,freight:freight||b.freight}));
  let c2;try{c2=compareRfqFreightReview(frozen,[q],{basis:quotedBasis,baseCurrency:q.currency,comparisonDate:options.comparisonDate,rates:[]}).suppliers[0]}catch{}
  if(!c2?.fullComparable||q.lines?.length!==frozen.snapshot.rows.length||q.unmappedCount!==0)block('c2-coverage-or-scope');
  // The actual quoted pre-addition, pre-tax subtotal must be explicitly
  // reconciled to the exact original unrounded sum in the quote currency.
  const subtotal=q.originalSubtotal;
  if(!subtotal||subtotal.currency!==q.currency||subtotal.reconciled!==true||!decimal(subtotal.amount)||!evidence(subtotal.evidence,q,frozen))block('quote-subtotal-evidence');
  else try{
   let total=none();
   for(const l of q.lines){const [n,d]=fraction(convertCost({amount_decimal:l.unitPrice,currency:q.currency,transaction_date:options.comparisonDate},null,q.currency));total=add(total,[n*BigInt(l.qty),d])}
   const [a,b]=fraction(convertCost({amount_decimal:subtotal.amount,currency:q.currency,transaction_date:options.comparisonDate},null,q.currency));
   if(total[0]*b!==a*total[1])block('quote-subtotal-mismatch');
   costIds.add(subtotal.evidence.sha256+':'+subtotal.evidence.ref);
  }catch{block('quote-subtotal-mismatch')}
  const tax=none();let preTax=none(),taxTotal=tax;const breakdown=[];
  function amount(value,c,qty=1){
   if(!decimal(value)||!currency(c))throw Error('amount');
   const fx=c===options.baseCurrency?null:rates.get(c);
   if(c!==options.baseCurrency&&(badRates.has(c)||!fx))throw Error('rate');
   const [n,d]=fraction(convertCost({amount_decimal:value,currency:c,transaction_date:options.comparisonDate},fx,options.baseCurrency));return [n*BigInt(qty),d]
  }
  if(c2?.fullComparable){try{for(const l of q.lines)preTax=add(preTax,amount(l.unitPrice,q.currency,l.qty))}catch{block('quote-amount-or-rate')}}
  for(const key of landedCategories){
   const s=categories.get(key),required=options.target.required[key];
   if(!s||!['included','excluded'].includes(s.state)||!evidence(s.evidence,q,frozen)){block('scope-'+key);continue}
   // A quote level statement must agree with every selected line scope. Mixed
   // freight split cannot be deduced from C2's combined freight field.
   const lineKey=flags.includes(key)?key:['domesticFreight','internationalFreight'].includes(key)?'freight':null;
   if(lineKey&&quotedBasis.some(b=>b[lineKey]!== (s.state==='included'?'include':'exclude')))block('line-scope-'+key);
   if(s.state==='included'){
    if(!required||s.cost!=null||key==='tax')block('included-conflict-'+key);
    breakdown.push({category:key,state:s.state,addedAmount:null,evidence:s.evidence});continue
   }
   if(!required){if(s.cost!=null)block('extra-cost-'+key);breakdown.push({category:key,state:s.state,addedAmount:null,evidence:s.evidence});continue}
   const cost=s.cost;
   // Unique allocation and separate source row prevent one amount being added twice.
   if(!cost||!text(cost.id)||!evidence(cost.evidence,q,frozen)||costIds.has(cost.id)||costIds.has(cost.evidence.sha256+':'+cost.evidence.ref)){block('cost-evidence-'+key);continue}
   costIds.add(cost.id);costIds.add(cost.evidence.sha256+':'+cost.evidence.ref);
   try{const v=amount(cost.amount,cost.currency);if(key==='tax')taxTotal=add(taxTotal,v);else preTax=add(preTax,v);breakdown.push({category:key,state:s.state,addedAmount:cents(v),originalAmount:cost.amount,currency:cost.currency,evidence:cost.evidence,rate:cost.currency===options.baseCurrency?null:rates.get(cost.currency)})}catch{block('cost-amount-or-rate-'+key)}
  }
  // Insurance policy scope/deductible and shipment weight are explicit reviewed
  // fields, not derived from Incoterm or net profile weight.
  if(options.target.required.insurance||options.target.required.glassBreakage){
   if(q.insurance?.glassBreakageCovered!==options.target.required.glassBreakage||!text(q.insurance?.exclusions)||!decimal(q.insurance?.deductible)||!currency(q.insurance?.currency)||q.insurance.exclusions!==options.target.insurance.exclusions||q.insurance.deductible!==options.target.insurance.deductible||q.insurance.currency!==options.target.insurance.currency||!evidence(q.insurance?.evidence,q,frozen))block('insurance-terms');
  }
  if((options.target.required.domesticFreight||options.target.required.internationalFreight)&&(!decimal(q.grossShipmentWeight?.kg)||!/[1-9]/.test(q.grossShipmentWeight.kg)||!evidence(q.grossShipmentWeight.evidence,q,frozen)))block('gross-shipment-weight');
  return {quotationId:q.quotationId,supplierId:q.supplierId,quoteHash:q.quoteHash,baseCurrency:options.baseCurrency,incoterm:q.incoterm,namedPlace:q.namedPlace,c2Coverage:c2||null,originalSubtotal:subtotal||null,lead,breakdown,blockers,fullComparable:!blockers.length,landedSubtotal:blockers.length?null:cents(preTax),taxAmount:blockers.length?null:cents(taxTotal),cashTotal:blockers.length?null:cents(add(preTax,taxTotal)),quoteRate:q.currency===options.baseCurrency?null:rates.get(q.currency)||null};
 });
 // Never declare rank, winner, order or eligibility.
 return {schema:'werkar-landed-cost-review-v1',projectId:frozen.snapshot.projectId,rfqId:frozen.snapshot.id,snapshotSha256:frozen.sha256,baseCurrency:options.baseCurrency,comparisonDate:options.comparisonDate,target:options.target,allComparable:result.every(x=>x.fullComparable),suppliers:result};
}
