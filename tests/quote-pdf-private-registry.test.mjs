import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {pendingPdfRegistryReader} from '../worker/quote-pdf-private-registry.js';
import {privatePdfReviewBridge} from '../worker/quote-pdf-private-review.js';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rfqBytes=new TextEncoder().encode('%PDF-synthetic-request-identity'),offerBytes=new TextEncoder().encode('%PDF-synthetic-offer-identity');
const H=sha(rfqBytes),J=sha(offerBytes);
function fixture(recursive=false){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON; PRAGMA recursive_triggers='+Number(recursive));
 for(const p of readdirSync('database').filter(p=>p.endsWith('.sql')).sort())db.exec(readFileSync('database/'+p,'utf8'));
 db.exec(readFileSync('docs/product-supply/pending-migrations/0031_private_quote_pdf_registry.sql','utf8'));
 for(const p of ['P','OTHER'])db.prepare("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES(?,?,?,'CA','Sample','other','CAD','Synthetic','active')").run(p,p,p);
 for(const [u,r] of [['ADMIN','administrator'],['BUYER','procurement'],['LOOK','project_manager'],['FIN','finance']]){
  db.prepare("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'active')").run(u,u,u);
  db.prepare('INSERT INTO management_user_roles VALUES(?,?)').run(u,r)
 }
 for(const s of ['S','T'])db.prepare("INSERT INTO suppliers(id,name,country_code,city) VALUES(?,?,'CA','Sample')").run(s,s);
 for(const [q,p,s] of [['Q','P','S'],['WRONG-P','OTHER','S'],['WRONG-S','P','T']])db.prepare("INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place) VALUES(?,?,?,?, '2026-01-01','CAD','DAP','Sample')").run(q,p,s,q);
 const grant=(u,p='P',action='grant',by='ADMIN')=>db.prepare('INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES(?,?,?,?,?)').run(p,u,by,action,'synthetic test');
 const doc=(docId,p,k,s,by)=>db.prepare('INSERT INTO pdf_source_documents(document_id,project_id,kind,supplier_id,created_by) VALUES(?,?,?,?,?)').run(docId,p,k,s,by);
 const rev=(d,n,q,h,key,by='BUYER',bytes=rfqBytes.length)=>db.prepare('INSERT INTO pdf_source_revisions(document_id,revision,quotation_id,object_version,object_key,storage_version,sha256,byte_length,mime,registered_by) VALUES(?,?,?,?,?,?,?,?,?,?)').run(d,n,q,'handle-'+key,'quote-pdf/'+key,'storage-'+key,h,bytes,'application/pdf',by);
 const revoke=(d,n,by='BUYER')=>db.prepare('INSERT INTO pdf_source_revocations(document_id,revision,actor_id,reason) VALUES(?,?,?,?)').run(d,n,by,'synthetic reason');
 const objects=new Map([['quote-pdf/r1',rfqBytes],['quote-pdf/o1',offerBytes],['quote-pdf/r2',rfqBytes]]);const opened=[];
 const reader=pendingPdfRegistryReader({db:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args)||null}}}}},openPrivateVersion:async(obj,signal)=>{
  opened.push(obj);const bytes=objects.get(obj.objectKey);if(!bytes)throw Error('fixture object missing');
  return {storageVersion:obj.storageVersion,byteLength:bytes.length,stream:new ReadableStream({start(c){c.enqueue(bytes);c.close()}})}
 }});
 return {db,grant,doc,rev,revoke,reader,opened}
}
function setup(recursive=false){
 const f=fixture(recursive);f.grant('BUYER');f.doc('R','P','rfq',null,'BUYER');f.doc('O','P','supplier-quote','S','BUYER');
 f.rev('R',1,null,H,'r1');f.rev('O',1,'Q',J,'o1','BUYER',offerBytes.length);return f
}
const refR={documentId:'R',kind:'rfq',revision:1,sha256:H,supplierId:null,quotationId:null};
const refO={documentId:'O',kind:'supplier-quote',revision:1,sha256:J,supplierId:'S',quotationId:'Q'};
test('explicit membership and active role; administrator not implicitly authorized',async()=>{
 const f=fixture();try{
 assert.equal(await f.reader.getActor('ADMIN','P'),null);
 assert.throws(()=>f.doc('R','P','rfq',null,'ADMIN'));
 assert.throws(()=>f.grant('FIN'));assert.throws(()=>f.grant('LOOK','P','grant','BUYER'));
 f.grant('BUYER');const a=await f.reader.getActor('BUYER','P');assert.ok(a.accessEpoch>0);assert.deepEqual(a.roles,['procurement']);
 assert.equal(await f.reader.getActor('BUYER','OTHER'),null);
 f.doc('R','P','rfq',null,'BUYER');f.rev('R',1,null,H,'r1');
 const m=await f.reader.lookupAuthorizedCurrent(a,refR);assert.equal(m.sha256,H);assert.equal(m.object_key,undefined);assert.equal(m.storage_version,undefined);
 assert.equal(await f.reader.lookupAuthorizedCurrent(a,{...refR,sha256:J}),null);
 assert.equal(await f.reader.lookupAuthorizedCurrent({...a,projectId:'OTHER'},refR),null);
 const opened=await f.reader.openImmutablePrivateObject(a,m);assert.equal(opened.objectVersion,m.objectVersion);assert.equal(f.opened[0].objectKey,'quote-pdf/r1');assert.equal(opened.storageVersion,undefined);
 await assert.rejects(()=>f.reader.openImmutablePrivateObject(a,{...m,objectVersion:'wrong'}),/CHANGED_BEFORE_OPEN/);
 }finally{f.db.close()}
});
test('append-only immutable history, supplier and quote identity, revocation does not fall back',async()=>{
 for(const recursive of [false,true]){
 const f=setup(recursive);try{
  assert.throws(()=>f.rev('O',2,'WRONG-P',J,'bad1','BUYER',offerBytes.length));
  assert.throws(()=>f.rev('O',2,'WRONG-S',J,'bad2','BUYER',offerBytes.length));
  assert.throws(()=>f.rev('O',2,null,J,'bad3','BUYER',offerBytes.length));
  assert.throws(()=>f.rev('R',2,'Q',H,'bad4'));
  assert.throws(()=>f.rev('R',3,null,H,'bad5'));
  assert.throws(()=>f.rev('R',2,null,H,'r1'));
  assert.throws(()=>f.db.exec("UPDATE pdf_source_revisions SET sha256='bad' WHERE document_id='R'"));
  assert.throws(()=>f.db.exec("DELETE FROM pdf_source_documents WHERE document_id='R'"));
  assert.throws(()=>f.db.exec("INSERT OR REPLACE INTO pdf_source_documents(document_id,project_id,kind,created_by) VALUES('R','P','rfq','BUYER')"));
  f.rev('R',2,null,H,'r2');const a=await f.reader.getActor('BUYER','P');
  assert.equal(await f.reader.lookupAuthorizedCurrent(a,refR),null);
  assert.ok(await f.reader.lookupAuthorizedCurrent(a,{...refR,revision:2}));
  f.revoke('R',2);assert.equal(await f.reader.lookupAuthorizedCurrent(a,{...refR,revision:2}),null);
  assert.equal(await f.reader.lookupAuthorizedCurrent(a,refR),null);
  assert.throws(()=>f.revoke('R',2));assert.throws(()=>f.db.exec("DELETE FROM pdf_source_revocations WHERE document_id='R'"));
  assert.throws(()=>f.db.exec("INSERT OR REPLACE INTO pdf_source_revocations(document_id,revision,actor_id,reason) VALUES('R',2,'BUYER','replace')"));
  assert.equal(f.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{f.db.close()}}
});
test('membership, role, user and project change-back increment scoped access epoch',async()=>{
 const f=setup();try{
 let a=await f.reader.getActor('BUYER','P');
 const before=a.accessEpoch;
 f.grant('BUYER','P','revoke');assert.equal(await f.reader.getActor('BUYER','P'),null);f.grant('BUYER');
 assert.equal(await f.reader.lookupAuthorizedCurrent(a,refR),null);a=await f.reader.getActor('BUYER','P');assert.ok(a.accessEpoch>before);
 const b=a;
 f.db.exec("DELETE FROM management_user_roles WHERE user_id='BUYER' AND role='procurement'");assert.equal(await f.reader.getActor('BUYER','P'),null);
 f.db.exec("INSERT INTO management_user_roles VALUES('BUYER','procurement')");a=await f.reader.getActor('BUYER','P');assert.ok(a.accessEpoch>b.accessEpoch);
 const c=a;
 f.db.exec("UPDATE management_users SET status='disabled' WHERE id='BUYER'; UPDATE management_users SET status='active' WHERE id='BUYER'");a=await f.reader.getActor('BUYER','P');assert.ok(a.accessEpoch>c.accessEpoch);
 const d=a;
 f.db.exec("UPDATE projects SET status='archived' WHERE id='P'");assert.equal(await f.reader.getActor('BUYER','P'),null);
 f.db.exec("UPDATE projects SET status='active' WHERE id='P'");a=await f.reader.getActor('BUYER','P');assert.ok(a.accessEpoch>d.accessEpoch);
 const e=a;
 f.db.exec("UPDATE projects SET name='unrelated' WHERE id='OTHER'");assert.equal((await f.reader.getActor('BUYER','P')).accessEpoch,e.accessEpoch);
 assert.throws(()=>f.db.exec("DELETE FROM pdf_authorization_epochs"));
 assert.throws(()=>f.db.exec("INSERT OR REPLACE INTO pdf_project_membership_events(event_id,project_id,user_id,actor_id,action,reason) VALUES(1,'P','BUYER','ADMIN','revoke','replace')"));
 }finally{f.db.close()}
});
test('quotation change-back invalidates source epoch; wrong project/source identity cannot open',async()=>{
 const f=setup();try{
 const a=await f.reader.getActor('BUYER','P'),before=await f.reader.lookupAuthorizedCurrent(a,refO);
 f.db.exec("UPDATE quotations SET project_id='OTHER' WHERE id='Q'");
 assert.equal(await f.reader.lookupAuthorizedCurrent(a,refO),null);
 f.db.exec("UPDATE quotations SET project_id='P' WHERE id='Q'");
 const after=await f.reader.lookupAuthorizedCurrent(a,refO);assert.ok(after.registryEpoch>before.registryEpoch);
 await assert.rejects(()=>f.reader.openImmutablePrivateObject(a,before),/CHANGED_BEFORE_OPEN/);
 assert.equal(await f.reader.lookupAuthorizedCurrent(a,{...refO,supplierId:'T'}),null);
 }finally{f.db.close()}
});
test('pending SQLite lookup + P4E private binding; no real DB, no fallback after revoke',async()=>{
 const f=setup();try{
 const a=await f.reader.getActor('BUYER','P');
 // This test exercises registry integration using synthetic extracted evidence.
 // P4E native subprocess is independently covered by actual generated PDFs.
 const evidence=(bytes,order,pages)=>({schema:'werkar-native-pdf-evidence-v1',sha256:sha(bytes),byteLength:bytes.length,extractionOrder:order,pages:pages.map((lines,i)=>({page:i+1,status:'native-text',lines:lines.map((text,j)=>({line:j+1,text}))}))});
 const bridge=privatePdfReviewBridge({...f.reader,extractTrusted:async(bytes,order)=>order==='object-order'?evidence(bytes,order,[['Item #: 17','SAMPLE','Quantity: 3','Frame Dimensions:','W: 14 x H: 35 inch']]):evidence(bytes,order,[['Currency CAD','Delivery term DAP','SYSTEM SCOPE QTY (pcs) AREA (m²) ALUMINIUM RATE (CAD/m²) AMOUNT (CAD)','SYS   Ready-made units -   2  2.50  3.50  4.50  38.00','TOTAL 2 2.50 3.50 38.00'],['Poz: 017, SAMPLE','Adt: 2']])});
 const req={projectId:'P',rfq:{documentId:'R',revision:1,sha256:H,layout:'item-block',selection:{pages:[1]}},offer:{documentId:'O',revision:1,sha256:J,layout:'drawing-system',selection:{summaryPages:[1],drawingPages:[2]},supplierId:'S',quotationId:'Q'}};
 const p=await bridge.preview(a,req);assert.equal(p.preview.rfq.quantityCandidate,3);assert.equal(p.preview.offer.quantityCandidate,2);assert.equal(p.priceComparable,false);
 const decision={expectedBindingSha256:p.bindingSha256,previewSha256:p.preview.previewSha256,links:[{rfqPositions:['17'],offerPositions:['17'],mode:'supply',reviewNote:'synthetic link'}]};
 const r=await bridge.review(a,req,decision);assert.ok(r.review.links[0].blockers.includes('quantity-mismatch'));
 f.revoke('O',1);await assert.rejects(()=>bridge.review(a,req,decision),/METADATA_REJECTED/);
 }finally{f.db.close()}
});
