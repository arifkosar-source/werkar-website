// P2D6 review-only mapping contract; no D1/network/storage implementation.
// Never pass request JSON directly to these functions. The plan must originate
// from the authenticated P2D3 planner and be freshly confirmed by its challenge.
import {variantScopeDigest,variantCollisionKey} from "./supplier-variant-review-core.js";
const plain=v=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype;
const text=(v,n=80)=>typeof v==="string"&&v.length>0&&v.length<=n&&v===v.trim()&&!/[\u0000-\u001f\u007f-\u009f]/u.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const assert=(ok,code)=>{if(!ok)throw new Error(code)};
const rawHash=async str=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(str))),x=>x.toString(16).padStart(2,"0")).join("");
const jsonHash=v=>rawHash(JSON.stringify(v));
const keyOrder=["supplier_id","product_id","supplier_reference","variant_label"];
const sameIdentity=(a,b)=>plain(a)&&plain(b)&&keyOrder.every(k=>a[k]===b[k]);
export const variantChallengeHash=token=>{assert(text(token,200),"INVALID_CHALLENGE");return jsonHash(["werkar-variant-challenge-v1",token])};
const sessionHash=s=>{assert(text(s,200),"INVALID_SESSION");return jsonHash(["werkar-variant-session-v1",s])};
export async function variantChallengeRow({plan,challengeId,sessionId,issuedAt,expiresAt}){
 assert(plain(plan)&&plan.schema==="werkar-variant-operation-plan-v1"&&plan.eligible===false&&plan.writes_performed===false,"PLAN_REQUIRED");
 const {preconditions:p,operation:o}=plan;
 assert(plain(p)&&plain(o)&&plain(p.actor)&&p.actor.session_id===sessionId&&text(p.actor.actor_id)&&nat(p.actor.actor_epoch)&&p.actor.actor_epoch>0&&Array.isArray(p.actor.roles)&&text(p.binding_id)&&nat(p.expected_revision)&&sha(p.collision_key),"PLAN_AUTHORITY_INVALID");
 assert(nat(issuedAt)&&nat(expiresAt)&&expiresAt>issuedAt&&expiresAt-issuedAt<=300,"PLAN_TTL_INVALID");
 const supersede=o.type==="supersede_closed_binding",review=supersede?o.proposal:o.review;
 assert(supersede||["append_review","create_identity_and_proposal"].includes(o.type),"UNKNOWN_OPERATION");
 assert(plain(review)&&plain(review.snapshot)&&plain(review.identity)&&review.actor_id===p.actor.actor_id&&text(review.reason,500),"INVALID_REVIEW_SNAPSHOT");
 const action=supersede?"supersede":review.state;
 assert(["proposed","verified","rejected","revoked","supersede"].includes(action)&&(p.actor.roles.includes("administrator")||(action==="proposed"&&p.actor.roles.includes("procurement"))),"INVALID_OPERATION_AUTHORITY");
 assert((p.expected_revision===0&&action==="proposed"&&o.type==="create_identity_and_proposal"&&p.expected_state===null&&p.expected_slot===null&&p.expected_previous_snapshot_sha256===null&&sameIdentity(o.create_identity,review.identity))||
 (p.expected_revision>0&&o.type!=="create_identity_and_proposal"&&["proposed","verified","rejected","revoked"].includes(p.expected_state)&&p.expected_slot===p.binding_id&&sha(p.expected_previous_snapshot_sha256)),"INVALID_PRIOR_STATE");
 assert(review.revision===(supersede?1:p.expected_revision+1)&&(!supersede?o.binding_id===p.binding_id&&p.expected_successor_absent===null:o.old_binding_id===p.binding_id&&text(o.new_binding_id)&&o.new_binding_id===p.expected_successor_absent&&o.new_binding_id!==p.binding_id&&review.state==="proposed"&&sameIdentity(o.new_identity,review.identity)&&o.event?.old_binding_id===p.binding_id&&o.event?.new_binding_id===o.new_binding_id&&o.event?.old_revision===p.expected_revision&&o.event?.actor_id===p.actor.actor_id&&o.event?.reason===review.reason),"INCONSISTENT_OPERATION");
 const snap=review.snapshot;
 assert(text(snap.canonical_json,24000)&&text(snap.scope_json,20000)&&sha(snap.scope_sha256)&&plain(snap.evidence)&&text(snap.evidence.ref)&&nat(snap.evidence.revision)&&snap.evidence.revision>0&&sha(snap.evidence.sha256),"INVALID_SNAPSHOT");
 const body=JSON.parse(snap.canonical_json),id=review.identity;
 assert(sameIdentity(body.identity,id)&&plain(body.catalogue)&&plain(body.relationship)&&await variantCollisionKey(id.supplier_reference,id.variant_label)===p.collision_key,"IDENTITY_SCOPE_MISMATCH");
 // Independently rebuild the canonical scope and source snapshot digest.
 const canonical=await variantScopeDigest(id,JSON.parse(snap.scope_json),{link:{supplier_id:id.supplier_id,product_id:id.product_id,available:true,reference:body.relationship.reference,revision:body.relationship.revision,lifecycle_count:body.relationship.lifecycle_count},catalogue:body.catalogue});
 assert(canonical.canonical_json===snap.canonical_json&&canonical.scope_json===snap.scope_json&&canonical.scope_sha256===snap.scope_sha256,"SNAPSHOT_HASH_MISMATCH");
 const closure=["rejected","revoked"].includes(action);
 if(closure)assert(p.catalogue===null&&p.relationship===null&&p.evidence===null&&await jsonHash(snap)===p.expected_previous_snapshot_sha256,"CLOSURE_MUST_PRESERVE_SNAPSHOT");
 else assert(JSON.stringify(p.catalogue)===JSON.stringify(body.catalogue)&&JSON.stringify(p.evidence)===JSON.stringify(snap.evidence)&&p.relationship?.supplier_id===id.supplier_id&&p.relationship?.product_id===id.product_id&&p.relationship?.epoch===body.relationship.revision&&p.relationship?.reference===body.relationship.reference&&p.relationship?.lifecycle_count===body.relationship.lifecycle_count&&["approved","pending"].includes(p.relationship?.supplier_status)&&(action!=="verified"||p.relationship.supplier_status==="approved"&&await jsonHash(snap)===p.expected_previous_snapshot_sha256),"CURRENT_PRECONDITIONS_MISMATCH");
 return Object.freeze({
  challenge_hash:await variantChallengeHash(challengeId),session_hash:await sessionHash(sessionId),plan_sha256:await jsonHash(plan),actor_id:p.actor.actor_id,actor_epoch:p.actor.actor_epoch,
  action,binding_id:p.binding_id,successor_id:supersede?o.new_binding_id:null,expected_revision:p.expected_revision,expected_state:p.expected_state,expected_previous_snapshot_sha256:p.expected_previous_snapshot_sha256,expected_slot:p.expected_slot,
  supplier_id:id.supplier_id,product_id:id.product_id,supplier_reference:id.supplier_reference,variant_label:id.variant_label,collision_key:p.collision_key,
  catalogue_sku:body.catalogue.sku,catalogue_revision:body.catalogue.revision,catalogue_sha256:body.catalogue.catalogue_sha256,link_reference:body.relationship.reference,supplier_lifecycle_count:body.relationship.lifecycle_count,relationship_epoch:body.relationship.revision,
  scope_json:snap.scope_json,scope_sha256:snap.scope_sha256,canonical_json:snap.canonical_json,snapshot_sha256:await jsonHash(snap),evidence_ref:snap.evidence.ref,evidence_revision:snap.evidence.revision,evidence_sha256:snap.evidence.sha256,reason:review.reason,issued_at:issuedAt,expires_at:expiresAt
 });
}
export async function variantCommitReceipt({freshPlan,row,challengeId,sessionId,now}){
 assert(plain(row)&&nat(now)&&now>=row.issued_at&&now<row.expires_at,"CHALLENGE_EXPIRED");
 const rebuilt=await variantChallengeRow({plan:freshPlan,challengeId,sessionId,issuedAt:row.issued_at,expiresAt:row.expires_at});
 const keys=Object.keys(rebuilt);
 assert(Object.keys(row).length===keys.length&&keys.every(k=>Object.hasOwn(row,k)&&row[k]===rebuilt[k]),"PERSISTED_PLAN_CHANGED");
 return Object.freeze({challenge_hash:rebuilt.challenge_hash,session_hash:rebuilt.session_hash,plan_sha256:rebuilt.plan_sha256,actor_id:rebuilt.actor_id});
}
// Integration contract; injectable, no real DB adapter. The planner's private
// store must atomically take (consume even on denial) before any commit attempt.
export function createVariantSqlReviewBridge({planner,store,now=()=>Date.now()}){
 assert(typeof planner?.preview==="function"&&typeof planner?.confirm==="function"&&["issue","get","commit"].every(k=>typeof store?.[k]==="function"),"BRIDGE_CONFIGURATION_REQUIRED");
 return Object.freeze({
  async preview(session,command){
   const started=now(),result=await planner.preview(session,command);
   const issuedAt=Math.floor(started/1000),expiresAt=Math.floor(result.expires/1000);
   const row=await variantChallengeRow({plan:result.plan,challengeId:result.challenge_id,sessionId:session.id,issuedAt,expiresAt});
   assert(Math.floor(now()/1000)<expiresAt,"CHALLENGE_EXPIRED");
   await store.issue(row);
   return result;
  },
  async confirm(session,request){
   assert(plain(request)&&Object.keys(request).length===2&&request.confirm===true&&text(request.challenge_id,200),"EXPLICIT_CONFIRMATION_REQUIRED");
   // Consume in planner first. Even failed fresh review/SQL attempt cannot replay.
   const freshPlan=await planner.confirm(session,request);
   const row=await store.get(await variantChallengeHash(request.challenge_id));
   const receipt=await variantCommitReceipt({freshPlan,row,challengeId:request.challenge_id,sessionId:session.id,now:Math.floor(now()/1000)});
   // Trusted adapter must execute only this plain INSERT in an atomic operation.
   // DB trigger independently rechecks live revision/actor/registry and TTL.
   const result=await store.commit(receipt);
   assert(result?.committed===true,"COMMIT_NOT_CONFIRMED");
   return {committed:true,eligible_for_price:false,action:row.action,binding_id:row.successor_id??row.binding_id,revision:row.action==="supersede"?1:row.expected_revision+1};
  }
 });
}

// Deliberately ephemeral, local/synthetic-only challenge store. Never use this
// in a deployed Worker: isolates/restarts do not share memory; a production
// store requires durable atomic consume and a separately approved retention policy.
export function createEphemeralVariantChallengeStore({now=()=>Date.now(),maxEntries=128}={}){
 assert(typeof now==="function"&&Number.isSafeInteger(maxEntries)&&maxEntries>0&&maxEntries<=2000,"INVALID_CHALLENGE_STORE");
 const entries=new Map();
 const sweep=()=>{const t=now();for(const [id,r] of entries)if(r.expires<=t)entries.delete(id)};
 return Object.freeze({
  async issue(record){
   sweep();assert(plain(record)&&nat(record.expires)&&record.expires>now()&&record.expires-now()<=300000&&entries.size<maxEntries,"CHALLENGE_CAPACITY_OR_TTL");
   const id=crypto.randomUUID();assert(!entries.has(id),"CHALLENGE_COLLISION");
   entries.set(id,structuredClone(record));return id;
  },
  async take(id){
   const record=entries.get(id);entries.delete(id);sweep();
   return record&&record.expires>now()?structuredClone(record):null;
  },
  clear(){entries.clear()}
 });
}
