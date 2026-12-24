import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {pendingPdfRegistryReader} from '../../worker/quote-pdf-private-registry.js';
import {pendingPdfUploadRegistry} from '../../worker/quote-pdf-upload-registry.js';
import {privatePdfUpload} from '../../worker/quote-pdf-private-upload.js';
import {privatePdfReviewBridge} from '../../worker/quote-pdf-private-review.js';
import {privatePdfRoutes} from '../../worker/quote-pdf-private-route.js';
import {createLocalPdfRenderer} from '../../scripts/quote-pdf-local-renderer.mjs';
import {createLocalPdfExtractor} from '../../scripts/quote-pdf-local-extractor.mjs';
export const dir=mkdtempSync(join(tmpdir(),'werkar-p4h-'));
const lines=[[['Item #: 71','SAMPLE ROOM','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Currency CAD','Base delivery term DAP','Delivery destination: Sample office','Insurance: included','Glass breakage cover: included','Insurance deductible: 0 CAD','Unloading: separately priced','Lead time start: deposit and signed drawings','Lead time end: named destination delivery','Lead time duration: 8 weeks'],['Currency EUR','Delivery term EXW','Named place: Historical location']],
 [['Width Height','W/mm H/mm QTY',"In'' In''",'Currency CAD','Trade Term DAP','52 12.5 33.0 318 838 Some configuration 0.45 2 set 0.25 m² 0.50 ㎡ $82.50','Qty. 2 0.5 ㎡ $82.50'],['Currency CAD','Delivery term DAP','Named place: Sample warehouse','Insurance: excluded','Gross shipment weight: 300 kg','Lead time start: deposit and signed drawings','Lead time end: factory ready','Lead time duration: 8 weeks','Cartons are included in the quoted price.']],
 [['Currency EUR','Delivery term DAP','SYSTEM   SCOPE   QTY (pcs)   AREA (m²)   ALUMINIUM RATE (EUR/m²)   AMOUNT (EUR)','SYSTEM A   Ready-made units -   1   2.50   3.80   7.30   20.00','TOTAL   1   2.50   3.80   20.00'],['Poz: 071, ALPHA','Adt: 1','900 1200'],['Currency EUR','Delivery term EXW','Net profile weight: 100 kg','Lead time end: material procurement','Validity: 7 calendar days']]];
// PyMuPDF object order for request, Poppler layout for vendor. Embed a font
// supporting the area glyphs instead of allowing ReportLab font substitution.
execFileSync('python',['-c',`import json,sys
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont('Fixture','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
for i,pages in enumerate(json.loads(sys.argv[2])):
 c=canvas.Canvas(sys.argv[1]+'/'+str(i)+'.pdf')
 for ls in pages:
  c.setFont('Fixture',9)
  for j,line in enumerate(ls): c.drawString(30,780-j*18,line.replace('㎡','m²'))
  c.showPage()
 c.save()
`,dir,JSON.stringify(lines)]);
const sources=[0,1].map(i=>{const bytes=readFileSync(join(dir,i+'.pdf'));return {bytes,sha256:createHash('sha256').update(bytes).digest('hex')}});
export async function fixture({serve}={}){
 const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
 for(const p of readdirSync('database').filter(p=>p.endsWith('.sql')).sort())sql.exec(readFileSync('database/'+p,'utf8'));
 for(const p of ['0031_private_quote_pdf_registry.sql','0032_private_quote_pdf_upload_receipts.sql'])sql.exec(readFileSync('docs/product-supply/pending-migrations/'+p,'utf8'));
 sql.exec("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES('P','P','Synthetic','CA','Sample','other','CAD','Sample','active'),('Q','Q','Other','CA','Sample','other','CAD','Sample','active');"+
 "INSERT INTO suppliers(id,name,country_code,city,status) VALUES('S','Synthetic','CA','Sample','approved'),('T','Synthetic B','CA','Sample','approved');"+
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
 const bridge=privatePdfReviewBridge({...reader,extractTrusted:native,renderTrusted:createLocalPdfRenderer()});
 let routes;
 const server=createServer(async (q,s)=>{
  try{
   if(serve&&q.method==='GET'&&await serve(q,s))return;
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
  return {status:res.status,value:res.headers.get('content-type')==='image/png'?new Uint8Array(await res.arrayBuffer()):await res.json(),headers:res.headers}
 };
 const metadata=(i,changes={})=>({projectId:'P',documentId:i?'O':'R',kind:i?'supplier-quote':'rfq',supplierId:i?'S':null,quotationId:null,expectedRevision:0,expectedRegistryEpoch:0,sha256:sources[i].sha256,byteLength:sources[i].bytes.length,...changes});
 const push=(i,changes={},headers={})=>request('upload',sources[i].bytes,{'x-werkar-pdf-metadata':JSON.stringify(metadata(i,changes)),...headers},'application/pdf');
 const selection={projectId:'P',rfq:{documentId:'R',revision:1,sha256:sources[0].sha256,layout:'item-block',selection:{pages:[1]}},offer:{documentId:'O',revision:1,sha256:sources[1].sha256,layout:'inch-table',selection:{pages:[1]},supplierId:'S'}};
 return {origin,sql,objects,request,push,selection,close:async()=>{await new Promise(r=>server.close(r));sql.close()}}
}

export function clean(){rmSync(dir,{recursive:true,force:true})}
