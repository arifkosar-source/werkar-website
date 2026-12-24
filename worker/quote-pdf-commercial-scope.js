/* P4I: explicit current-commercial-page evidence, independent of product pages
 * and historical drawings. Narrow labelled grammar only; no language guessing,
 * inference from Incoterm, amount conversions or actual cost ranking. */
import {validateEvidence} from './quote-pdf-evidence.js';
const CURRENCIES='USD|CAD|EUR|GBP|TRY|CNY|CHF|AUD|NZD|JPY|HKD|SGD|AED|SAR|INR|KRW|MXN|BRL|ZAR|PLN|SEK|NOK|DKK|CZK|HUF|RON';
const INCOTERMS='EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF';
const flags=['glassSupply','factoryGlazing','siteInstallation','freight','tax','customs','packaging','insurance','glassBreakage','unloading','specialEquipment'];
const scopeLabels={'GLASS SUPPLY':'glassSupply','FACTORY GLAZING':'factoryGlazing','SITE INSTALLATION':'siteInstallation','FREIGHT':'freight','TAX':'tax','CUSTOMS':'customs','PACKAGING':'packaging','INSURANCE':'insurance','GLASS BREAKAGE COVER':'glassBreakage','UNLOADING':'unloading','SPECIAL EQUIPMENT':'specialEquipment'};
const fields=['currency','incoterm','destination','ddpOption',...flags,'insuranceExclusions','insuranceDeductible','grossShipmentWeight','netProfileWeight','leadStart','leadEnd','leadDuration','quoteDate','validUntil','validityDuration'];
export const commercialScopeFields=Object.freeze([...fields]);
const plain=s=>typeof s==='string'&&s.length>0&&s.length<=240&&!/[\x00-\x1f\x7f\ufffd]/.test(s);
const exactText=s=>s.trim().replace(/\s+/g,' ');
const text=s=>plain(exactText(s))?exactText(s):null;
const enumCase=s=>s.toUpperCase();
const amountString=s=>{const [whole,frac='']=s.split('.');return whole.replace(/^0+(?=\d)/,'')+(frac.replace(/0+$/,'')?'.'+frac.replace(/0+$/,''):'')};
const kg=s=>/^\d{1,9}(?:\.\d{1,3})?$/.test(s)&&Number(s)>0?amountString(s)+' kg':null;
const date=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s)))return null;return new Date(s).toISOString().slice(0,10)===s?s:null};
const patterns=[
 ['currency',new RegExp('^(?:Currency|Quotation currency)\\s*:?\\s+('+CURRENCIES+')$','i'),enumCase],
 ['incoterm',new RegExp('^(?:Base delivery term|Delivery term|Trade term|Incoterm)\\s*:?\\s+('+INCOTERMS+')$','i'),enumCase],
 ['destination',/^(?:Delivery destination|Named place)\s*:\s*(.+)$/i,text],
 ['ddpOption',/^DDP option\s*:\s*(separately priced|not offered|requested separately)$/i,s=>s.toLowerCase().replaceAll(' ','-')],
 ['insuranceExclusions',/^Insurance exclusions\s*:\s*(.+)$/i,text],
 ['insuranceDeductible',new RegExp('^Insurance deductible\\s*:\\s*(\\d{1,9}(?:\\.\\d{1,2})?)\\s+('+CURRENCIES+')$','i'),(a,c)=>amountString(a)+' '+c.toUpperCase()],
 ['grossShipmentWeight',/^Gross shipment weight\s*:\s*(\d{1,9}(?:\.\d{1,3})?)\s+kg$/i,kg],
 ['netProfileWeight',/^Net profile weight\s*:\s*(\d{1,9}(?:\.\d{1,3})?)\s+kg$/i,kg],
 ['leadStart',/^Lead time start\s*:\s*(deposit and signed drawings|deposit|signed drawings|order confirmation)$/i,s=>s.toLowerCase().replaceAll(' ','-')],
 ['leadEnd',/^Lead time end\s*:\s*(material procurement|factory ready|dispatch|warehouse delivery|named destination delivery|site installation complete)$/i,s=>s.toLowerCase().replaceAll(' ','-')],
 ['leadDuration',/^Lead time duration\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s+(working days|calendar days|weeks)$/i,(a,b,u)=>Number(a)>0&&(!b||Number(b)>=Number(a))?Number(a)+(b?'-'+Number(b):'')+' '+u.toLowerCase():null],
 ['quoteDate',/^Quote date\s*:\s*(\d{4}-\d{2}-\d{2})$/i,date],
 ['validUntil',/^Valid until\s*:\s*(\d{4}-\d{2}-\d{2})$/i,date],
 ['validityDuration',/^Validity\s*:\s*(\d{1,3})\s+(calendar days|working days)$/i,(n,u)=>Number(n)>0?Number(n)+' '+u.toLowerCase():null]
];
function recognized(line){
 const scope=/^(GLASS SUPPLY|FACTORY GLAZING|SITE INSTALLATION|FREIGHT|TAX|CUSTOMS|PACKAGING|INSURANCE|GLASS BREAKAGE COVER|UNLOADING|SPECIAL EQUIPMENT)\s*:\s*(INCLUDED|EXCLUDED|SEPARATELY PRICED|REQUIRED)$/i.exec(line);
 if(scope)return [scopeLabels[scope[1].toUpperCase()],scope[2].toLowerCase().replaceAll(' ','-')];
 for(const [key,re,normalize] of patterns){const m=re.exec(line);if(m)return [key,normalize(...m.slice(1))]}
 return null
}
export function readCurrentCommercialScope(evidence,pages){
 validateEvidence(evidence);
 if(pages===undefined)pages=[];
 if(!Array.isArray(pages)||pages.length>80||new Set(pages).size!==pages.length||pages.some(p=>!Number.isInteger(p)||p<1||p>evidence.pages.length))throw Error('commercial-page-selection');
 const result=Object.fromEntries(fields.map(k=>[k,{status:'unknown',value:null,sources:[]}]));
 const issues=[];
 for(const p of evidence.pages.filter(p=>pages.includes(p.page))){
  if(p.status!=='native-text'){issues.push({code:'commercial-no-native-text',page:p.page});continue}
  for(const line of p.lines){
   const ref={sha256:evidence.sha256,page:p.page,line:line.line};
   if(line.anomalous||line.text.includes('\ufffd')){issues.push({code:'commercial-text-anomaly',source:ref});continue}
   const v=recognized(line.text.trim());if(!v)continue;
   const [k,value]=v;const entry=result[k];entry.sources.push(ref);
   if(value===null||entry.status==='conflict'||entry.value!==null&&entry.value!==value){entry.status='conflict';entry.value=null;continue}
   entry.status='stated';entry.value=value
  }
 }
 if(result.quoteDate.status==='stated'&&result.validUntil.status==='stated'&&result.validUntil.value<result.quoteDate.value){
  result.validUntil.status='conflict';result.validUntil.value=null;issues.push({code:'commercial-date-order'})
 }
 return {schema:'werkar-current-commercial-scope-v1',sha256:evidence.sha256,selectedPages:[...pages],fields:result,issues,priceComparable:false}
}
export function compareCurrentCommercialScope(rfqSource,offerSource){
 const request=readCurrentCommercialScope(rfqSource.evidence,rfqSource.selection.commercialPages);
 const offer=readCurrentCommercialScope(offerSource.evidence,offerSource.selection.commercialPages);
 const comparison={};for(const key of fields){
  const a=request.fields[key],b=offer.fields[key];let status='unknown';
  if(a.status==='conflict'||b.status==='conflict')status='conflict';
  else if(a.status==='stated'&&b.status==='stated'){
   // Weight/validity/duration are informational values, not interchangeable
   // commercial scope. Match means literal field match, never delivered cost.
   status=a.value===b.value?'literal-match':'different';
  }
  comparison[key]={status,request:a,offer:b}
 }
 const essential=['currency','incoterm','destination',...flags,'insuranceExclusions','insuranceDeductible','grossShipmentWeight','leadStart','leadEnd','leadDuration','validUntil'];
 const blockers=essential.filter(k=>comparison[k].status!=='literal-match').map(k=>({field:k,status:comparison[k].status}));
 if(!request.selectedPages.length||!offer.selectedPages.length)blockers.push({field:'commercialPages',status:'unknown'});
 if(request.issues.length||offer.issues.length)blockers.push({field:'sourceText',status:'unknown'});
 // Even perfect literal matches require scope acknowledgement, confirmed technical
 // equivalence and normalized fully evidenced costs. Never infer gross from net.
 return {schema:'werkar-commercial-scope-comparison-v1',request,offer,comparison,blockers,priceComparable:false,status:'manual-review-required'}
}
