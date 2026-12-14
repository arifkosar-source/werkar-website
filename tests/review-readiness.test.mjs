import test from "node:test";
import assert from "node:assert/strict";
import {reviewReadiness} from "../worker/review-readiness.js";
import {quotationSnapshot} from "../worker/quotation-snapshot.js";
const record=(type,actor,hash="current",outcome="passed",date="2026-12-04")=>({id:type+actor+date,review_type:type,reviewer_id:actor,quotation_snapshot_hash:hash,outcome,created_at:date});
test("stale evidence cannot approve current quotation",()=>{const r=reviewReadiness("current",[record("technical","a","old"),record("financial","b")]);assert.equal(r.currentReviewsPassed,false);assert.equal(r.staleCount,1)});
test("same reviewer blocked",()=>assert.equal(reviewReadiness("current",[record("technical","a"),record("financial","a")]).currentReviewsPassed,false));
test("later failed review supersedes passed review",()=>assert.equal(reviewReadiness("current",[record("technical","a"),record("technical","a","current","failed","2026-12-05"),record("financial","b")]).currentReviewsPassed,false));
test("independent reviews do not enable final approval",()=>{const r=reviewReadiness("current",[record("technical","a"),record("financial","b")]);assert.equal(r.currentReviewsPassed,true);assert.equal(r.approvalEnabled,false)});
test("snapshot stable across row order and changes with price",async()=>{const q={id:"q"},a={id:"a",price:"10"},b={id:"b",price:"20"};assert.equal(await quotationSnapshot(q,[a,b],[]),await quotationSnapshot(q,[b,a],[]));assert.notEqual(await quotationSnapshot(q,[a,b],[]),await quotationSnapshot(q,[{...a,price:"11"},b],[]))});

test("mixed outcomes at the same review timestamp are always ambiguous",()=>{
 const passed=record("technical","a");
 const failed=record("technical","b","current","failed");
 const financial=record("financial","c");
 const result=reviewReadiness("current",[passed,failed,financial]);
 assert.deepEqual(result.issues,["TECHNICAL_REVIEW_AMBIGUOUS"]);
 assert.equal(result.currentReviewsPassed,false);
 assert.deepEqual(reviewReadiness("current",[failed,passed,financial]),result);
});
