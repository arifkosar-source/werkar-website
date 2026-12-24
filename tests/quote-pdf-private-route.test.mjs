import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {pendingPdfRegistryReader} from '../worker/quote-pdf-private-registry.js';
import {pendingPdfUploadRegistry} from '../worker/quote-pdf-upload-registry.js';
import {privatePdfUpload} from '../worker/quote-pdf-private-upload.js';
import {privatePdfReviewBridge} from '../worker/quote-pdf-private-review.js';
import {privatePdfRoutes} from '../worker/quote-pdf-private-route.js';
import {createLocalPdfExtractor} from '../scripts/quote-pdf-local-extractor.mjs';
const dir=mkdtempSync(join(tmpdir(),'werkar-p4h-'));
const lines=[['Item #: 71','SAMPLE ROOM','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],
 ['Width Height','W/mm H/mm QTY',"In'' In''",'Currency CAD','Trade Term DAP','52 12.5 33.0 318 838 Some configuration 0.45 2 set 0.25 m² 0.50 ㎡ $82.50','Qty. 2 0.5 ㎡ $82.50']];
// PyMuPDF object order for request, Poppler layout for vendor. Embed a font
// supporting the area glyphs instead of allowing ReportLab font substitution.
execFileSync('python',['-c',`import json,sys
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont('Fixture','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
for i,ls in enumerate(json.loads(sys.argv[2])):
 c=canvas.Canvas(sys.argv[1]+'/'+str(i)+'.pdf')
 c.setFont('Fixture',9)
 for j,line in enumerate(ls): c.drawString(30,780-j*18,line.replace('㎡','m²'))
 c.save()
`,dir,JSON.stringify(lines)]);
const sources=[0,1].map(i=>{const bytes=readFileSync(join(dir,i+'.pdf'));return {bytes,sha256:createHash('sha256').update(bytes).digest('hex')}});
async function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
 for(const p of readdirSync('database').filter(p=>p.endsWith('.sql')).sort())sql.exec(readFileSync('database/'+p,'utf8'));
 for(const p of ['0031_private_quote_pdf_registry.sql','0032_private_quote_pdf_upload_receipts.sql'])sql.exec(readFileSync('docs/product-supply/pending-migrations/'+p,'utf8'));
 sql.exec("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES('P','P','Synthetic','CA','Sample','other','CAD','Sample','active'),('Q','Q','Other','CA','Sample','other','CAD','Sample','active');"+
 "INSERT INTO suppliers(id,name,country_code,city,status) VALUES('S','Synthetic','CA','Sample','approved');"+
 "INSERT INTO management_users(id,identity_subject,display_name,status) VALUES('A','A','Admin','active'),('B','B','Buyer','active'),('C','C','Other','active');"+
 "INSERT INTO management_user_roles VALUES('A','administrator'),('B','procurement'),('C','procurement');"+
 "INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','grant','fixture'),('Q','C','A','grant','fixture');");
 const db={prepare(q){const s=sql.prepare(q);return {bind(...a){return {first:async()=>s.get(...a)||null,run:async()=>s.run(...a)}}}}};
 const objects=new Map(),native=createLocalPdfExtractor();
 const open=async o=>{const v=objects.get(o.objectKey);if(!v)return null;return {private:true,immutable:true,storageVersion:v.version,byteLength:v.bytes.length,stream:new ReadableStream({start(c){c.enqueue(v.bytes.slice());c.close()}})}};
 const reader=pendingPdfRegistryReader({db,openPrivateVersion:open});
 const upload=privatePdfUpload({getActor:reader.getActor,registry:pendingPdfUploadRegistry(db),inspectTrusted:native,openPrivateVersion:open,putPrivateIfAbsent:async o=>{
  if(objects.has(o.objectKey))throw Error('already exists');
  const version='fixture-'+o.objectVersion;objects.set(o.objectKey,{version,bytes:o.bytes.slice()});
  return {created:true,conditional:true,private:true,immutable:true,storageVersion:version,objectKey:o.objectKey,byteLength:o.bytes.length}
 }});
 const bridge=privatePdfReviewBridge({...reader,extractTrusted:native});
 let routes;
 const server=createServer(async (q,s)=>{
  try{
   const req=new Request(origin+q.url,{method:q.method,headers:q.headers,...(/^(GET|HEAD)$/.test(q.method)?{}:{body:Readable.toWeb(q),duplex:'half'})});
   const resp=await routes(req);s.writeHead(resp.status,Object.fromEntries(resp.headers));s.end(Buffer.from(await resp.arrayBuffer()))
  }catch{s.writeHead(500);s.end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 // Fixture-only session map. Production must verify a real signed session;
 // browser-supplied identity headers never stand in for authentication.
 routes=privatePdfRoutes({origin,authenticate:async req=>({'fixture-b':{userId:'B'},'fixture-c':{userId:'C'},'fixture-a':{userId:'A'}}[req.headers.get('authorization')]),getActor:reader.getActor,upload,bridge});
 const request=async (path,body,extras={},type='application/json')=>{
  const payload=type==='application/json'?JSON.stringify(body):body;
  const res=await fetch(origin+'/private-pdf/'+path,{method:'POST',body:payload,headers:{origin,'x-werkar-pdf-request':'1','x-werkar-project':'P',authorization:'fixture-b','content-type':type,...extras}});
  assert.equal(res.headers.get('cache-control'),'no-store, private');assert.equal(res.headers.has('access-control-allow-origin'),false);
  return {status:res.status,value:await res.json()}
 };
 const metadata=(i,changes={})=>({projectId:'P',documentId:i?'O':'R',kind:i?'supplier-quote':'rfq',supplierId:i?'S':null,quotationId:null,expectedRevision:0,expectedRegistryEpoch:0,sha256:sources[i].sha256,byteLength:sources[i].bytes.length,...changes});
 const push=(i,changes={},headers={})=>request('upload',sources[i].bytes,{'x-werkar-pdf-metadata':JSON.stringify(metadata(i,changes)),...headers},'application/pdf');
 const selection={projectId:'P',rfq:{documentId:'R',revision:1,sha256:sources[0].sha256,layout:'item-block',selection:{pages:[1]}},offer:{documentId:'O',revision:1,sha256:sources[1].sha256,layout:'inch-table',selection:{pages:[1]},supplierId:'S'}};
 return {sql,objects,request,push,selection,close:async()=>{await new Promise(r=>server.close(r));sql.close()}}
}
test('loopback HTTP actual native PDFs: upload → registry → preview → explicit link review; receipt and private boundaries',async()=>{
 const f=await fixture();try{
  for(const i of [0,1]){const r=await f.push(i);assert.equal(r.status,201,JSON.stringify(r));assert.equal(r.value.revision,1);assert.equal(r.value.objectKey,undefined)}
  const p=await f.request('preview',{request:f.selection});assert.equal(p.status,200,JSON.stringify(p));assert.equal(p.value.preview.rfq.quantityCandidate,2);assert.equal(p.value.preview.offer.quantityCandidate,2,JSON.stringify(p.value.preview.offer));
  const d={expectedBindingSha256:p.value.bindingSha256,previewSha256:p.value.preview.previewSha256,links:[{rfqPositions:['71'],offerPositions:['52'],mode:'supply',reviewNote:'synthetic source checked'}]};
  const rev=await f.request('review',{request:f.selection,decision:d});assert.equal(rev.status,200,JSON.stringify(rev));assert.equal(rev.value.review.links[0].requestedQty,2);assert.equal(rev.value.review.links[0].technicalMatch,'unconfirmed');assert.equal(rev.value.priceComparable,false);
  assert.ok(!JSON.stringify(rev.value).includes('quote-pdf/'));assert.equal(f.objects.size,2);assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM pdf_upload_receipts').get().n,2);
  assert.equal((await f.push(0)).status,422);assert.equal(f.objects.size,2);
  const head=f.sql.prepare("SELECT registry_epoch FROM pdf_current_private_source WHERE document_id='R'").get();
  const replacement=await f.push(0,{expectedRevision:1,expectedRegistryEpoch:head.registry_epoch});
  assert.equal(replacement.status,201);assert.equal(replacement.value.revision,2);
  assert.equal((await f.request('preview',{request:f.selection})).status,422);
  const next={...f.selection,rfq:{...f.selection.rfq,revision:2}};
  assert.equal((await f.request('review',{request:next,decision:d})).status,422);
  const invalid=await f.request('review',{request:next,decision:{...d,expectedBindingSha256:'0'.repeat(64)}});assert.equal(invalid.status,422);
  f.sql.exec("INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','revoke','fixture')");
  assert.equal((await f.request('review',{request:f.selection,decision:d})).status,403);
 }finally{await f.close()}
});
test('loopback HTTP fails closed for origin/session/project/type, metadata and browser evidence injection',async()=>{
 const f=await fixture();try{
  assert.equal((await f.push(0,{}, {origin:'https://other.invalid'})).status,403);
  assert.equal((await f.push(0,{}, {'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await f.push(0,{}, {authorization:'bogus','x-user-id':'B'})).status,401);
  assert.equal((await f.push(0,{}, {authorization:'fixture-c'})).status,403);
  assert.equal((await f.push(0,{}, {authorization:'fixture-a'})).status,403);
  assert.equal((await f.push(0,{projectId:'Q'})).status,400);
  assert.equal((await f.push(0,{byteLength:5})).status,400);
  assert.equal((await f.push(0,{objectKey:'unsafe'})).status,400);
  assert.equal((await f.push(0,{sha256:'0'.repeat(64)})).status,422);
  assert.equal((await f.request('upload',{})).status,415);
  assert.equal((await f.request('preview',{request:f.selection,evidence:{}})).status,400);
  assert.equal((await f.request('preview',{request:{...f.selection,rfq:{...f.selection.rfq,evidence:{}}}})).status,422);
  assert.equal(f.objects.size,0);
 }finally{await f.close()}
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
