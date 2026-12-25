// Review-only future adapter contract. Never registers an order or enables release.
import {permits} from './access-policy.js';
import {quotationSnapshot} from './quotation-snapshot.js';
import {approvalChecks} from './approval-checks.js';
import {reviewReadiness} from './review-readiness.js';
import {finalApprovalEligibility} from './final-approval-policy.js';
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const text=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=240;
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const unique=(rows,key)=>Array.isArray(rows)&&rows.every(x=>text(x?.[key]))&&new Set(rows.map(x=>x[key])).size===rows.length;
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
export const draftBindingDigest=async value=>digest(JSON.stringify(canonical(value)));
const issue=(issues,k)=>{if(!issues.includes(k))issues.push(k)};
const held=issues=>({state:'held',issues,draft:null,releaseEnabled:false,approvalEnabled:false});
const qtyMatches=(s,n)=>typeof s==='string'&&/^[1-9]\d*(?:\.0{1,6})?$/.test(s)&&Number.isSafeInteger(n)&&n>0&&Number(s)===n;
const modes=['supply','installed'],flags=['glassSupply','factoryGlazing','siteInstallation','freight'];
export async function acceptedQuoteDraft(actor,input){
 if(!permits(actor,'purchase_order_preview','POST')||!text(actor.id))return held(['FORBIDDEN']);
 const {quote:q,lines,costs,today,project,supplier,existingOrders,orderNumber,approval,reviews,events,users,rfq,binding,source,market}=input||{};
 const issues=[];
 if(!q||q.status!=='accepted'||!text(q.id)||!text(q.project_id)||!text(q.supplier_id))return held(['ACCEPTED_QUOTATION_REQUIRED']);
 if(!day(today)||!day(q.quote_date)||!day(q.valid_until)||q.quote_date>today||q.valid_until<today||q.valid_until<q.quote_date)issue(issues,'VALIDITY_REQUIRED');
 if(project?.id!==q.project_id||project.status!=='active'||project.country_code!==market)issue(issues,'ACTIVE_PROJECT_REQUIRED');
 if(supplier?.id!==q.supplier_id||supplier.status!=='approved'||supplier.archived!==false)issue(issues,'ACTIVE_SUPPLIER_REQUIRED');
 if(!text(orderNumber)||orderNumber.length>80||!Array.isArray(existingOrders)||existingOrders.some(o=>o.quotation_id===q.id||String(o.order_number).toUpperCase()===orderNumber.toUpperCase()))issue(issues,'ORDER_NUMBER_OR_DUPLICATE');
 if(!unique(lines,'id')||!lines.length||lines.length>100||!unique(costs,'id')||costs.length>100||[...lines,...costs].some(x=>x.quotation_id!==q.id))return held([...issues,'QUOTE_ROWS_INVALID']);
 // Approval/review rows bind the reviewed snapshot before the immutable accepted transition.
 const reviewed={...q,status:'reviewed'};
 const hash=await quotationSnapshot(reviewed,lines,costs),acceptedHash=await quotationSnapshot(q,lines,costs);
 const checks=approvalChecks(reviewed,lines,costs,today);
 if(!checks.recordChecksPassed)issues.push(...checks.issues);
 if(new Set(costs.map(x=>x.cost_type)).size!==costs.length)issue(issues,'COST_ALLOCATION_AMBIGUOUS');
 const reviewRows=unique(reviews,'id')&&reviews.every(r=>r.quotation_id===q.id)?reviews:[];
 const readiness=reviewReadiness(hash,reviewRows);
 const latest=t=>reviewRows.filter(r=>r.quotation_snapshot_hash===hash&&r.review_type===t).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0];
 const technical=latest('technical'),financial=latest('financial');
 const active=(id,role)=>Array.isArray(users)&&users.filter(u=>u.id===id).length===1&&users.some(u=>u.id===id&&u.status==='active'&&u.roles?.includes(role));
 const approver=users?.find?.(u=>u.id===approval?.approver_id);
 const prior=Array.isArray(events)?events.filter(e=>e.quotation_id===q.id&&e.new_status==='reviewed').map(e=>e.actor_id):[];
 const eligibility=finalApprovalEligibility(approver,checks,readiness,[technical?.reviewer_id,financial?.reviewer_id],[...prior,...reviewRows.map(e=>e.reviewer_id)]);
 const acceptance=Array.isArray(events)?events.filter(e=>e.quotation_id===q.id&&e.new_status==='accepted'):[];
 if(!approval||approval.quotation_id!==q.id||approval.snapshot_hash!==hash||!text(approval.id)||!text(approval.reason)||!eligibility.eligible||
    !technical||!financial||approval.technical_review_id!==technical.id||approval.financial_review_id!==financial.id||
    !active(technical.reviewer_id,'project_manager')||!active(financial.reviewer_id,'finance')||
    !active(approval.approver_id,'administrator')||acceptance.length!==1||acceptance[0].previous_status!=='reviewed'||acceptance[0].actor_id!==approval.approver_id||
    !prior.length)issue(issues,'EXACT_INDEPENDENT_APPROVAL_REQUIRED');
 let frozen;
 try{if(typeof rfq?.payload_json!=='string'||rfq.payload_json.length>250000||!sha(rfq.sha256)||await digest(rfq.payload_json)!==rfq.sha256)throw Error();frozen=JSON.parse(rfq.payload_json);
 if(frozen.schema!=='werkar-rfq-v1'||frozen.projectId!==q.project_id||frozen.id!==rfq.id||frozen.surveyRevision!==project?.surveyRevision||!Number.isSafeInteger(frozen.surveyRevision)||frozen.surveyRevision<1||!unique(frozen.rows,'pos')||!frozen.rows.length||frozen.rows.length>100)throw Error();
 }catch{return held([...issues,'CURRENT_FROZEN_RFQ_REQUIRED'])}
 // Future authoritative adapter must retrieve independently approved mapping and current private-source/compliance facts.
 if(!source||source.quotation_id!==q.id||source.current!==true||source.verified!==true||!sha(source.sha256)||!text(source.revision)||!text(source.ref))issue(issues,'CURRENT_SOURCE_REQUIRED');
 const mappings=binding?.mappings;
 if(!binding||binding.acceptedHash!==acceptedHash||binding.rfqSha256!==rfq.sha256||binding.sourceSha256!==source?.sha256||binding.sourceRevision!==source?.revision||binding.sourceRef!==source?.ref||
    binding.approvalId!==approval?.id||binding.verified!==true||!text(binding.reviewerId)||!active(binding.reviewerId,'project_manager')||
    !unique(mappings,'lineId')||!unique(mappings,'pos')||mappings.length!==lines.length||mappings.length!==frozen.rows.length||
    !sha(binding.digest)||await draftBindingDigest({acceptedHash,rfqSha256:rfq.sha256,sourceSha256:source?.sha256,sourceRevision:source?.revision,sourceRef:source?.ref,approvalId:approval?.id,mappings})!==binding.digest)
  return held([...issues,'VERIFIED_MAPPING_REQUIRED']);
 if(!Array.isArray(input.currentLineEvidence)||input.currentLineEvidence.length!==lines.length||!unique(input.currentLineEvidence,'lineId'))return held([...issues,'CURRENT_LINE_EVIDENCE_COVERAGE_REQUIRED']);
 const rows=[];
 for(const m of mappings){
  const l=lines.find(x=>x.id===m.lineId),r=frozen.rows.find(x=>x.pos===m.pos);
  if(!l||!r||!text(l.unit)||!text(l.product_id)||!sha(l.variant_id)||m.productId!==l.product_id||m.variantId!==l.variant_id||
    !qtyMatches(l.quantity_decimal,r.qty)||l.unit!==m.unit||m.technicalConfirmed!==true||!text(m.sourceLocator)||!modes.includes(m.mode)||
    !(r.scope==='both'||r.scope===m.mode)||m.siteInstallation!==(m.mode==='installed'?'include':'exclude')||
    flags.some(k=>!['include','exclude'].includes(m[k])||(['include','exclude'].includes(r[k])&&r[k]!==m[k]))) {issue(issues,'POSITION_SCOPE_OR_VARIANT_REQUIRED');continue}
  const live=input.currentLineEvidence?.filter?.(v=>v.lineId===l.id);
  if(live?.length!==1||live[0].productId!==l.product_id||live[0].variantId!==l.variant_id||live[0].supplierId!==q.supplier_id||live[0].projectId!==q.project_id||live[0].market!==market||
    live[0].supplierLinkCurrent!==true||live[0].variantCurrent!==true||live[0].complianceComplete!==true||
    !Array.isArray(live[0].documents)||!live[0].documents.length||!unique(live[0].documents,'id')||
    live[0].documents.some(d=>d.verified!==true||!sha(d.sha256)||!day(d.validUntil)||d.validUntil<today||!text(d.ref)))issue(issues,'CURRENT_COMPLIANCE_AND_VARIANT_REQUIRED');
  if(!sha(m.requirementsDigest)||await draftBindingDigest(live?.[0]||null)!==m.requirementsDigest)issue(issues,'REVIEWED_LINE_EVIDENCE_CHANGED');
  rows.push({position:r.pos,productId:l.product_id,variantId:l.variant_id,quantity:l.quantity_decimal,unit:l.unit,price:l.unit_price_decimal,currency:q.currency,mode:m.mode,scope:Object.fromEntries(flags.map(k=>[k,m[k]])),sourceLocator:m.sourceLocator});
 }
 if(issues.length)return held([...new Set(issues)]);
 return {state:'review-only',issues:[],releaseEnabled:false,approvalEnabled:false,draft:{schema:'werkar-unsaved-procurement-draft-v1',orderNumber,projectId:q.project_id,supplierId:q.supplier_id,quotationId:q.id,quotationReference:q.reference,acceptedHash,approvalId:approval.id,rfqId:rfq.id,rfqSha256:rfq.sha256,source:{ref:source.ref,sha256:source.sha256,revision:source.revision},validUntil:q.valid_until,currency:q.currency,incoterm:q.incoterm,namedPlace:q.named_place,rows,costs:costs.filter(c=>c.cost_type!=='tax').map(c=>({...c})),taxes:costs.filter(c=>c.cost_type==='tax').map(c=>({...c})),totals:checks.totals}};
}
