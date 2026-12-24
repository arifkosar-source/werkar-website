// Synthetic in-memory SQLite only. Real SQL draft is loaded from docs, not migrations.
import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {createVariantReviewPlanner} from "../worker/supplier-variant-review-plan.js";
import {catalogueVariantSnapshot} from "../worker/supplier-variant-review-core.js";
import {privateVariantEvidenceLoader} from "../worker/supplier-variant-private-evidence.js";
import {createVariantSqlReviewBridge,variantChallengeRow,variantCommitReceipt,variantChallengeHash,createEphemeralVariantChallengeStore} from "../worker/supplier-variant-review-sql-plan.js";
const root=new URL("../",import.meta.url),read=p=>readFileSync(new URL(p,root),"utf8"),sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
const admin={id:"session-a"},proc={id:"session-p"},identity={supplier_id:"s",product_id:"p1",supplier_reference:"00045",variant_label:"900x2100"};
const scope={schema:"werkar-supplier-variant-v1",kind:"configured",category:"window",width_mm:"900",height_mm:"2100",opening:"fixed",finish:"white",glazing:"G1",hardware:"fixed frame"};
const proposal={action:"proposed",binding_id:"b1",expected_revision:0,reason:"Synthetic",identity,scope,evidence_ref:"e1",successor_id:null};
const action=(name,rev,id="b1")=>({action:name,binding_id:id,expected_revision:rev,reason:"Synthetic explicit action",identity:null,scope:null,evidence_ref:null,successor_id:null});
async function fixture(){
 const db=new DatabaseSync(":memory:");db.exec("PRAGMA foreign_keys=ON");
 for(const f of readdirSync(new URL("database/",root)).filter(x=>x.endsWith(".sql")).sort())db.exec(read("database/"+f));
 const run=(q,...a)=>db.prepare(q).run(...a),get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a);
 for(const [id,role] of [["a","administrator"],["p","procurement"],["f","finance"]]){
  run("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'active')",id,id,"Synthetic");
  run("INSERT INTO management_user_roles(user_id,role) VALUES(?,?)",id,role);
 }
 run("INSERT INTO suppliers(id,name,country_code,city,status) VALUES('s','Synthetic','TR','Test','approved')");
 for(const p of ["p1","p2"]){run("INSERT INTO products(id,sku,name,category) VALUES(?,?,'Synthetic','window')",p,p);run("INSERT INTO supplier_products VALUES('s',?,'MODEL')",p)}
 db.exec(read("docs/product-supply/pending-migrations/0029_supplier_price_variant_review_v3.sql"));
 let now=Date.now();db.function("unixepoch",()=>Math.floor(now/1000));
 const objects=new Map();
 async function addCatalogue(product_id,revision){
  const source_sha256=await sha(new TextEncoder().encode("Synthetic source "+revision));
  const c=await catalogueVariantSnapshot({product_id,sku:product_id,brand:"DEMO",code:"MODEL",series:"SERIES",category:"window",revision,source_sha256});
  run("INSERT INTO supplier_variant_catalogue_snapshots VALUES(?,?,?,?,?,?,?,?,?)",product_id,revision,c.sku,c.brand,c.code,c.series,c.category,c.catalogue_sha256,c.source_sha256);
 }
 for(const p of ["p1","p2"]){
  await addCatalogue(p,1);
  const ref="e"+p.slice(-1),object_version="object-"+ref,bytes=new TextEncoder().encode("Synthetic private bytes "+ref);
  objects.set(object_version,bytes);
  run("INSERT INTO supplier_variant_evidence VALUES(?,1,'s',?,?,?,?, 'a')",ref,p,object_version,await sha(bytes),bytes.length);
 }
 const evidenceLoader=privateVariantEvidenceLoader({
  lookupAuthorizedCurrent:async(a,ref,s,p)=>{const r=get("SELECT * FROM supplier_variant_current_evidence WHERE ref=? AND supplier_id=? AND product_id=?",ref,s,p);return r?{...r,authorized:true,current:true,private:true,immutable:true,revoked:false}:null},
  openImmutablePrivateObject:async(a,request)=>{const bytes=objects.get(request.object_version);return {object_version:request.object_version,byte_count:bytes.length,stream:new ReadableStream({start(c){c.enqueue(bytes);c.close()}})}}
 });
 const adapter={
  loadActor:async session=>{const id={"session-a":"a","session-p":"p","session-f":"f"}[session.id];const u=get("SELECT * FROM management_users WHERE id=?",id);return u?{id,active:u.status==="active",roles:all("SELECT role FROM management_user_roles WHERE user_id=? ORDER BY role",id).map(x=>x.role),epoch:get("SELECT MAX(epoch) n FROM supplier_variant_actor_epochs WHERE actor_id=?",id).n}:null},
  loadBinding:async(a,id)=>{
   const i=get("SELECT * FROM supplier_price_variant_identities WHERE id=?",id);if(!i)return null;
   const r=get("SELECT * FROM supplier_price_variant_reviews WHERE binding_id=? ORDER BY revision DESC LIMIT 1",id);
   const snapshot={scope_json:r.scope_json,scope_sha256:r.scope_sha256,canonical_json:r.canonical_json,evidence:{ref:r.evidence_ref,revision:r.evidence_revision,sha256:r.evidence_sha256}};
   return {binding_id:id,current:!!get("SELECT 1 FROM supplier_variant_current_slot WHERE id=?",id),collision_key:i.collision_key,latest:{identity:{supplier_id:i.supplier_id,product_id:i.product_id,supplier_reference:i.supplier_reference,variant_label:i.variant_label},state:r.state,revision:r.revision,snapshot,actor_id:r.actor_id,reason:r.reason}};
  },
  loadContext:async(a,supplier_id,product_id)=>{
   const link=get("SELECT sp.supplier_reference,s.status FROM supplier_products sp JOIN suppliers s ON s.id=sp.supplier_id WHERE sp.supplier_id=? AND sp.product_id=?",supplier_id,product_id);
   const c=get("SELECT * FROM supplier_variant_current_catalogue WHERE product_id=?",product_id);
   return {link:{supplier_id,product_id,available:!!link,revision:get("SELECT MAX(epoch) n FROM supplier_variant_link_epochs WHERE supplier_id=? AND product_id=?",supplier_id,product_id).n,lifecycle_count:0,reference:link?.supplier_reference,supplier_status:link?.status},catalogue:c?{...c}:null};
  },
  loadEvidence:evidenceLoader,
  loadCollisionSlot:async(a,s,key)=>get("SELECT id FROM supplier_variant_current_slot WHERE supplier_id=? AND collision_key=?",s,key)?.id??null
 };
 // Test-only private claim store: delete before returning, including denied attempts.
 const challengeStore=createEphemeralVariantChallengeStore({now:()=>now});
 const planner=createVariantReviewPlanner({adapter,challengeStore,now:()=>now});
 const insert=(table,row)=>run("INSERT INTO "+table+"("+Object.keys(row).join(",")+") VALUES("+Object.keys(row).map(()=>"?").join(",")+")",...Object.values(row));
 let beforeCommit=null;
 const store={issue:async row=>insert("supplier_variant_review_challenges",row),get:async key=>{const r=get("SELECT * FROM supplier_variant_review_challenges WHERE challenge_hash=?",key);return r?{...r}:null},commit:async receipt=>{if(beforeCommit)await beforeCommit();insert("supplier_variant_review_commits",receipt);return {committed:true}}};
 const bridge=createVariantSqlReviewBridge({planner,store,now:()=>now});
 const preview=(session,cmd)=>bridge.preview(session,cmd);
 const confirm=(session,result)=>bridge.confirm(session,{challenge_id:result.challenge_id,confirm:true});
 const commit=async(session,cmd)=>confirm(session,await preview(session,cmd));
 const counts=()=>["supplier_variant_review_commits","supplier_price_variant_identities","supplier_price_variant_reviews","supplier_variant_supersessions"].map(t=>get("SELECT COUNT(*) n FROM "+t).n);
 return {db,adapter,planner,bridge,store,preview,confirm,commit,counts,run,get,all,addCatalogue,advance:ms=>now+=ms,setBeforeCommit:fn=>beforeCommit=fn};
}
test("actual plan → candidate SQL: proposal, verified, revoke, atomic successor and second verification",async()=>{
 const f=await fixture();try{
  const p=await f.preview(proc,proposal);assert.deepEqual(f.counts(),[0,0,0,0]);
  assert.equal((await f.confirm(proc,p)).revision,1);await assert.rejects(f.confirm(proc,p));assert.deepEqual(f.counts(),[1,1,1,0]);
  await assert.rejects(f.preview(proc,action("verified",1)));
  assert.equal((await f.commit(admin,action("verified",1))).eligible_for_price,false);
  assert.equal(f.get("SELECT binding_id FROM supplier_price_current_verified_variants").binding_id,"b1");
  f.run("INSERT INTO supplier_variant_evidence_revocations VALUES('e1',1,'a','Synthetic restriction')");
  assert.equal(f.get("SELECT binding_id FROM supplier_price_current_verified_variants"),undefined);
  await f.commit(admin,action("revoked",2));
  const correction={...proposal,action:"supersede",expected_revision:3,successor_id:"b2",identity:{...identity,product_id:"p2"},evidence_ref:"e2"};
  await f.commit(admin,correction);assert.deepEqual(f.counts(),[4,2,4,1]);assert.equal(f.get("SELECT id FROM supplier_variant_current_slot").id,"b2");
  assert.equal(f.get("SELECT binding_id FROM supplier_price_current_verified_variants"),undefined);
  await f.commit(admin,action("verified",1,"b2"));assert.equal(f.get("SELECT binding_id FROM supplier_price_current_verified_variants").binding_id,"b2");
  assert.deepEqual(f.all("PRAGMA foreign_key_check"),[]);assert.equal(f.get("PRAGMA integrity_check").integrity_check,"ok");
 }finally{f.db.close()}
});
test("replayed, expired, stale source, role change and wrong session consume challenge without data writes",async()=>{
 const f=await fixture();try{
  let p=await f.preview(proc,proposal);await assert.rejects(f.confirm(admin,p));await assert.rejects(f.confirm(proc,p));
  p=await f.preview(proc,proposal);f.advance(121000);await assert.rejects(f.confirm(proc,p));
  p=await f.preview(proc,proposal);await f.addCatalogue("p1",2);await assert.rejects(f.confirm(proc,p));await assert.rejects(f.confirm(proc,p));
  p=await f.preview(proc,proposal);f.run("DELETE FROM management_user_roles WHERE user_id='p'");f.run("INSERT INTO management_user_roles VALUES('p','procurement')");await assert.rejects(f.confirm(proc,p));
  assert.deepEqual(f.counts(),[0,0,0,0]);await f.commit(proc,proposal);assert.deepEqual(f.counts(),[1,1,1,0]);
 }finally{f.db.close()}
});
test("freshly confirmed plan races with link epoch after confirm: SQL rollback, no retry",async()=>{
 const f=await fixture();try{
  const p=await f.preview(proc,proposal);
  f.setBeforeCommit(()=>{f.run("UPDATE supplier_products SET supplier_reference='TEMP' WHERE product_id='p1'");f.run("UPDATE supplier_products SET supplier_reference='MODEL' WHERE product_id='p1'")});
  await assert.rejects(f.confirm(proc,p));assert.deepEqual(f.counts(),[0,0,0,0]);f.setBeforeCommit(null);await assert.rejects(f.confirm(proc,p));
  await f.commit(proc,proposal);assert.deepEqual(f.counts(),[1,1,1,0]);
 }finally{f.db.close()}
});
test("typed mapper rejects wrong identity/scope and persisted field drift",async()=>{
 const f=await fixture();try{
  const p=await f.preview(proc,proposal),row=await f.store.get(await variantChallengeHash(p.challenge_id));
  const altered=structuredClone(p.plan);altered.operation.review.snapshot.scope_json=JSON.stringify({...scope,width_mm:"901"});
  await assert.rejects(variantChallengeRow({plan:altered,challengeId:p.challenge_id,sessionId:proc.id,issuedAt:row.issued_at,expiresAt:row.expires_at}));
  await assert.rejects(variantCommitReceipt({freshPlan:p.plan,row:{...row,reason:"Tampered"},challengeId:p.challenge_id,sessionId:proc.id,now:row.issued_at}));
  assert.deepEqual(f.counts(),[0,0,0,0]);
 }finally{f.db.close()}
});
test("ephemeral fixture challenge store capacity, retention and one-time claim",async()=>{
 const {createEphemeralVariantChallengeStore}=await import("../worker/supplier-variant-review-sql-plan.js");
 let time=100;const store=createEphemeralVariantChallengeStore({now:()=>time,maxEntries:1});
 const r={expires:150,digest:"synthetic"},id=await store.issue(r);
 await assert.rejects(store.issue(r));assert.deepEqual(await store.take(id),r);assert.equal(await store.take(id),null);
 const expired=await store.issue(r);time=150;assert.equal(await store.take(expired),null);
 await assert.rejects(store.issue(r));const next=await store.issue({...r,expires:200});store.clear();assert.equal(await store.take(next),null);
});
