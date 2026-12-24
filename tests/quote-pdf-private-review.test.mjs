import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {privatePdfReviewBridge} from '../worker/quote-pdf-private-review.js';
import {createLocalPdfRenderer} from '../scripts/quote-pdf-local-renderer.mjs';
import {validatePagePng} from '../worker/quote-pdf-page-image.js';
import {createLocalPdfExtractor} from '../scripts/quote-pdf-local-extractor.mjs';

const projectId='synthetic-project',actor={id:'synthetic-reviewer',projectId,status:'active',roles:['procurement'],accessEpoch:3};
const sha=b=>createHash('sha256').update(b).digest('hex');
const dir=mkdtempSync(join(tmpdir(),'werkar-pdf-private-fixture-'));
function pdf(name,pages){
 const file=join(dir,name+'.pdf');
 execFileSync('python',['-c',`import json,sys
from reportlab.pdfgen import canvas
c=canvas.Canvas(sys.argv[1],pagesize=(850,650))
for page in json.loads(sys.argv[2]):
    c.setFont('Courier',10)
    for i,line in enumerate(page): c.drawString(30,600-i*20,line)
    c.showPage()
c.save()
`,file,JSON.stringify(pages)]);
 return new Uint8Array(readFileSync(file))
}
const rfqBytes=pdf('request',[['Item #: 86','SAMPLE OPENING','Quantity: 3','Frame Dimensions:','W: 21 x H: 36 inch']]);
const offerBytes=pdf('offer',[['Currency EUR','Delivery term DAP','SYSTEM    SCOPE    QTY (pcs)    AREA (m²)    ALUMINIUM RATE (EUR/m²)    AMOUNT (EUR)','SYSTEM X     Ready-made units -     2     4.25     31.50     80.10     702.00','TOTAL     2     4.25     31.50     702.00'],['Poz: 086, SAMPLE','Adt: 2','100 700 900']]);
function fixture(options={}){
 const request={projectId,rfq:{documentId:'document-r',revision:1,sha256:sha(rfqBytes),layout:'item-block',selection:{pages:[1]}},offer:{documentId:'document-o',revision:1,sha256:sha(offerBytes),layout:'drawing-system',selection:{summaryPages:[1],drawingPages:[2]},supplierId:'test-supplier',quotationId:'test-quote'}};
 const bytes=new Map([[request.rfq.documentId,rfqBytes],[request.offer.documentId,offerBytes]]),regs=new Map();
 for(const [kind,ref] of [['rfq',request.rfq],['supplier-quote',request.offer]])regs.set(ref.documentId,{...ref,kind,projectId,actorId:actor.id,accessEpoch:actor.accessEpoch,authorized:true,private:true,immutable:true,current:true,revoked:false,status:'available',supplierId:ref.supplierId??null,quotationId:ref.quotationId??null,mime:'application/pdf',objectVersion:'v1-'+ref.documentId,registryEpoch:1,byteLength:bytes.get(ref.documentId).length});
 const seen=[],local=createLocalPdfExtractor(),renderer=createLocalPdfRenderer();
 const bridge=privatePdfReviewBridge({
  lookupAuthorizedCurrent:async(a,r,s)=>{seen.push('lookup:'+r.documentId);assert.equal(a.projectId,projectId);assert.equal(s.aborted,false);return options.lookup?options.lookup(regs,r,seen):structuredClone(regs.get(r.documentId))},
  openImmutablePrivateObject:async(a,m,s)=>{
   seen.push('open:'+m.documentId);
   assert.equal(m.objectVersion,regs.get(m.documentId).objectVersion);
   const data=bytes.get(m.documentId);
   if(options.open)return options.open(data,m,s);
   return {objectVersion:m.objectVersion,byteLength:m.byteLength,stream:new ReadableStream({start(c){c.enqueue(data.slice(0,128));c.enqueue(data.slice(128));c.close()}})}
  },
  extractTrusted:async(b,order,signal)=>{seen.push('extract:'+order);if(options.extract)return options.extract(b,order,signal,regs,local);return local(b,order,signal)},
  renderTrusted:async(b,page,signal)=>{seen.push('render:'+page);if(options.render)return options.render(b,page,signal,regs,renderer);return renderer(b,page,signal)},
  ...(options.timeoutMs?{timeoutMs:options.timeoutMs}:{})
 });
 return {bridge,request,regs,seen}
}
test('real synthetic PDFs through trusted native adapter, explicit review bound to immutable sources',async()=>{
 const f=fixture(),p=await f.bridge.preview(actor,f.request);
 assert.equal(p.preview.rfq.quantityCandidate,3);assert.equal(p.preview.offer.quantityCandidate,2);
 assert.equal(p.preview.offer.systemTotals.length,1);assert.equal(p.priceComparable,false);
 assert.equal(p.preview.rfq.rows[0].sources[0].sha256,f.request.rfq.sha256);
 assert.equal(p.preview.offer.rows[0].widthMm,null);assert.equal(p.preview.offer.rows[0].lineTotal,null);
 assert.equal(p.review,null);assert.equal(p.preview.referenceHints.length,1);
 const decision={expectedBindingSha256:p.bindingSha256,previewSha256:p.preview.previewSha256,links:[{rfqPositions:['86'],offerPositions:['86'],mode:'supply',reviewNote:'synthetic matching reference'}]};
 const r=await f.bridge.review(actor,f.request,decision);
 assert.equal(r.bindingSha256,p.bindingSha256);assert.ok(r.review.links[0].blockers.includes('quantity-mismatch'));assert.equal(r.review.priceComparable,false);
 assert.equal(f.seen.filter(x=>x.startsWith('extract:')).length,4);
 // Same bytes with newer source registry epoch invalidates the prior user review.
 f.regs.get('document-r').registryEpoch++;
 await assert.rejects(()=>f.bridge.review(actor,f.request,decision),/PDF_PRIVATE_STALE_BINDING/);
});
test('cross-project role, supplier and source revision restrictions; no injected evidence',async()=>{
 const f=fixture();
 await assert.rejects(()=>f.bridge.preview({...actor,roles:['finance']},f.request),/ACTOR_FORBIDDEN/);
 await assert.rejects(()=>f.bridge.preview({...actor,projectId:'foreign'},f.request),/ACTOR_FORBIDDEN/);
 const b=structuredClone(f.request);b.offer.evidence={schema:'fake'};
 await assert.rejects(()=>f.bridge.preview(actor,b),/SOURCE_SELECTION/);
 const c=structuredClone(f.request);c.offer.supplierId='other';
 await assert.rejects(()=>f.bridge.preview(actor,c),/METADATA_REJECTED/);
 const d=structuredClone(f.request);d.rfq.revision=2;
 await assert.rejects(()=>f.bridge.preview(actor,d),/METADATA_REJECTED/);
 assert.equal(f.seen.some(x=>x==='open:document-o'),false)
});
test('reject different bytes, short stream, wrong object version and forged extractor echo',async()=>{
 const changed=fixture({open:(data,m)=>({objectVersion:m.objectVersion,byteLength:m.byteLength,stream:new ReadableStream({start(c){const b=data.slice();b[b.length-9]^=1;c.enqueue(b);c.close()}})})});
 await assert.rejects(()=>changed.bridge.preview(actor,changed.request),/DIGEST_MISMATCH/);assert.equal(changed.seen.some(x=>x.startsWith('extract:')),false);
 const short=fixture({open:(data,m)=>({objectVersion:m.objectVersion,byteLength:m.byteLength,stream:new ReadableStream({start(c){c.enqueue(data.slice(0,5));c.close()}})})});
 await assert.rejects(()=>short.bridge.preview(actor,short.request),/BYTES_INVALID/);
 const version=fixture({open:(data,m)=>({objectVersion:'other',byteLength:m.byteLength,stream:new ReadableStream({start(c){c.close()}})})});
 await assert.rejects(()=>version.bridge.preview(actor,version.request),/OBJECT_MISMATCH/);
 const badExtractor=fixture({extract:async(b,o,s,regs,local)=>({...await local(b,o,s),sha256:'f'.repeat(64)})});
 await assert.rejects(()=>badExtractor.bridge.preview(actor,badExtractor.request),/EXTRACTION_MISMATCH/)
});
test('revocation or version change during extraction and first source change during second extraction hold the pair',async()=>{
 const f=fixture({extract:async(b,o,s,regs,local)=>{
  const result=await local(b,o,s);regs.get('document-r').revoked=true;return result}});
 await assert.rejects(()=>f.bridge.preview(actor,f.request),/METADATA_REJECTED/);
 const g=fixture({extract:async(b,o,s,regs,local)=>{
  const result=await local(b,o,s);if(o==='layout')regs.get('document-r').registryEpoch++;return result}});
 await assert.rejects(()=>g.bridge.preview(actor,g.request),/SOURCE_CHANGED/);
 const h=fixture();h.regs.get('document-r').accessEpoch++;
 await assert.rejects(()=>h.bridge.preview(actor,h.request),/METADATA_REJECTED/);
});
test('bounded stream timeout aborts and cancels private reader; no extraction on incomplete data',async()=>{
 let cancelled=false,aborted=false;
 const f=fixture({timeoutMs:25,open:(data,m,s)=>{s.addEventListener('abort',()=>{aborted=true});return {objectVersion:m.objectVersion,byteLength:m.byteLength,stream:new ReadableStream({pull(){return new Promise(()=>{})},cancel(){cancelled=true}})}}});
 await assert.rejects(()=>f.bridge.preview(actor,f.request),/TIMEOUT/);
 await new Promise(r=>setTimeout(r,5));assert.equal(aborted,true);assert.equal(cancelled,true);assert.equal(f.seen.some(x=>x.startsWith('extract:')),false)
});
test('bound private page raster, selected page only, stale binding rejected before renderer',async()=>{
 const f=fixture(),p=await f.bridge.preview(actor,f.request);
 const req={side:'offer',page:2,expectedBindingSha256:p.bindingSha256};
 const img=await f.bridge.page(actor,f.request,req);
 assert.equal(img.schema,'werkar-private-pdf-page-v1');assert.equal(img.page,2);assert.equal(img.side,'offer');assert.deepEqual(validatePagePng(img.png),{width:img.width,height:img.height});
 assert.ok(img.png.length>100);assert.equal(f.seen.filter(x=>x.startsWith('render:')).length,1);
 await assert.rejects(()=>f.bridge.page(actor,f.request,{...req,page:3}),/PAGE_NOT_SELECTED/);
 await assert.rejects(()=>f.bridge.page(actor,f.request,{...req,expectedBindingSha256:'0'.repeat(64)}),/STALE_BINDING/);
 assert.equal(f.seen.filter(x=>x.startsWith('render:')).length,1);
 await assert.rejects(()=>f.bridge.page({...actor,roles:['finance']},f.request,req),/ACTOR_FORBIDDEN/)
});
test('renderer result integrity and other-source revocation/change during raster prevent output',async()=>{
 for(const corrupt of [
  async(b,p,s,regs,r)=>({...await r(b,p,s),page:p+1}),
  async(b,p,s,regs,r)=>({...await r(b,p,s),sha256:'d'.repeat(64)}),
  async(b,p,s,regs,r)=>{const result=await r(b,p,s);result.png=new Uint8Array([...result.png,1]);return result},
  async(b,p,s,regs,r)=>{const result=await r(b,p,s);b[b.length-10]^=1;return result},
  async(b,p,s,regs,r)=>{const result=await r(b,p,s);regs.get('document-r').registryEpoch++;return result},
 ]){const f=fixture({render:corrupt}),p=await f.bridge.preview(actor,f.request);await assert.rejects(()=>f.bridge.page(actor,f.request,{side:'offer',page:2,expectedBindingSha256:p.bindingSha256}),/PAGE_RENDER_MISMATCH|PAGE_PNG|DIGEST_MISMATCH|SOURCE_CHANGED/)}
});
test('native renderer enforces selected valid page and cancellation',async()=>{
 const render=createLocalPdfRenderer(),img=await render(rfqBytes,1);assert.equal(img.sha256,sha(rfqBytes));assert.ok(img.width<=2400&&img.height<=2400);
 await assert.rejects(()=>render(rfqBytes,2),/RENDER_FAILED/);const c=new AbortController();c.abort();await assert.rejects(()=>render(rfqBytes,1,c.signal),/RENDER_INPUT/)
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
