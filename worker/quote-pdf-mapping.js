/* P4C: Private, pure review and C2 request candidate. No writes or authorization endpoint.
 * Caller must obtain source evidence from an authorized, byte-verified extractor, and
 * C2 stored quote/frozen RFQ from the authorized server (never from a browser claim).
 * This module cannot approve technical equivalence, allocate prices or authorize purchases. */
import {compareCurrentCommercialScope} from './quote-pdf-commercial-scope.js';
import {validateEvidence,exactMillimetres} from './quote-pdf-evidence.js';
import {reviewItemBlockRfq,reviewInchTableOffer,reviewDrawingSystemOffer} from './quote-pdf-layouts.js';
const HASH=/^[a-f0-9]{64}$/;
const id=v=>typeof v==='string'&&v.length>=1&&v.length<=80&&v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v);
const quantity=n=>Number.isSafeInteger(n)&&n>0&&n<=999;
const dic=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
function stable(value){
 if(value===null||typeof value==='string'||typeof value==='boolean'||Number.isSafeInteger(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
 throw Error('invalid-canonical-value')
}
const geometry=r=>r?.widthMm&&r?.heightMm?[r.widthMm.numerator,r.widthMm.denominator,r.heightMm.numerator,r.heightMm.denominator].join('/'):null;
const sum=rows=>rows.reduce((n,r)=>n+r.qty,0);
const stablePositions=rs=>rs.map(r=>r.position).sort();
function extract(projectId,source,kind){
 if(!dic(source,['projectId','layout','selection','evidence'])||source.projectId!==projectId)throw Error('source-project-mismatch');
 validateEvidence(source.evidence);
 const {layout,selection,evidence}=source;
 if(kind==='rfq'&&layout==='item-block'&&dic(selection,['pages','commercialPages']))return reviewItemBlockRfq(evidence,selection.pages);
 if(kind==='offer'&&layout==='inch-table'&&dic(selection,['pages','commercialPages']))return reviewInchTableOffer(evidence,selection.pages);
 if(kind==='offer'&&layout==='drawing-system'&&dic(selection,['drawingPages','summaryPages','commercialPages']))return reviewDrawingSystemOffer(evidence,selection);
 throw Error('unsupported-layout')
}
function rowsMap(review){
 const map=new Map();for(const row of review.rows){
  if(!id(row.position)||!quantity(row.qty)||map.has(row.position))throw Error('invalid-position');
  map.set(row.position,row)
 }return map
}
function groupsFor(a,b){
 const groups=new Map();
 for(const [kind,rows] of [['rfq',a.rows],['offer',b.rows]]){
  for(const row of rows){const key=geometry(row);if(!key)continue;
   const group=groups.get(key)||{geometry:key,rfq:[],offer:[]};group[kind].push(row);groups.set(key,group)}
 }
 return [...groups.values()].map(g=>({type:'exact-dimension-candidate',geometry:g.geometry,rfqPositions:stablePositions(g.rfq),offerPositions:stablePositions(g.offer),requestedQty:sum(g.rfq),offeredQty:sum(g.offer),technicalMatch:'unconfirmed'}))
}
function actorValid(actor,projectId){
 return actor?.projectId===projectId&&id(actor.id)&&actor.status==='active'&&Array.isArray(actor.roles)&&actor.roles.some(r=>['administrator','project_manager','procurement'].includes(r));
}
export async function createPdfMappingPreview({projectId,rfqSource,offerSource}){
 if(!id(projectId))throw Error('invalid-project');
 const rfq=extract(projectId,rfqSource,'rfq'),offer=extract(projectId,offerSource,'offer');
 if(rfq.sha256===offer.sha256)throw Error('same-source-document');
 const a=rowsMap(rfq),b=rowsMap(offer);
 // Bind selected layouts, textual source state and review result, not just the file hash.
 const binding=source=>({projectId:source.projectId,layout:source.layout,selection:source.selection,evidence:{
  schema:source.evidence.schema,sha256:source.evidence.sha256,byteLength:source.evidence.byteLength,extractionOrder:source.evidence.extractionOrder,
  pages:source.evidence.pages.map(p=>({page:p.page,status:p.status,lines:p.lines.map(l=>({line:l.line,text:l.text,anomalous:l.anomalous===true}))}))
 }});
 const sourceState=await sha(stable({rfq:binding(rfqSource),offer:binding(offerSource)}));
 const refHints=[...a.values()].filter(r=>b.has(r.position)).map(r=>({type:'same-position-reference-only',rfqPositions:[r.position],offerPositions:[r.position],requestedQty:r.qty,offeredQty:b.get(r.position).qty,technicalMatch:'unconfirmed'}));
 const result={schema:'werkar-pdf-mapping-preview-v1',projectId,sourceState,rfq,offer,geometryGroups:groupsFor(rfq,offer),referenceHints:refHints,currentCommercial:compareCurrentCommercialScope(rfqSource,offerSource),priceComparable:false};
 return {...result,previewSha256:await sha(stable(result))}
}
function selectedRows(map,positions,used){
 if(!Array.isArray(positions)||!positions.length||positions.length>200||positions.some(p=>!id(p)))throw Error('position-selection');
 return positions.map(p=>{if(used.has(p)||!map.has(p))throw Error('duplicate-or-missing-position');used.add(p);return map.get(p)})
}
function linkKind(left,right){
 const g=geometry(left[0]);
 if(g&&[...left,...right].every(r=>geometry(r)===g))return 'exact-dimension-candidate';
 if(left.length===1&&right.length===1&&left[0].position===right[0].position)return 'same-position-reference-only';
 return 'manual-link-review'
}
export async function reviewPdfMappings({projectId,rfqSource,offerSource,actor,decision}){
 if(!actorValid(actor,projectId))throw Error('reviewer-not-authorized');
 if(!dic(decision,['previewSha256','links'])||!HASH.test(decision.previewSha256)||!Array.isArray(decision.links)||decision.links.length>200)throw Error('invalid-review');
 const preview=await createPdfMappingPreview({projectId,rfqSource,offerSource});
 if(preview.previewSha256!==decision.previewSha256)throw Error('stale-pdf-preview');
 const a=rowsMap(preview.rfq),b=rowsMap(preview.offer),usedA=new Set(),usedB=new Set(),links=[];
 for(const link of decision.links){
  if(!dic(link,['rfqPositions','offerPositions','mode','reviewNote'])||!['supply','installed'].includes(link.mode)||typeof link.reviewNote!=='string'||!link.reviewNote.trim()||link.reviewNote.length>240)throw Error('explicit-link-review-required');
  const left=selectedRows(a,link.rfqPositions,usedA),right=selectedRows(b,link.offerPositions,usedB),kind=linkKind(left,right);
  const requestedQty=sum(left),offeredQty=sum(right),blockers=[];
  if(preview.rfq.quantityCandidate===null||preview.offer.quantityCandidate===null||preview.offer.issues.some(i=>i.code==='position-total-review'))blockers.push('source-quantity-review-required');
  if(requestedQty!==offeredQty)blockers.push('quantity-mismatch');
  if(kind!=='exact-dimension-candidate')blockers.push('geometry-review-required');
  if(left.length!==1||right.length!==1)blockers.push('grouped-price-not-allocated');
  if(right.some(r=>r.lineTotal===null))blockers.push('no-position-price');
  blockers.push('supplier-technical-confirmation-required');
  links.push({kind,rfqPositions:stablePositions(left),offerPositions:stablePositions(right),requestedQty,offeredQty,mode:link.mode,reviewNote:link.reviewNote.trim(),sourceRefs:{rfq:left.flatMap(r=>r.sources),offer:right.flatMap(r=>r.sources)},blockers,technicalMatch:'unconfirmed',priceComparable:false})
 }
 const unusedA=[...a.values()].filter(r=>!usedA.has(r.position)),unusedB=[...b.values()].filter(r=>!usedB.has(r.position));
 const output={schema:'werkar-pdf-link-review-v1',projectId,previewSha256:preview.previewSha256,reviewerId:actor.id,links,unmappedRequested:stablePositions(unusedA),unmappedOffered:stablePositions(unusedB),unmappedRequestedQty:sum(unusedA),unmappedOfferedQty:sum(unusedB),
  commercial:{currency:preview.offer.currency,incoterm:preview.offer.incoterm,scope:preview.offer.scope,amounts:preview.offer.amounts,systemTotals:preview.offer.systemTotals,sourceIssues:preview.offer.issues,currentCommercial:preview.currentCommercial},status:'review-only',priceComparable:false};
 return {...output,reviewSha256:await sha(stable(output))}
}
const scopes=['glassSupply','factoryGlazing','siteInstallation','freight','tax'];
const asMicros=s=>{if(typeof s!=='string'||!/^\d{1,12}(?:\.\d{1,6})?$/.test(s))throw Error('decimal');const [a,b='']=s.split('.');return BigInt(a)*1000000n+BigInt(b.padEnd(6,'0')||'0')};
function frozenGeometry(row){
 try{return geometry({widthMm:exactMillimetres(String(row.width),row.unit),heightMm:exactMillimetres(String(row.height),row.unit)})}catch{return null}
}
// Only prepares a C2 *mapping candidate* from already authorized, stored quotation
// lines. C2 still re-reads quote and snapshot; no technical confirmation or prices
// are taken from UI decisions. Unknown scopes and unfinished links remain held.
export async function prepareC2PdfMapping({projectId,rfqSource,offerSource,actor,decision,expectedReviewSha256,frozen,stored,storedLinks}){
 const review=await reviewPdfMappings({projectId,rfqSource,offerSource,actor,decision});
 if(review.reviewSha256!==expectedReviewSha256)throw Error('stale-link-review');
 const preview=await createPdfMappingPreview({projectId,rfqSource,offerSource});
 const a=rowsMap(preview.rfq),b=rowsMap(preview.offer);
 if(!frozen||!HASH.test(frozen.sha256)||frozen.snapshot?.schema!=='werkar-rfq-v1'||frozen.snapshot.projectId!==projectId||!id(frozen.snapshot.id)||!Array.isArray(frozen.snapshot.rows)||frozen.snapshot.rows.length>100||await sha(JSON.stringify(frozen.snapshot))!==frozen.sha256)throw Error('frozen-rfq-integrity');
 if(stored?.projectId!==projectId||stored.rfqId!==frozen.snapshot.id||stored.snapshotSha256!==frozen.sha256||!id(stored.quotation?.quotationId)||!HASH.test(stored.quotation.quoteHash)||!Array.isArray(stored.quotation.lines)||stored.quotation.lines.length>200)throw Error('stored-quotation-integrity');
 if(!Array.isArray(storedLinks)||storedLinks.length>200)throw Error('stored-link-selection');
 const f=new Map(),q=new Map(),used=new Set(),usedOffer=new Set();
 for(const row of frozen.snapshot.rows){if(!id(row.pos)||!quantity(row.qty)||f.has(row.pos))throw Error('invalid-frozen-position');f.set(row.pos,row)}
 for(const row of stored.quotation.lines){if(!id(row.id)||q.has(row.id))throw Error('invalid-stored-line');q.set(row.id,row)}
 const rows=[],blockers=[];
 const globalBlocked=preview.offer.issues.some(i=>['subtotal-mismatch','grand-total-review','total-conflict','aggregate-total-mismatch','position-total-review','currency-conflict','incoterm-conflict'].includes(i.code))||preview.offer.currency===null||preview.offer.currency!==stored.quotation.currency||preview.offer.incoterm===null||preview.offer.incoterm!==stored.quotation.incoterm;
 if(globalBlocked)blockers.push('commercial-source-review-required');
 for(const binding of storedLinks){
  if(!dic(binding,['offerPosition','lineId'])||!id(binding.offerPosition)||!id(binding.lineId)||used.has(binding.lineId)||usedOffer.has(binding.offerPosition)||!b.has(binding.offerPosition)||!q.has(binding.lineId))throw Error('invalid-stored-link');
  used.add(binding.lineId);usedOffer.add(binding.offerPosition);
  const link=review.links.find(x=>x.offerPositions.includes(binding.offerPosition)),offer=b.get(binding.offerPosition),line=q.get(binding.lineId),requested=link?.rfqPositions.length===1?a.get(link.rfqPositions[0]):null,actual=requested&&f.get(requested.position);
  let code=null;
  if(globalBlocked)code='commercial-source-review-required';
  else if(!link||link.rfqPositions.length!==1||link.offerPositions.length!==1||link.blockers.some(c=>c!=='supplier-technical-confirmation-required'))code='unresolved-or-grouped-link';
  else if(!actual||actual.qty!==requested.qty||frozenGeometry(actual)!==geometry(requested))code='frozen-position-mismatch';
  else if(!['pcs','each','adet'].includes(String(line.unit).trim().toLowerCase())||!/^[1-9]\d{0,2}(?:\.0{1,6})?$/.test(line.quantity_decimal)||Number(line.quantity_decimal)!==offer.qty)code='stored-quantity-mismatch';
  else try{if(asMicros(line.unit_price_decimal)*BigInt(offer.qty)!==asMicros(offer.lineTotal))code='stored-amount-mismatch'}catch{code='stored-amount-unresolved'}
  if(code){blockers.push(code);continue}
  rows.push({pos:requested.position,lineId:line.id,mode:link.mode,...Object.fromEntries(scopes.map(s=>[s,'unknown'])),technicalMatch:'unconfirmed'});
 }
 if(rows.length!==f.size||rows.length!==q.size)blockers.push('incomplete-c2-mapping');
 if(preview.currentCommercial.blockers.length)blockers.push('current-commercial-scope-review-required');
 blockers.push('supplier-technical-and-scope-confirmation-required');
 return {schema:'werkar-c2-pdf-mapping-candidate-v1',projectId,rfqId:frozen.snapshot.id,snapshotSha256:frozen.sha256,reviewSha256:review.reviewSha256,mapping:{quotationId:stored.quotation.quotationId,quoteHash:stored.quotation.quoteHash,lines:rows},blockers:[...new Set(blockers)],priceComparable:false}
}
