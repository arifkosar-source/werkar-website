// P2D3: read-only server operation PLAN, not an API, DB or storage adapter.
// Session and all authoritative loads come from a future authenticated server.
// No mutation method is invoked by this module. A real transaction is separate;
// the challenge only gates creating the exact conditional plan, not DB approval.
import {prepareVariantReview,prepareVariantSupersession,variantCollisionKey,catalogueVariantSnapshot} from "./supplier-variant-review-core.js";
const plain=v=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const validText=(v,n=80)=>typeof v==="string"&&v.length>0&&v.length<=n&&v===v.trim()&&!/[\u0000-\u001f\u007f-\u009f]/u.test(v);
const assert=(ok,code)=>{if(!ok)throw new Error(code)};
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
const identityKeys=["supplier_id","product_id","supplier_reference","variant_label"];
const orderedIdentity=v=>{assert(exact(v,identityKeys)&&validText(v.supplier_id)&&validText(v.product_id)&&validText(v.supplier_reference,200)&&validText(v.variant_label,500),"INVALID_IDENTITY");return Object.fromEntries(identityKeys.map(k=>[k,v[k]]))};
const actions=["proposed","verified","rejected","revoked","supersede"];
const keys=["action","binding_id","expected_revision","reason","identity","scope","evidence_ref","successor_id"];
function command(input){
 assert(exact(input,keys)&&actions.includes(input.action)&&validText(input.binding_id)&&Number.isSafeInteger(input.expected_revision)&&input.expected_revision>=0&&validText(input.reason,500),"INVALID_REVIEW_COMMAND");
 const needsProposal=input.action==="proposed"||input.action==="supersede";
 // An approval is for the stored proposal, never a replacement scope or identity.
 if(needsProposal)assert(plain(input.scope)&&validText(input.evidence_ref),"SCOPE_AND_EVIDENCE_REQUIRED");
 else assert(input.identity===null&&input.scope===null&&input.evidence_ref===null,"APPROVAL_MUST_USE_STORED_PROPOSAL");
 if(input.action==="supersede")assert(validText(input.successor_id)&&input.successor_id!==input.binding_id,"SUCCESSOR_REQUIRED");
 else assert(input.successor_id===null,"UNEXPECTED_SUCCESSOR");
 return {...input,identity:needsProposal?orderedIdentity(input.identity):null};
}
function rolesFor(actor,action){
 return plain(actor)&&validText(actor.id)&&actor.active===true&&Array.isArray(actor.roles)&&(actor.roles.includes("administrator")||(action==="proposed"&&actor.roles.includes("procurement")));
}
const normalizedRoles=a=>[...new Set(a.roles)].sort();
const frozenClone=v=>{const clone=structuredClone(v);function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x)}return x}return freeze(clone)};
async function compute(adapter,session,input){
 const cmd=command(input);
 assert(plain(session)&&validText(session.id,200),"AUTHENTICATED_SESSION_REQUIRED");
 const actor=await adapter.loadActor(session);
 assert(rolesFor(actor,cmd.action)&&Number.isSafeInteger(actor.epoch)&&actor.epoch>0,"REVIEW_FORBIDDEN");
 const loaded=await adapter.loadBinding(actor,cmd.binding_id);
 const previous=loaded?.latest??null;
 assert((previous?.revision??0)===cmd.expected_revision,"REVIEW_REVISION_CONFLICT");
 assert(!loaded||loaded.binding_id===cmd.binding_id&&loaded.current===true&&/^[a-f0-9]{64}$/.test(loaded.collision_key)&&previous&&Number.isSafeInteger(previous.revision)&&previous.revision>0,"BINDING_NOT_CURRENT");
 assert(loaded||cmd.action==="proposed"&&cmd.expected_revision===0,"BINDING_REQUIRED");
 const authority={actor_id:actor.id,actor_epoch:actor.epoch,roles:normalizedRoles(actor),session_id:session.id};
 const oldIdentity=previous?orderedIdentity(previous.identity):null;
 const identity=cmd.identity??oldIdentity;
 assert(identity,"IDENTITY_REQUIRED");
 const loadContext=async id=>{
  const ctx=await adapter.loadContext(actor,id.supplier_id,id.product_id);
  assert(ctx?.link?.supplier_id===id.supplier_id&&ctx?.link?.product_id===id.product_id,"RELATIONSHIP_NOT_CURRENT");
  assert(["approved","pending"].includes(ctx.link.supplier_status),"SUPPLIER_UNAVAILABLE");
  await catalogueVariantSnapshot(ctx.catalogue);
  return ctx;
 };
 const evidence=(ref,supplier,product)=>adapter.loadEvidence(actor,ref,supplier,product);
 const collision_key=await variantCollisionKey(identity.supplier_reference,identity.variant_label);
 assert(!loaded||loaded.collision_key===collision_key,"COLLISION_KEY_MISMATCH");
 const slot=await adapter.loadCollisionSlot(actor,identity.supplier_id,collision_key);
 assert(slot===null||validText(slot),"INVALID_COLLISION_SLOT");
 assert(slot===(loaded?cmd.binding_id:null),"COLLISION_SLOT_CONFLICT");
 let next,context=null,operation;
 if(cmd.action==="supersede"){
  const transition=prepareVariantSupersession({actor,confirmed:true,reason:cmd.reason,previous,expectedRevision:cmd.expected_revision,newIdentity:identity});
  assert(await adapter.loadBinding(actor,cmd.successor_id)===null,"SUCCESSOR_EXISTS");
  context=await loadContext(identity);
  next=await prepareVariantReview({action:"proposed",expectedRevision:0,identity,scope:cmd.scope,evidenceRef:cmd.evidence_ref,reason:cmd.reason,actor,context,previous:null,loadAuthorizedEvidence:evidence});
  assert(next.snapshot.evidence.ref!==previous.snapshot.evidence.ref||next.snapshot.evidence.revision!==previous.snapshot.evidence.revision,"NEW_EVIDENCE_REQUIRED");
  operation={type:transition.operation,old_binding_id:cmd.binding_id,new_binding_id:cmd.successor_id,new_identity:identity,proposal:next,event:{old_binding_id:cmd.binding_id,new_binding_id:cmd.successor_id,old_revision:previous.revision,actor_id:actor.id,reason:cmd.reason}};
 }else{
  if(cmd.action==="proposed"||cmd.action==="verified")context=await loadContext(identity);
  const scope=cmd.action==="verified"?JSON.parse(previous.snapshot.scope_json):cmd.scope;
  const evidenceRef=cmd.action==="verified"?previous.snapshot.evidence.ref:cmd.evidence_ref;
  next=await prepareVariantReview({action:cmd.action,expectedRevision:cmd.expected_revision,identity,scope,evidenceRef,reason:cmd.reason,actor,context,previous,loadAuthorizedEvidence:evidence,confirmed:cmd.action!=="proposed"});
  operation={type:loaded?"append_review":"create_identity_and_proposal",binding_id:cmd.binding_id,create_identity:loaded?null:identity,review:next};
 }
 const catalogue=context?await catalogueVariantSnapshot(context.catalogue):null;
 const preconditions={actor:authority,binding_id:cmd.binding_id,expected_revision:cmd.expected_revision,expected_state:previous?.state??null,expected_previous_snapshot_sha256:previous?await hash(previous.snapshot):null,
  collision_key,expected_slot:slot,expected_successor_absent:cmd.action==="supersede"?cmd.successor_id:null,
  relationship:context?{supplier_id:identity.supplier_id,product_id:identity.product_id,epoch:context.link.revision,reference:context.link.reference,lifecycle_count:context.link.lifecycle_count,supplier_status:context.link.supplier_status}:null,
  catalogue,evidence:context?next.snapshot.evidence:null};
 return frozenClone({schema:"werkar-variant-operation-plan-v1",preconditions,operation,eligible:false,writes_performed:false});
}
// Opaque challenge storage contract: issue(record) and take(id) must be
// single-use/atomic, bounded and TTL-enforced in a future PRIVATE server store.
// The adapter and store are not available to the request body. Tests use a fake.
export function createVariantReviewPlanner({adapter,challengeStore,now=()=>Date.now(),ttlMs=120000}){
 assert(adapter&&["loadActor","loadBinding","loadContext","loadEvidence","loadCollisionSlot"].every(k=>typeof adapter[k]==="function")&&challengeStore&&typeof challengeStore.issue==="function"&&typeof challengeStore.take==="function"&&Number.isSafeInteger(ttlMs)&&ttlMs>0&&ttlMs<=300000,"PLANNER_CONFIGURATION_REQUIRED");
 return Object.freeze({
  async preview(session,input){
   const normalized=frozenClone(command(input));
   const plan=await compute(adapter,session,normalized);
   const digest=await hash(plan);
   const expires=now()+ttlMs;
   const challenge_id=await challengeStore.issue(frozenClone({session_id:session.id,actor_id:plan.preconditions.actor.actor_id,input:normalized,digest,expires}));
   assert(validText(challenge_id,200),"INVALID_CHALLENGE");
   return {challenge_id,expires,plan};
  },
  async confirm(session,request){
   assert(plain(session)&&validText(session.id,200),"AUTHENTICATED_SESSION_REQUIRED");
   assert(exact(request,["challenge_id","confirm"])&&validText(request.challenge_id,200)&&request.confirm===true,"EXPLICIT_CONFIRMATION_REQUIRED");
   // Untrusted IDs never authorize: consume once, bind to session + actor, reload.
   const saved=await challengeStore.take(request.challenge_id);
   assert(saved&&saved.session_id===session.id&&Number.isSafeInteger(saved.expires)&&now()<saved.expires,"CHALLENGE_EXPIRED_OR_INVALID");
   const plan=await compute(adapter,session,saved.input);
   assert(plan.preconditions.actor.actor_id===saved.actor_id&&await hash(plan)===saved.digest,"REVIEW_SNAPSHOT_CHANGED");
   // No commit: future operation must independently recheck all preconditions in
   // one atomic transaction. A validated preview does NOT mean price approval.
   return plan;
  }
 });
}
