import test from "node:test";
import assert from "node:assert/strict";
import {canonicalVariantScope,variantScopeDigest,verifyPrivateVariantEvidence,prepareVariantReview} from "../worker/supplier-variant-review-core.js";
const identity={supplier_id:"s1",product_id:"p1",supplier_reference:"00045",variant_label:"Exact W 1200 / H 900"};
const context={link:{supplier_id:"s1",product_id:"p1",available:true,revision:1,lifecycle_count:0,reference:"MODEL",supplier_status:"approved"},catalogue:{product_id:"p1",sku:"SYN-1",brand:"Synthetic",code:"MODEL",series:"Test",category:"window"}};
const scope={schema:"werkar-supplier-variant-v1",kind:"configured",category:"window",width_mm:"1200.00",height_mm:"900",opening:"fixed",finish:"white",glazing:"G1",hardware:"No moving hardware, fixed frame"};
const bytes=new TextEncoder().encode("Synthetic authorized document");
const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const record={ref:"e1",supplier_id:"s1",product_id:"p1",private:true,authorized:true,immutable:true,revision:1,bytes,sha256};
const loadAuthorizedEvidence=async()=>record;
const procurement={id:"u1",active:true,roles:["procurement"]},admin={id:"u2",active:true,roles:["administrator"]};
const proposalInput={action:"proposed",expectedRevision:0,identity,scope,evidenceRef:"e1",reason:"Synthetic source checked",actor:procurement,context,loadAuthorizedEvidence};
test("strict category scope, canonical decimals and no inference",async()=>{
 assert.equal(canonicalVariantScope(scope,"window").width_mm,"1200");
 for(const bad of [{...scope,width_mm:"1200-1400"},{...scope,width_mm:1200},{...scope,height_mm:"0"},{...scope,glazing:"unknown"},{...scope,other:"x"},{...scope,category:"door"}])assert.throws(()=>canonicalVariantScope(bad,"window"));
 assert.throws(()=>canonicalVariantScope({schema:scope.schema,kind:"fixed_model",category:"window",configuration:"x",fixed_model_confirmed:true},"window"));
 assert.equal(canonicalVariantScope({schema:scope.schema,kind:"fixed_model",category:"hardware",configuration:"exact documented assembly",fixed_model_confirmed:true},"hardware").kind,"fixed_model");
 const a=await variantScopeDigest(identity,scope,context),b=await variantScopeDigest(identity,{...scope,width_mm:"1200"},context);
 assert.equal(a.scope_sha256,b.scope_sha256);
 for(const changed of [{...context,link:{...context.link,revision:2}},{...context,catalogue:{...context.catalogue,series:"changed"}}])assert.notEqual((await variantScopeDigest(identity,scope,changed)).scope_sha256,a.scope_sha256);
 assert.notEqual((await variantScopeDigest({...identity,supplier_reference:"00046"},scope,context)).scope_sha256,a.scope_sha256);
});
test("actual evidence bytes, immutable private authorized source and exact supplier/product",async()=>{
 assert.equal((await verifyPrivateVariantEvidence({evidenceRef:"e1",identity,loadAuthorizedEvidence})).sha256,sha256);
 for(const bad of [{...record,private:false},{...record,authorized:false},{...record,immutable:false},{...record,product_id:"p2"},{...record,bytes:new Uint8Array([1])},{...record,sha256:"a".repeat(64)},{...record,revision:0}])await assert.rejects(verifyPrivateVariantEvidence({evidenceRef:"e1",identity,loadAuthorizedEvidence:async()=>bad}));
});
test("proposal, explicit administrator verification, revisions and immutable snapshots",async()=>{
 const p=await prepareVariantReview(proposalInput);
 assert.equal(p.state,"proposed");
 const verify={...proposalInput,action:"verified",expectedRevision:1,previous:p,actor:admin,confirmed:true};
 const v=await prepareVariantReview(verify);
 assert.equal(v.state,"verified");assert.equal(v.revision,2);assert.deepEqual(v.snapshot,p.snapshot);
 for(const bad of [{...verify,actor:procurement},{...verify,confirmed:false},{...verify,expectedRevision:0},{...verify,scope:{...scope,height_mm:"901"}},{...verify,context:{...context,link:{...context.link,revision:2}}},{...verify,context:{...context,link:{...context.link,supplier_status:"pending"}}},{...verify,loadAuthorizedEvidence:async()=>({...record,revision:2})},{...verify,identity:{...identity,product_id:"p2"}}])await assert.rejects(prepareVariantReview(bad));
 const revoke=await prepareVariantReview({...verify,action:"revoked",previous:v,expectedRevision:2,context:null,loadAuthorizedEvidence:null});
 assert.equal(revoke.state,"revoked");assert.deepEqual(revoke.snapshot,p.snapshot);
 await assert.rejects(prepareVariantReview({...verify,action:"verified",previous:revoke,expectedRevision:3}));
});
test("supersession is explicit, closed previous identity only, never a verified successor",async()=>{
 const {prepareVariantSupersession}=await import("../worker/supplier-variant-review-core.js");
 const p=await prepareVariantReview(proposalInput);
 const rejected=await prepareVariantReview({...proposalInput,action:"rejected",expectedRevision:1,previous:p,actor:admin,confirmed:true});
 const request={actor:admin,confirmed:true,reason:"Wrong product identity; supplier confirmation required",previous:rejected,expectedRevision:2,newIdentity:{...identity,product_id:"p2"}};
 const plan=prepareVariantSupersession(request);
 assert.equal(plan.eligible,false);assert.equal(plan.successor_state,"proposed");assert.equal(plan.requires_new_evidence,true);
 for(const bad of [{...request,actor:procurement},{...request,confirmed:false},{...request,previous:p,expectedRevision:1},{...request,expectedRevision:1},{...request,newIdentity:{...identity}},{...request,newIdentity:{...identity,product_id:"p2",supplier_id:"s2"}}])assert.throws(()=>prepareVariantSupersession(bad));
});
