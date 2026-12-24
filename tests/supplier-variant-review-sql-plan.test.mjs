import test from "node:test";
import assert from "node:assert/strict";
import {variantChallengeRow,variantCommitReceipt,variantChallengeHash} from "../worker/supplier-variant-review-sql-plan.js";
import {fixture,admin,proc,identity,scope,proposal,action} from "./supplier-variant-review-synthetic-fixture.mjs";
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
