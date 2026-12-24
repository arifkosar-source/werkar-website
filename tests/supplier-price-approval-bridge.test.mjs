// Synthetic native XLSX -> actual P3A + P3C private byte loader and planner ->
// pending 0030 in-memory SQLite. No production database or private user data.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fixture,admin,proc,proposal,action} from "./supplier-variant-review-synthetic-fixture.mjs";
import {filledSyntheticWorkbook} from "./synthetic-price-workbook-fixture.mjs";
import {buildNativePriceTemplate} from "../worker/supplier-price-template-xlsx.js";
import {privatePriceSourceLoader} from "../worker/supplier-price-private-source.js";
import {createPriceApprovalBridge,priceChallengeHash} from "../worker/supplier-price-approval-bridge.js";
import {createEphemeralVariantChallengeStore} from "../worker/supplier-variant-review-sql-plan.js";
import {verifyPrivateVariantEvidence} from "../worker/supplier-variant-review-core.js";
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const day=(ms,delta=0)=>new Date(ms+delta*86400000).toISOString().slice(0,10);
const nativeCatalogue=["p1","p2","p3","p4"].map(sku=>({sku,brand:"DEMO",code:"MODEL",series:"SERIES",source:"https://example.invalid/synthetic/"+sku}));
function priceRows(now,price="123.456789",validFrom=day(now,-1),validUntil=day(now,30)){
 return nativeCatalogue.map((p,i)=>({werkar_sku:p.sku,manufacturer:p.brand,manufacturer_code:p.code,series_finish:p.series,supplier_reference:"0004"+(5+i),variant_size:(900+i*100)+"x2100",unit:"pcs",currency:"CAD",net_unit_price:i===0?price:String(150+i)+".01",minimum_quantity:"1",lead_time_days:"0",valid_from:validFrom,valid_until:validUntil,incoterm:"EXW",named_place:"Synthetic",glass_included:"not_applicable",installation_included:"no",freight_included:"no",tax_included:"no",price_list_reference:"SYNTHETIC",remarks:"Synthetic"}));
}
async function setup(){
 const f=await fixture({products:["p1","p2","p3"]});
 for(let i=0;i<3;i++){
  const identity={...proposal.identity,product_id:"p"+(i+1),supplier_reference:"0004"+(5+i),variant_label:(900+i*100)+"x2100"};
  const p={...proposal,binding_id:"b"+(i+1),identity,scope:{...proposal.scope,width_mm:String(900+i*100)},evidence_ref:"e"+(i+1)};
  await f.commit(proc,p);await f.commit(admin,action("verified",1,p.binding_id));
 }
 f.db.exec(readFileSync(new URL("../docs/product-supply/pending-migrations/0030_supplier_price_version_history.sql",import.meta.url),"utf8"));
 const objects=new Map();let counter=0,gate=null,hook=null;
 async function register(rows=priceRows(f.now())){
  const bytes=filledSyntheticWorkbook(buildNativePriceTemplate(nativeCatalogue,"DEMO"),rows),source_sha256=await sha(bytes),object_version="synthetic-file-"+(++counter);
  objects.set(object_version,bytes);f.run("INSERT INTO supplier_price_source_files(supplier_id,source_sha256,object_version,byte_count,registered_by) VALUES('s',?,?,?,'p')",source_sha256,object_version,bytes.length);
  return {source_sha256,object_version,bytes};
 }
 const loader=privatePriceSourceLoader({
  lookupAuthorizedCurrent:async(actor,supplier,hash)=>{const r=f.get("SELECT * FROM supplier_price_current_sources WHERE supplier_id=? AND source_sha256=?",supplier,hash);return r?{...r,authorized:gate!==false,current:true,private:true,immutable:true,revoked:false}:null},
  openImmutablePrivateObject:async(actor,request)=>{const b=objects.get(request.object_version);return {object_version:request.object_version,byte_count:b.length,stream:new ReadableStream({start(c){c.enqueue(b.slice(0,19));c.enqueue(b.slice(19));c.close()}})}}
 });
 const adapter={loadActor:f.adapter.loadActor,loadPriceContext:async(actor,supplier,hash)=>{
  const current=f.all("SELECT * FROM supplier_price_current_verified_variants WHERE supplier_id=? ORDER BY binding_id",supplier),verifiedBindings=[];
  for(const b of current){
   const evidence=await verifyPrivateVariantEvidence({evidenceRef:b.evidence_ref,identity:{supplier_id:supplier,product_id:b.product_id},loadAuthorizedEvidence:(ref,s,p)=>f.adapter.loadEvidence(actor,ref,s,p)});
   assert.equal(evidence.revision,b.evidence_revision);assert.equal(evidence.sha256,b.evidence_sha256);
   verifiedBindings.push({...b,state:"verified",current:true,snapshot:{scope_json:b.scope_json,scope_sha256:b.scope_sha256,canonical_json:b.canonical_json,evidence}});
  }
  const heads=f.all("SELECT supplier_id,binding_id,version_id,revision,payload_sha256,effective_from FROM supplier_price_version_heads WHERE supplier_id=?",supplier).map(r=>({...r}));
  const existingSourceRows=f.all("SELECT supplier_id,source_sha256,source_row AS sheet_row,version_id FROM supplier_price_versions WHERE supplier_id=? AND source_sha256=?",supplier,hash).map(r=>({...r}));
  return {verifiedBindings,heads,existingSourceRows};
 }};
 const insert=(table,row)=>f.run("INSERT INTO "+table+"("+Object.keys(row).join(",")+") VALUES("+Object.keys(row).map(()=>"?").join(",")+")",...Object.values(row));
 const sqlStore={issue:async row=>insert("supplier_price_approval_challenges",row),get:async hash=>{const r=f.get("SELECT * FROM supplier_price_approval_challenges WHERE challenge_hash=?",hash);return r?{...r}:null},commit:async receipt=>{if(hook)await hook();insert("supplier_price_approval_receipts",receipt);return {committed:true,version_count:f.get("SELECT count(*) n FROM supplier_price_versions WHERE challenge_hash=?",receipt.challenge_hash).n}}};
 const bridge=createPriceApprovalBridge({adapter,sourceLoader:loader,claimStore:createEphemeralVariantChallengeStore({now:f.now}),sqlStore,now:f.now});
 const preview=(file,session=admin)=>bridge.preview(session,{supplier_id:"s",source_sha256:file.source_sha256});
 const issue=(p,rows=[8,9],session=admin)=>bridge.issue(session,{supplier_id:"s",source_sha256:p.source_sha256,preview_sha256:p.preview_sha256,selected_rows:rows,reason:"Synthetic explicit approval"});
 const confirm=(c,session=admin)=>bridge.confirm(session,{challenge_id:c.challenge_id,confirm:true});
 const counts=()=>["supplier_price_approval_receipts","supplier_price_versions"].map(t=>f.get("SELECT count(*) n FROM "+t).n);
 return {...f,register,preview,issue,confirm,counts,sqlStore,objects,setGate:v=>gate=v,setHook:v=>hook=v};
}
test("native file three eligible one held; choose two, atomic commit, remaining row explicit",async()=>{
 const f=await setup();try{
  const file=await f.register(),p=await f.preview(file,proc);
  assert.deepEqual(p.rows.map(r=>r.status),["candidate","candidate","candidate","review"]);assert.deepEqual(f.counts(),[0,0]);
  await assert.rejects(f.issue(p,[8],proc));await assert.rejects(f.issue(p,[8,11]));
  const c=await f.issue(p,[8,9]);assert.deepEqual(f.counts(),[0,0]);
  await assert.rejects(f.confirm(c,proc));await assert.rejects(f.confirm(c));
  const c2=await f.issue(p,[8,9]);assert.deepEqual(await f.confirm(c2),{committed:true,version_count:2,eligible_for_order:false});assert.deepEqual(f.counts(),[1,2]);
  await assert.rejects(f.confirm(c2));
  const current=f.all("SELECT binding_id,price,source_row FROM supplier_price_effective_today ORDER BY binding_id").map(r=>({...r}));
  assert.deepEqual(current,[{binding_id:"b1",price:"123.456789",source_row:8},{binding_id:"b2",price:"151.01",source_row:9}]);
  const reread=await f.preview(file);assert.deepEqual(reread.rows.map(r=>r.status),["already_recorded","already_recorded","candidate","review"]);
  await f.confirm(await f.issue(reread,[10]));assert.deepEqual(f.counts(),[2,3]);
  assert.equal(f.get("PRAGMA integrity_check").integrity_check,"ok");assert.deepEqual(f.all("PRAGMA foreign_key_check"),[]);
 }finally{f.db.close()}
});
test("source access, byte mutation, actor epoch, day rollover and expiry invalidate pending approval",async()=>{
 const f=await setup();try{
  const file=await f.register(),p=await f.preview(file);
  let c=await f.issue(p,[8]);f.setGate(false);await assert.rejects(f.confirm(c));f.setGate(true);await assert.rejects(f.confirm(c));
  c=await f.issue(p,[8]);f.objects.set(file.object_version,new Uint8Array(file.bytes.length));await assert.rejects(f.confirm(c));f.objects.set(file.object_version,file.bytes);
  c=await f.issue(p,[8]);f.run("DELETE FROM management_user_roles WHERE user_id='a'");f.run("INSERT INTO management_user_roles VALUES('a','administrator')");await assert.rejects(f.confirm(c));
  c=await f.issue(p,[8]);f.advance(121000);await assert.rejects(f.confirm(c));
  c=await f.issue(await f.preview(file),[8]);f.advance(86400000);await assert.rejects(f.confirm(c));assert.deepEqual(f.counts(),[0,0]);
 }finally{f.db.close()}
});
test("competing approvals, changed variant and after-confirmation batch failure roll back every row",async()=>{
 const f=await setup();try{
  const file=await f.register(),p=await f.preview(file),c1=await f.issue(p,[8]),c2=await f.issue(p,[8]);
  await f.confirm(c1);await assert.rejects(f.confirm(c2));assert.deepEqual(f.counts(),[1,1]);
  const newFile=await f.register(priceRows(f.now(),"130.25")),p2=await f.preview(newFile),c3=await f.issue(p2,[8,9]);
  // SQL receives fresh approved plan, but the SECOND row's variant changes before
  // atomic receipt; rollback must include first row and receipt.
  f.setHook(()=>{f.run("UPDATE supplier_products SET supplier_reference='TEMP' WHERE product_id='p2'");f.run("UPDATE supplier_products SET supplier_reference='MODEL' WHERE product_id='p2'")});
  await assert.rejects(f.confirm(c3));f.setHook(null);await assert.rejects(f.confirm(c3));
  assert.deepEqual(f.counts(),[1,1]);assert.equal(f.get("SELECT price FROM supplier_price_effective_today").price,"123.456789");
  const p3=await f.preview(newFile);assert.equal(p3.rows[1].status,"review");
  await f.confirm(await f.issue(p3,[8]));assert.equal(f.get("SELECT price FROM supplier_price_effective_today WHERE binding_id='b1'").price,"130.25");
  f.run("INSERT INTO supplier_price_source_revocations(supplier_id,source_sha256,actor_id,reason) VALUES('s',?,'a','Synthetic')",newFile.source_sha256);assert.equal(f.get("SELECT price FROM supplier_price_effective_today WHERE binding_id='b1'"),undefined);
  assert.deepEqual(f.counts(),[2,2]);
 }finally{f.db.close()}
});
test("bound selection, persisted row drift, source expiry and no implicit old price after new scheduled expires",async()=>{
 const f=await setup();try{
  const old=await f.register(priceRows(f.now(),"100",day(f.now(),-1),day(f.now(),30)));
  const p=await f.preview(old);await assert.rejects(f.issue(p,Array.from({length:101},(_,i)=>i+8)));
  const c=await f.issue(p,[8]),hash=await priceChallengeHash(c.challenge_id);
  const originalGet=f.sqlStore.get;
  f.sqlStore.get=async id=>({...await originalGet(id),preview_sha256:"f".repeat(64)});
  await assert.rejects(f.confirm(c));f.sqlStore.get=originalGet;assert.equal(f.get("SELECT count(*) n FROM supplier_price_approval_receipts").n,0);
  assert.ok(await f.sqlStore.get(hash));
  await f.confirm(await f.issue(p,[8]));
  const scheduled=await f.register(priceRows(f.now(),"200",day(f.now(),2),day(f.now(),3)));
  await f.confirm(await f.issue(await f.preview(scheduled),[8]));
  assert.equal(f.get("SELECT price FROM supplier_price_effective_today WHERE binding_id='b1'").price,"100");
  f.advance(2*86400000);assert.equal(f.get("SELECT price FROM supplier_price_effective_today WHERE binding_id='b1'").price,"200");
  f.advance(2*86400000);assert.equal(f.get("SELECT price FROM supplier_price_effective_today WHERE binding_id='b1'"),undefined);
  assert.deepEqual(f.counts(),[2,2]);
 }finally{f.db.close()}
});
test("private source loader rejects overflow, unauthorized metadata, midread revocation and timeout",async()=>{
 const bytes=new Uint8Array([1,2,3]),source_sha256=await sha(bytes),actor={id:"a",active:true};
 const meta={supplier_id:"s",source_sha256,object_version:"v1",byte_count:3,authorized:true,current:true,private:true,immutable:true,revoked:false};
 const stream=chunks=>new ReadableStream({start(c){for(const x of chunks)c.enqueue(x);c.close()}});
 for(const [m,after,chunks] of [[{...meta,authorized:false},meta,[bytes]],[{...meta,byte_count:4},meta,[bytes]],[meta,meta,[new Uint8Array(4)]],[meta,meta,[new Uint8Array(2)]],[meta,meta,[new Uint8Array(3)]],[meta,{...meta,revoked:true},[bytes]]]){
  let calls=0;const load=privatePriceSourceLoader({limit:3,lookupAuthorizedCurrent:async()=>calls++?after:m,openImmutablePrivateObject:async()=>({object_version:"v1",byte_count:3,stream:stream(chunks)})});
  await assert.rejects(load(actor,"s",source_sha256));
 }
 const timed=privatePriceSourceLoader({timeoutMs:15,lookupAuthorizedCurrent:async()=>meta,openImmutablePrivateObject:async()=>({object_version:"v1",byte_count:3,stream:new ReadableStream({})})});
 await assert.rejects(timed(actor,"s",source_sha256),/PRICE_SOURCE_TIMEOUT/);
});
