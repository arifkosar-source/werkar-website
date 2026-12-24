// Review-only injected P3C orchestration, no real database/storage adapter.
// Every callback is trusted server code, never browser JSON; no order eligibility.
import {previewPriceVersionWorkbook,preparePriceVersionApproval} from "./supplier-price-version-history.js";
const plain=v=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(o,ks)=>plain(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const id=(v,n=80)=>typeof v==="string"&&v.length>0&&v.length<=n&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const assert=(ok,code)=>{if(!ok)throw Error(code)};
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
export const priceChallengeHash=token=>{assert(id(token,200),"INVALID_PRICE_CHALLENGE");return hash(["werkar-price-challenge-v1",token])};
const sessionHash=s=>{assert(id(s,200),"INVALID_SESSION");return hash(["werkar-price-session-v1",s])};
const utcDay=ms=>new Date(ms).toISOString().slice(0,10);
const clone=v=>structuredClone(v);
function selection(input){
 assert(exact(input,["supplier_id","source_sha256","preview_sha256","selected_rows","reason"])&&id(input.supplier_id)&&sha(input.source_sha256)&&sha(input.preview_sha256)&&Array.isArray(input.selected_rows)&&input.selected_rows.length>0&&input.selected_rows.length<=100&&input.selected_rows.every(n=>Number.isSafeInteger(n)&&n>=8&&n<=2007)&&new Set(input.selected_rows).size===input.selected_rows.length&&id(input.reason,500),"INVALID_OR_OVERSIZED_PRICE_SELECTION");
 return clone({...input,selected_rows:[...input.selected_rows].sort((a,b)=>a-b)});
}
function actorAllowed(actor,admin){
 return actor?.active===true&&id(actor.id)&&Number.isSafeInteger(actor.epoch)&&actor.epoch>0&&Array.isArray(actor.roles)&&(actor.roles.includes("administrator")||!admin&&actor.roles.includes("procurement"));
}
async function makeRow({plan,challengeId,sessionId,issuedAt,expiresAt}){
 assert(plan?.schema==="werkar-price-version-approval-plan-v1"&&plan.writes_performed===false&&plan.eligible_for_order===false&&plan.versions.length===plan.selected_rows.length&&plan.versions.length>0&&plan.versions.length<=100&&Number.isSafeInteger(issuedAt)&&Number.isSafeInteger(expiresAt)&&expiresAt>issuedAt&&expiresAt-issuedAt<=300,"INVALID_PRICE_APPROVAL_PLAN");
 const plan_json=JSON.stringify(plan);
 assert(new TextEncoder().encode(plan_json).byteLength<=1048576,"PRICE_PLAN_SIZE_LIMIT");
 return Object.freeze({challenge_hash:await priceChallengeHash(challengeId),session_hash:await sessionHash(sessionId),plan_sha256:await hash(plan),actor_id:plan.actor_id,actor_epoch:plan.actor_epoch,supplier_id:plan.supplier_id,source_sha256:plan.source_sha256,preview_sha256:plan.preview_sha256,as_of:plan.as_of,plan_json,issued_at:issuedAt,expires_at:expiresAt});
}
const sameRow=(a,b)=>plain(a)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&a[k]===b[k]);
// claimStore.issue(record)/take(token) must be PRIVATE durable atomic consume
// in production, including failed attempts. Tests use an explicit ephemeral store.
// sqlStore accepts only exact mapped rows and plain receipt INSERT; SQL rechecks
// current variant/head/source/actor/UTC and atomically commits all selected rows.
export function createPriceApprovalBridge({adapter,sourceLoader,claimStore,sqlStore,now=()=>Date.now(),ttlMs=120000}){
 assert(adapter&&typeof adapter.loadActor==="function"&&typeof adapter.loadPriceContext==="function"&&typeof sourceLoader==="function"&&typeof claimStore?.issue==="function"&&typeof claimStore?.take==="function"&&["issue","get","commit"].every(k=>typeof sqlStore?.[k]==="function")&&Number.isSafeInteger(ttlMs)&&ttlMs>=2000&&ttlMs<=300000,"INVALID_PRICE_BRIDGE");
 async function previewInternal(session,input,admin){
  assert(plain(session)&&id(session.id,200)&&id(input.supplier_id)&&sha(input.source_sha256),"INVALID_PRICE_REVIEW_REQUEST");
  const actor=await adapter.loadActor(session);assert(actorAllowed(actor,admin),"PRICE_REVIEW_FORBIDDEN");
  const asOf=utcDay(now()),source=await sourceLoader(actor,input.supplier_id,input.source_sha256);
  assert(source?.supplier_id===input.supplier_id&&source.source_sha256===input.source_sha256&&id(source.object_version,200)&&Number.isSafeInteger(source.byte_count)&&source.bytes instanceof Uint8Array&&source.bytes.byteLength===source.byte_count,"PRICE_SOURCE_REJECTED");
  const context=await adapter.loadPriceContext(actor,input.supplier_id,input.source_sha256);
  assert(plain(context)&&Array.isArray(context.verifiedBindings)&&Array.isArray(context.heads)&&Array.isArray(context.existingSourceRows),"PRICE_CONTEXT_REQUIRED");
  const preview=await previewPriceVersionWorkbook({bytes:source.bytes,supplierId:input.supplier_id,asOf,verifiedBindings:context.verifiedBindings,heads:context.heads,existingSourceRows:context.existingSourceRows});
  assert(preview.source_sha256===input.source_sha256&&asOf===utcDay(now()),"PRICE_SOURCE_OR_DATE_CHANGED");
  // Context adapter must load current verified variants and separately authorize
  // and verify their actual private evidence bytes. Do not let the browser supply them.
  return {preview,actor,source:{supplier_id:source.supplier_id,source_sha256:source.source_sha256,object_version:source.object_version,byte_count:source.byte_count}};
 }
 async function buildPlan(session,input){
  const current=await previewInternal(session,input,true);
  const plan=await preparePriceVersionApproval({previousPreviewSha256:input.preview_sha256,freshPreview:current.preview,selectedRows:input.selected_rows,reason:input.reason,actor:current.actor,confirmed:true});
  return {plan,source:current.source};
 }
 return Object.freeze({
  async preview(session,input){
   assert(exact(input,["supplier_id","source_sha256"]),"INVALID_PRICE_PREVIEW_REQUEST");
   return (await previewInternal(session,input,false)).preview;
  },
  async issue(session,input){
   const command=selection(input),{plan,source}=await buildPlan(session,command),start=now(),expires=start+ttlMs;
   const record={session_id:session.id,actor_id:plan.actor_id,actor_epoch:plan.actor_epoch,command,source,plan_sha256:await hash(plan),expires};
   assert(new TextEncoder().encode(JSON.stringify(plan)).byteLength<=1048576,"PRICE_PLAN_SIZE_LIMIT");
   const challengeId=await claimStore.issue(record);
   try{
    const row=await makeRow({plan,challengeId,sessionId:session.id,issuedAt:Math.floor(start/1000),expiresAt:Math.floor(expires/1000)});
    await sqlStore.issue(row);
   }catch(e){await claimStore.take(challengeId);throw e}
   return {challenge_id:challengeId,expires_at:Math.floor(expires/1000),plan};
  },
  async confirm(session,request){
   assert(plain(session)&&id(session.id,200)&&exact(request,["challenge_id","confirm"])&&request.confirm===true&&id(request.challenge_id,200),"EXPLICIT_PRICE_CONFIRMATION_REQUIRED");
   const saved=await claimStore.take(request.challenge_id);
   assert(saved&&saved.session_id===session.id&&Number.isSafeInteger(saved.expires)&&now()<saved.expires,"PRICE_CHALLENGE_EXPIRED_OR_INVALID");
   const {plan,source}=await buildPlan(session,saved.command);
   assert(plan.actor_id===saved.actor_id&&plan.actor_epoch===saved.actor_epoch&&await hash(plan)===saved.plan_sha256&&JSON.stringify(source)===JSON.stringify(saved.source),"PRICE_PLAN_CHANGED");
   const row=await sqlStore.get(await priceChallengeHash(request.challenge_id));
   assert(plain(row)&&now()/1000<row.expires_at,"PRICE_CHALLENGE_EXPIRED_OR_INVALID");
   const rebuilt=await makeRow({plan,challengeId:request.challenge_id,sessionId:session.id,issuedAt:row.issued_at,expiresAt:row.expires_at});
   assert(sameRow(row,rebuilt),"PRICE_PERSISTED_PLAN_CHANGED");
   const receipt={challenge_hash:rebuilt.challenge_hash,session_hash:rebuilt.session_hash,plan_sha256:rebuilt.plan_sha256,actor_id:rebuilt.actor_id};
   const result=await sqlStore.commit(receipt);
   assert(result?.committed===true&&result.version_count===plan.versions.length,"PRICE_COMMIT_NOT_CONFIRMED");
   return {committed:true,version_count:result.version_count,eligible_for_order:false};
  }
 });
}
