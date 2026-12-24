import test from "node:test";
import assert from "node:assert/strict";
import {privateVariantEvidenceLoader} from "../worker/supplier-variant-private-evidence.js";
const actor={id:"a",active:true};
const bytes=new TextEncoder().encode("Synthetic");
const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const metadata={ref:"e1",supplier_id:"s1",product_id:"p1",private:true,authorized:true,current:true,immutable:true,revoked:false,revision:1,object_version:"synthetic-v1",sha256,byte_count:bytes.length};
const stream=chunks=>new ReadableStream({start(c){for(const x of chunks)c.enqueue(x);c.close()}});
test("bounded native stream exact object/version, byte digest and reauthorization",async()=>{
 let looked=0,opened=0;
 const load=privateVariantEvidenceLoader({lookupAuthorizedCurrent:async()=>{looked++;return {...metadata}},openImmutablePrivateObject:async(a,selector)=>{opened++;assert.equal(selector.object_version,"synthetic-v1");return {object_version:selector.object_version,byte_count:bytes.length,stream:stream([bytes.slice(0,2),bytes.slice(2)])}}});
 const v=await load(actor,"e1","s1","p1");assert.deepEqual(v.bytes,bytes);assert.equal(v.sha256,sha256);assert.equal(looked,2);assert.equal(opened,1);
});
test("reject size metadata before opening; overflow/truncation/hash or mid-read revocation",async()=>{
 const cases=[{meta:{...metadata,byte_count:100}}, {meta:{...metadata,authorized:false}}, {meta:{...metadata,product_id:"p2"}}];
 for(const {meta} of cases){
  let opened=false;const load=privateVariantEvidenceLoader({limit:bytes.length,lookupAuthorizedCurrent:async()=>meta,openImmutablePrivateObject:async()=>{opened=true}});
  await assert.rejects(load(actor,"e1","s1","p1"));assert.equal(opened,false);
 }
 for(const [chunks,meta,after] of [
  [[new Uint8Array(bytes.length+1)],metadata,metadata],
  [[bytes.slice(1)],metadata,metadata],
  [[new Uint8Array(bytes.length)],metadata,metadata],
  [[bytes],metadata,{...metadata,authorized:false}],
  [[bytes],metadata,{...metadata,revision:2}]
 ]){
  let i=0;const load=privateVariantEvidenceLoader({lookupAuthorizedCurrent:async()=>i++?after:meta,openImmutablePrivateObject:async()=>({object_version:meta.object_version,byte_count:bytes.length,stream:stream(chunks)})});
  await assert.rejects(load(actor,"e1","s1","p1"));
 }
});
