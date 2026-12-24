/* Human source-backed interpretation only. No inferred value, no change to the
 * automatic commercial record, no technical or economic approval, no persistence. */
import {validateEvidence} from './quote-pdf-evidence.js';
import {commercialScopeFields} from './quote-pdf-commercial-scope.js';
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const safe=(s,max)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f\ufffd]/.test(s);
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const assert=(x,code)=>{if(!x)throw Error(code)};
const MAX_LINE=500, MAX_PAGE_LINES=80;
function selected(source,page){
 validateEvidence(source.evidence);
 assert(Number.isInteger(page)&&page>=1&&page<=source.evidence.pages.length&&source.selection.commercialPages?.includes(page),'PDF_MANUAL_CURRENT_PAGE_REQUIRED');
 return source.evidence.pages[page-1]
}
const usable=l=>l.anomalous!==true&&safe(l.text.trim(),MAX_LINE)&&l.text.length<=MAX_LINE;
export function commercialEvidencePage(source,{page,offset}){
 const p=selected(source,page);
 assert(Number.isInteger(offset)&&offset>=0&&offset<=10000,'PDF_MANUAL_OFFSET');
 const lines=p.lines.slice(offset,offset+MAX_PAGE_LINES).map(l=>usable(l)?{line:l.line,text:l.text,selectable:true}:{line:l.line,text:null,selectable:false});
 return {schema:'werkar-commercial-evidence-page-v1',sha256:source.evidence.sha256,page,offset,lines,nextOffset:offset+MAX_PAGE_LINES<p.lines.length?offset+MAX_PAGE_LINES:null,priceComparable:false}
}
export function manualCommercialCandidate({source,side,field,page,lineIds,interpretation,note,confirmed,reviewerId,automatic,bindingSha256}){
 assert(['rfq','offer'].includes(side)&&commercialScopeFields.includes(field)&&safe(reviewerId,80)&&hash(bindingSha256),'PDF_MANUAL_FIELD');
 assert(automatic?.status==='unknown'||automatic?.status==='conflict','PDF_MANUAL_STATED_FIELD');
 assert(confirmed===true&&safe(interpretation,240)&&safe(note,240),'PDF_MANUAL_EXPLICIT_CONFIRMATION');
 const p=selected(source,page);
 assert(Array.isArray(lineIds)&&lineIds.length>=1&&lineIds.length<=4&&lineIds.every(n=>Number.isInteger(n)&&n>0)&&new Set(lineIds).size===lineIds.length,'PDF_MANUAL_LINE_SELECTION');
 const sources=[...lineIds].sort((a,b)=>a-b).map(n=>{const l=p.lines.find(x=>x.line===n);assert(l&&usable(l),'PDF_MANUAL_UNUSABLE_LINE');return {sha256:source.evidence.sha256,page,line:n,text:l.text}});
 // Interpretation is explicitly reviewer-entered free text, not normalized,
 // not a verified vendor statement and not fed back into automatic comparison.
 return {schema:'werkar-manual-commercial-candidate-v1',side,field,bindingSha256,reviewerId,interpretation,note,sources,automaticStatus:automatic.status,status:'reviewer-interpretation-only',priceComparable:false}
}
export function validateCommercialManualRequest(req){
 assert(keys(req,['side','page','expectedBindingSha256','offset','field','lineIds','interpretation','note','confirmed'])&&['rfq','offer'].includes(req.side)&&Number.isInteger(req.page)&&hash(req.expectedBindingSha256),'PDF_MANUAL_REQUEST');
 if(Object.hasOwn(req,'offset')){assert(keys(req,['side','page','expectedBindingSha256','offset']),'PDF_MANUAL_REQUEST');return 'evidence'}
 assert(keys(req,['side','page','expectedBindingSha256','field','lineIds','interpretation','note','confirmed']),'PDF_MANUAL_REQUEST');return 'candidate'
}
