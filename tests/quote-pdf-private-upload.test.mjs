import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pendingPdfRegistryReader} from '../worker/quote-pdf-private-registry.js';
import {pendingPdfUploadRegistry} from '../worker/quote-pdf-upload-registry.js';
import {privatePdfUpload} from '../worker/quote-pdf-private-upload.js';
import {createLocalPdfExtractor} from '../scripts/quote-pdf-local-extractor.mjs';
const dir=mkdtempSync(join(tmpdir(),'werkar-p4g-fixture-'));
const file=join(dir,'sample.pdf');
execFileSync('python',['-c',`from reportlab.pdfgen import canvas
import sys
c=canvas.Canvas(sys.argv[1]);c.drawString(35,750,'Item #: 73');c.drawString(35,730,'SAMPLE');c.drawString(35,710,'Quantity: 2');c.drawString(35,690,'Frame Dimensions:');c.drawString(35,670,'W: 16 x H: 28 inch');c.save()`,file]);
const pdf=new Uint8Array(readFileSync(file)),digest=createHash('sha256').update(pdf).digest('hex');
const input=()=>new ReadableStream({start(c){c.enqueue(pdf.slice(0,100));c.enqueue(pdf.slice(100));c.close()}});
function fixture(options={}){
 const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON; PRAGMA recursive_triggers='+Number(options.recursive===true));
 for(const p of readdirSync('database').filter(p=>p.endsWith('.sql')).sort())sql.exec(readFileSync('database/'+p,'utf8'));
 for(const p of ['0031_private_quote_pdf_registry.sql','0032_private_quote_pdf_upload_receipts.sql'])sql.exec(readFileSync('docs/product-supply/pending-migrations/'+p,'utf8'));
 sql.exec("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES('P','P','Synthetic','CA','Sample','other','CAD','Sample','active');"+
 "INSERT INTO management_users(id,identity_subject,display_name,status) VALUES('A','A','Admin','active'),('B','B','Buyer','active');"+
 "INSERT INTO management_user_roles VALUES('A','administrator'),('B','procurement');"+
 "INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','grant','test');");
 const db={prepare(q){const s=sql.prepare(q);return {bind(...a){return {first:async()=>s.get(...a)||null,run:async()=>s.run(...a)}}}}};
 const objects=new Map(),actions=[];
 const native=createLocalPdfExtractor();
 const open=async(o,signal)=>{
  actions.push('open');const obj=objects.get(o.objectKey);assert.ok(obj);
  if(options.open)return options.open(obj,o,signal);
  return {private:true,immutable:true,storageVersion:obj.storageVersion,byteLength:obj.bytes.length,stream:new ReadableStream({start(c){c.enqueue(obj.bytes.slice());c.close()}})}
 };
 const reader=pendingPdfRegistryReader({db,openPrivateVersion:open}),registry=pendingPdfUploadRegistry(db);
 const operations={...registry,...(options.registry?options.registry(registry,sql):{})};
 const upload=privatePdfUpload({getActor:reader.getActor,registry:operations,inspectTrusted:options.inspect||native,openPrivateVersion:open,
  putPrivateIfAbsent:async(o,s)=>{
   actions.push('put');assert.ok(!objects.has(o.objectKey));const v={storageVersion:'storage-'+o.objectVersion,bytes:o.bytes.slice()};objects.set(o.objectKey,v);
   if(options.afterPut)await options.afterPut(sql,registry,o);
   return {created:true,conditional:true,private:true,immutable:true,storageVersion:v.storageVersion,objectKey:o.objectKey,byteLength:v.bytes.length}
  }});
 const request={projectId:'P',documentId:'D',kind:'rfq',supplierId:null,quotationId:null,expectedRevision:0,expectedRegistryEpoch:0,sha256:digest,byteLength:pdf.length};
 const count=t=>Number(sql.prepare('SELECT COUNT(*) AS n FROM '+t).get().n);
 return {sql,reader,registry,upload,request,objects,actions,count}
}
test('native PDF inspect, immutable conditional put/readback and atomic registration, new exact revision',async()=>{
 const f=fixture();try{
  const a=await f.reader.getActor('B','P'),r=await f.upload(a,f.request,input());
  assert.equal(r.status,'registered-review-only');assert.equal(r.revision,1);assert.equal(r.sha256,digest);assert.equal(r.objectKey,undefined);
  assert.equal(f.count('pdf_source_documents'),1);assert.equal(f.count('pdf_source_revisions'),1);assert.equal(f.count('pdf_upload_receipts'),1);
  const m=await f.reader.lookupAuthorizedCurrent(a,{documentId:'D',kind:'rfq',revision:1,sha256:digest,supplierId:null,quotationId:null});assert.ok(m);
  const next=await f.upload(a,{...f.request,expectedRevision:1,expectedRegistryEpoch:m.registryEpoch},input());
  assert.equal(next.revision,2);assert.equal(f.count('pdf_source_revisions'),2);assert.equal(f.objects.size,2);
  assert.equal(await f.reader.lookupAuthorizedCurrent(a,{documentId:'D',kind:'rfq',revision:1,sha256:digest,supplierId:null,quotationId:null}),null);
  assert.equal(f.sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.deepEqual(f.sql.prepare('PRAGMA foreign_key_check').all(),[])
 }finally{f.sql.close()}
});
test('unauthorized actor, injected object key or wrong digest never puts object',async()=>{
 const f=fixture();try{
  const a=await f.reader.getActor('B','P');
  await assert.rejects(()=>f.upload({...a,roles:['finance']},f.request,input()),/AUTHORITY/);
  await assert.rejects(()=>f.upload(a,{...f.request,objectKey:'public/unsafe'},input()),/REQUEST/);
  await assert.rejects(()=>f.upload(a,{...f.request,sha256:'a'.repeat(64)},input()),/DIGEST_MISMATCH/);
  assert.equal(f.count('pdf_upload_reservations'),0);assert.equal(f.objects.size,0)
 }finally{f.sql.close()}
});
test('post-put corruption or actor revocation abandons, leaves private orphan inaccessible',async()=>{
 const f=fixture({open:(obj,o)=>({storageVersion:obj.storageVersion,private:true,immutable:true,byteLength:obj.bytes.length,stream:new ReadableStream({start(c){const b=obj.bytes.slice();b[b.length-10]^=1;c.enqueue(b);c.close()}})})});
 try{
  const a=await f.reader.getActor('B','P');await assert.rejects(()=>f.upload(a,f.request,input()),/READBACK_DIGEST/);
  assert.equal(f.count('pdf_source_documents'),0);assert.equal(f.count('pdf_source_revisions'),0);assert.equal(f.objects.size,1);
  assert.equal(f.sql.prepare('SELECT outcome FROM pdf_upload_receipts').get().outcome,'abandoned')
 }finally{f.sql.close()}
 const g=fixture({afterPut:sql=>sql.exec("INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','revoke','test')")});
 try{const a=await g.reader.getActor('B','P');await assert.rejects(()=>g.upload(a,g.request,input()),/ACCESS_CHANGED/);assert.equal(g.count('pdf_source_revisions'),0);assert.equal(g.objects.size,1);assert.equal(g.sql.prepare('SELECT outcome FROM pdf_upload_receipts').get().outcome,'abandoned')}finally{g.sql.close()}
});
test('commit-time epoch race rolls back receipt and identity; never abandon after uncertain commit',async()=>{
 const f=fixture({registry:(registry,sql)=>({commit:async(p,v)=>{
  sql.exec("UPDATE management_users SET display_name='Changed' WHERE id='B'");
  return registry.commit(p,v)
 }})});
 try{const a=await f.reader.getActor('B','P'),r=await f.upload(a,f.request,input());assert.equal(r.status,'registration-unverified');assert.equal(f.count('pdf_source_documents'),0);assert.equal(f.count('pdf_source_revisions'),0);assert.equal(f.count('pdf_upload_receipts'),0);assert.equal(f.objects.size,1)}finally{f.sql.close()}
 const g=fixture({registry:registry=>({commit:async(p,v)=>{await registry.commit(p,v);throw Error('lost response')}})});
 try{const a=await g.reader.getActor('B','P'),r=await g.upload(a,g.request,input());assert.equal(r.status,'registered-review-only');assert.equal(g.count('pdf_source_revisions'),1);assert.equal(g.sql.prepare('SELECT outcome FROM pdf_upload_receipts').get().outcome,'committed');assert.equal(g.objects.size,1)}finally{g.sql.close()}
});
test('single-use receipt/replacement, head conflict, atomic reservation and receipt guards',async()=>{
 for(const recursive of [false,true]){
 const f=fixture({recursive});try{
  const a=await f.reader.getActor('B','P'),p={...f.request,uploadId:'U1',actorId:a.id,accessEpoch:a.accessEpoch,objectKey:'quote-pdf/syn-1.pdf',objectVersion:'syn-1'};
  await f.registry.reserve(p);await assert.rejects(()=>f.registry.reserve(p));assert.equal(await f.registry.current(p),true);
  await assert.rejects(()=>f.registry.commit(p,{storageVersion:'s1',sha256:'0'.repeat(64),byteLength:p.byteLength}));
  assert.equal(f.count('pdf_source_documents'),0);assert.equal(f.count('pdf_upload_receipts'),0);
  const p2={...p,uploadId:'U2',objectKey:'quote-pdf/syn-2.pdf',objectVersion:'syn-2'};await f.registry.reserve(p2);
  await f.registry.commit(p,{storageVersion:'s1',sha256:p.sha256,byteLength:p.byteLength});
  assert.equal(await f.registry.current(p2),false);
  await assert.rejects(()=>f.registry.commit(p2,{storageVersion:'s2',sha256:p2.sha256,byteLength:p2.byteLength}));
  await assert.rejects(()=>f.registry.abandon(p));
  assert.throws(()=>f.sql.exec("INSERT OR REPLACE INTO pdf_upload_receipts(upload_id,outcome) VALUES('U1','abandoned')"));
  assert.throws(()=>f.sql.exec("DELETE FROM pdf_upload_receipts"));
  assert.throws(()=>f.sql.exec("UPDATE pdf_upload_reservations SET expected_revision=1 WHERE upload_id='U2'"));
  assert.equal(f.count('pdf_source_documents'),1);assert.equal(f.count('pdf_source_revisions'),1);
 }finally{f.sql.close()}}
});
test('malformed PDF and expired or mismatched storage readback never expose document',async()=>{
 const f=fixture();try{
  const a=await f.reader.getActor('B','P'),bad=new TextEncoder().encode('%PDF-invalid-content'),h=createHash('sha256').update(bad).digest('hex');
  await assert.rejects(()=>f.upload(a,{...f.request,sha256:h,byteLength:bad.length},new ReadableStream({start(c){c.enqueue(bad);c.close()}})),/PDF_LOCAL_EXTRACTION_FAILED/);
  assert.equal(f.objects.size,0);
  const p={...f.request,uploadId:'EXPIRED',actorId:a.id,accessEpoch:a.accessEpoch,objectKey:'quote-pdf/expired.pdf',objectVersion:'expired'};
  await f.registry.reserve(p);
  assert.throws(()=>f.sql.exec("UPDATE pdf_upload_reservations SET expires_at=0"));
  assert.throws(()=>f.sql.prepare("INSERT INTO pdf_upload_reservations SELECT 'OLD',actor_id,project_id,access_epoch,document_id,kind,supplier_id,quotation_id,expected_revision,expected_registry_epoch,'quote-pdf/old.pdf','old',sha256,byte_length,0 FROM pdf_upload_reservations WHERE upload_id='EXPIRED'").run());
 }finally{f.sql.close()}
 const g=fixture({open:(obj,o)=>({storageVersion:'other',private:true,immutable:true,byteLength:obj.bytes.length,stream:new ReadableStream({start(c){c.close()}})})});
 try{const a=await g.reader.getActor('B','P');await assert.rejects(()=>g.upload(a,g.request,input()),/READBACK_VERSION/);assert.equal(g.count('pdf_source_revisions'),0);assert.equal(g.sql.prepare('SELECT outcome FROM pdf_upload_receipts').get().outcome,'abandoned')}finally{g.sql.close()}
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
