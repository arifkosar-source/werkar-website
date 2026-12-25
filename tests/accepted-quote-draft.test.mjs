import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptedQuoteDraft,draftBindingDigest} from '../worker/accepted-quote-draft.js';
import {quotationSnapshot} from '../worker/quotation-snapshot.js';
import {permits} from '../worker/access-policy.js';
const actor={id:'operator',status:'active',roles:['procurement']};
const hash='a'.repeat(64),today='2027-01-02';
async function fixture(){
 const quote={id:'Q',status:'accepted',project_id:'P',supplier_id:'S',reference:'DEMO',quote_date:'2027-01-01',valid_until:'2027-01-31',currency:'CAD',incoterm:'DAP',named_place:'DEMO'};
 const lines=[{id:'L',quotation_id:'Q',product_id:'D',variant_id:hash,unit:'pcs',quantity_decimal:'2.00',unit_price_decimal:'100.123456'}];
 const costs=['packing','insurance','freight','customs','tax','local_delivery'].map((cost_type,i)=>({id:'C'+i,quotation_id:'Q',cost_type,currency:'CAD',amount_decimal:'0',included_in_price:0}));
 const reviewedHash=await quotationSnapshot({...quote,status:'reviewed'},lines,costs),acceptedHash=await quotationSnapshot(quote,lines,costs);
 const reviews=['technical','financial'].map((review_type,i)=>({id:'R'+i,quotation_id:'Q',review_type,outcome:'passed',reviewer_id:'U'+i,created_at:'2027-01-01T13:00:00Z',quotation_snapshot_hash:reviewedHash}));
 const users=[{id:'ADM',status:'active',roles:['administrator']},{id:'U0',status:'active',roles:['project_manager']},{id:'U1',status:'active',roles:['finance']}];
 const approval={id:'A',quotation_id:'Q',snapshot_hash:reviewedHash,reason:'demo review',technical_review_id:'R0',financial_review_id:'R1',approver_id:'ADM'};
 const events=[{quotation_id:'Q',new_status:'reviewed',actor_id:'U0'},{quotation_id:'Q',previous_status:'reviewed',new_status:'accepted',actor_id:'ADM'}];
 const row={pos:'D1',qty:2,scope:'supply',glassSupply:'include',factoryGlazing:'exclude',siteInstallation:'exclude',freight:'include'};
 const payload_json=JSON.stringify({schema:'werkar-rfq-v1',projectId:'P',id:'RFQ',surveyRevision:3,rows:[row]});
 const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload_json))),x=>x.toString(16).padStart(2,'0')).join('');
 const source={quotation_id:'Q',current:true,verified:true,sha256:hash,revision:'1',ref:'synthetic'};
 const currentLineEvidence=[{lineId:'L',productId:'D',variantId:hash,supplierId:'S',projectId:'P',market:'CA',supplierLinkCurrent:true,variantCurrent:true,complianceComplete:true,documents:[{id:'CD',ref:'demo',verified:true,sha256:hash,validUntil:'2027-12-31'}]}];
 const mappings=[{pos:'D1',lineId:'L',productId:'D',variantId:hash,unit:'pcs',technicalConfirmed:true,sourceLocator:'demo row 1',mode:'supply',glassSupply:'include',factoryGlazing:'exclude',siteInstallation:'exclude',freight:'include',requirementsDigest:await draftBindingDigest(currentLineEvidence[0])}];
 const bound={acceptedHash,rfqSha256:sha256,sourceSha256:source.sha256,sourceRevision:source.revision,sourceRef:source.ref,approvalId:approval.id,mappings};
 const binding={...bound,digest:await draftBindingDigest(bound),reviewerId:'U0',verified:true};
 return {quote,lines,costs,reviews,users,approval,events,source,binding,currentLineEvidence,rfq:{id:'RFQ',payload_json,sha256},project:{id:'P',status:'active',country_code:'CA',surveyRevision:3},supplier:{id:'S',status:'approved',archived:false},today,market:'CA',existingOrders:[],orderNumber:'DEMO-1'};
}
test('complete synthetic immutable accepted snapshot yields only unsaved review checklist',async()=>{
 const input=await fixture(), before=JSON.stringify(input);
 const r=await acceptedQuoteDraft(actor,input);
 assert.equal(r.state,'review-only',JSON.stringify(r.issues));assert.equal(r.releaseEnabled,false);assert.equal(r.approvalEnabled,false);
 assert.equal(r.draft.rows[0].quantity,'2.00');assert.equal(r.draft.rows[0].price,'100.123456');
 assert.equal(r.draft.costs.length,5);assert.equal(r.draft.taxes.length,1);assert.equal(r.draft.totals.amounts.CAD,'200.246912');
 assert.equal(JSON.stringify(input),before);assert.equal(permits(actor,'purchase_orders','POST'),false);
});
test('unauthorized, unaccepted, expired, lifecycle, duplicate and supplier held',async()=>{
 for(const mutate of [x=>x.quote.status='reviewed',x=>x.today='2027-02-01',x=>x.project.status='archived',x=>x.project.status='completed',x=>x.supplier.archived=true,x=>x.supplier.status='pending',x=>x.existingOrders.push({quotation_id:'Q',order_number:'OTHER'}),x=>x.existingOrders.push({quotation_id:'OTHER',order_number:'demo-1'})]){
 const x=await fixture();mutate(x);const r=await acceptedQuoteDraft(actor,x);assert.equal(r.state,'held');assert.equal(r.draft,null);assert.equal(r.releaseEnabled,false)}
 assert.equal((await acceptedQuoteDraft({id:'finance',status:'active',roles:['finance']},await fixture())).state,'held');
});
test('revision and source drift, missing approval, ambiguous or nonindependent reviews, invalid mapping and compliance held',async()=>{
 for(const mutate of [x=>x.lines[0].unit_price_decimal='200',x=>x.approval=null,x=>x.approval.snapshot_hash='b'.repeat(64),x=>x.reviews.push({...x.reviews[0],id:'extra'}),x=>x.reviews[1].reviewer_id='U0',x=>x.events.pop(),x=>x.project.surveyRevision++,x=>x.rfq.payload_json+=' ',x=>x.source.current=false,x=>x.source.revision='2',x=>x.source.ref='different',x=>x.binding.mappings[0].pos='D2',x=>x.currentLineEvidence[0].documents[0].validUntil='2027-01-01',x=>x.currentLineEvidence[0].variantCurrent=false,x=>x.currentLineEvidence[0].documents[0].sha256='b'.repeat(64),x=>x.currentLineEvidence[0].documents=[],x=>x.costs.pop()]){
 const x=await fixture();mutate(x);const r=await acceptedQuoteDraft(actor,x);assert.equal(r.state,'held',JSON.stringify(r));assert.equal(r.draft,null)}
});
