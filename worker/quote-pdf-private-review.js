/* P4E private read-only runtime contract. Only a trusted server can supply these
 * adapters, authenticated actor, registry and extractor. No HTTP route or store.
 * Never feed browser-provided extraction text, public URLs or object keys here. */
import {commercialEvidencePage,manualCommercialCandidate,validateCommercialManualRequest} from './quote-pdf-manual-commercial-review.js';
import {validatePagePng} from './quote-pdf-page-image.js';
import {validateEvidence} from './quote-pdf-evidence.js';
import {createPdfMappingPreview,reviewPdfMappings} from './quote-pdf-mapping.js';
const MAX_BYTES=12*1024*1024;
const id=(v,n=80)=>typeof v==='string'&&v.length>0&&v.length<=n&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const boundedEpoch=v=>Number.isSafeInteger(v)&&v>0;
const assert=(ok,code)=>{if(!ok)throw Error(code)};
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
async function sha(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
const enc=new TextEncoder();
const allowedRoles=['administrator','project_manager','procurement'];
function trustedActor(a,projectId){
 assert(a?.status==='active'&&id(a.id)&&a.projectId===projectId&&boundedEpoch(a.accessEpoch)&&Array.isArray(a.roles)&&a.roles.some(r=>allowedRoles.includes(r)),'PDF_ACTOR_FORBIDDEN');
 return Object.freeze({id:a.id,status:'active',projectId,accessEpoch:a.accessEpoch,roles:Object.freeze([...a.roles])})
}
function pages(v){assert(Array.isArray(v)&&v.length>0&&v.length<=80&&new Set(v).size===v.length&&v.every(p=>Number.isInteger(p)&&p>=1&&p<=80),'PDF_PAGE_SELECTION');return Object.freeze([...v])}
function requested(ref,kind){
 assert(keys(ref,['documentId','revision','sha256','layout','selection','supplierId','quotationId'])&&id(ref.documentId)&&boundedEpoch(ref.revision)&&hash(ref.sha256),'PDF_SOURCE_SELECTION');
 let selection,order;
 if(kind==='rfq'){
  assert(ref.layout==='item-block'&&keys(ref.selection,['pages','commercialPages'])&&ref.supplierId===undefined&&ref.quotationId===undefined,'PDF_RFQ_LAYOUT');
  selection={pages:pages(ref.selection.pages)};order='object-order';
 }else{
  assert(id(ref.supplierId)&&(ref.quotationId===undefined||id(ref.quotationId)),'PDF_OFFER_IDENTITY');
  if(ref.layout==='inch-table'&&keys(ref.selection,['pages','commercialPages'])){selection={pages:pages(ref.selection.pages)};order='layout'}
  else if(ref.layout==='drawing-system'&&keys(ref.selection,['drawingPages','summaryPages','commercialPages'])){
   selection={drawingPages:pages(ref.selection.drawingPages),summaryPages:pages(ref.selection.summaryPages)};
   assert(!selection.drawingPages.some(p=>selection.summaryPages.includes(p)),'PDF_PAGE_SELECTION');order='layout';
  }else throw Error('PDF_OFFER_LAYOUT')
 }
 if(ref.selection.commercialPages!==undefined)selection.commercialPages=pages(ref.selection.commercialPages);
 return Object.freeze({documentId:ref.documentId,revision:ref.revision,sha256:ref.sha256,kind,layout:ref.layout,selection:Object.freeze(selection),order,supplierId:ref.supplierId??null,quotationId:ref.quotationId??null})
}
function metadata(m,ref,a,limit){
 assert(m&&m.projectId===a.projectId&&m.actorId===a.id&&m.accessEpoch===a.accessEpoch&&m.authorized===true&&m.private===true&&m.immutable===true&&m.current===true&&m.revoked===false&&m.status==='available'&&m.documentId===ref.documentId&&m.kind===ref.kind&&m.revision===ref.revision&&m.sha256===ref.sha256&&m.supplierId===ref.supplierId&&m.quotationId===ref.quotationId&&m.mime==='application/pdf'&&id(m.objectVersion,200)&&boundedEpoch(m.registryEpoch)&&Number.isSafeInteger(m.byteLength)&&m.byteLength>=5&&m.byteLength<=limit,'PDF_PRIVATE_METADATA_REJECTED');
 // Snapshot exact identity and monotonic authorization/source epochs, not a mutable registry object.
 return Object.freeze({projectId:m.projectId,actorId:m.actorId,accessEpoch:m.accessEpoch,documentId:m.documentId,kind:m.kind,revision:m.revision,sha256:m.sha256,supplierId:m.supplierId,quotationId:m.quotationId,objectVersion:m.objectVersion,registryEpoch:m.registryEpoch,byteLength:m.byteLength})
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function privatePdfReviewBridge({lookupAuthorizedCurrent,openImmutablePrivateObject,extractTrusted,renderTrusted,limit=MAX_BYTES,timeoutMs=90000}={}){
 assert(typeof lookupAuthorizedCurrent==='function'&&typeof openImmutablePrivateObject==='function'&&typeof extractTrusted==='function'&&Number.isSafeInteger(limit)&&limit>=5&&limit<=MAX_BYTES&&Number.isSafeInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=120000,'PDF_PRIVATE_ADAPTER_INVALID');
 async function operation(actor,request,decision,pageRequest,manualRequest){
  assert(keys(request,['projectId','rfq','offer'])&&id(request.projectId),'PDF_PROJECT_REQUIRED');
  const a=trustedActor(actor,request.projectId),rfq=requested(request.rfq,'rfq'),offer=requested(request.offer,'supplier-quote');
  assert(rfq.documentId!==offer.documentId&&rfq.sha256!==offer.sha256,'PDF_SAME_SOURCE');
  if(pageRequest!==undefined){
   assert(typeof renderTrusted==='function'&&keys(pageRequest,['side','page','expectedBindingSha256'])&&['rfq','offer'].includes(pageRequest.side)&&Number.isInteger(pageRequest.page)&&hash(pageRequest.expectedBindingSha256),'PDF_PAGE_SELECTION');
   const chosen=pageRequest.side==='rfq'?rfq:offer;
   assert(Object.values(chosen.selection).some(ps=>ps.includes(pageRequest.page)),'PDF_PAGE_NOT_SELECTED')
  }
  const manualKind=manualRequest!==undefined?validateCommercialManualRequest(manualRequest):null;
  if(manualKind){const chosen=manualRequest.side==='rfq'?rfq:offer;assert(chosen.selection.commercialPages?.includes(manualRequest.page),'PDF_MANUAL_CURRENT_PAGE_REQUIRED')}
  const controller=new AbortController(),signal=controller.signal;
  let timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('PDF_PRIVATE_TIMEOUT'))},timeoutMs)});
  const timed=p=>Promise.race([p,timeout]);
  const current=async ref=>metadata(await timed(lookupAuthorizedCurrent(a,ref,signal)),ref,a,limit);
  const recheck=async(ref,previous)=>assert(same(await current(ref),previous),'PDF_PRIVATE_SOURCE_CHANGED');
  async function withVerifiedBytes(ref,m,process){
   await recheck(ref,m);
   const opened=await timed(openImmutablePrivateObject(a,m,signal));
   if(!(opened?.objectVersion===m.objectVersion&&opened.byteLength===m.byteLength&&opened.stream instanceof ReadableStream)){
    if(opened?.stream instanceof ReadableStream)void opened.stream.cancel().catch(()=>{});
    throw Error('PDF_PRIVATE_OBJECT_MISMATCH')
   }
   const reader=opened.stream.getReader(),bytes=new Uint8Array(m.byteLength);let offset=0,chunks=0,done=false;
   try{
    for(;;){const read=await timed(reader.read());if(read.done){done=true;break}
     const b=read.value;assert(++chunks<=65536&&b instanceof Uint8Array&&b.byteLength>0&&b.byteLength<=bytes.length-offset,'PDF_PRIVATE_STREAM_LIMIT');bytes.set(b,offset);offset+=b.byteLength;
    }
    assert(offset===bytes.length&&bytes[0]===0x25&&bytes[1]===0x50&&bytes[2]===0x44&&bytes[3]===0x46&&bytes[4]===0x2d,'PDF_PRIVATE_BYTES_INVALID');
    assert(await timed(sha(bytes))===m.sha256,'PDF_PRIVATE_DIGEST_MISMATCH');
    await recheck(ref,m);
    const result=await timed(process(bytes));
    assert(await timed(sha(bytes))===m.sha256,'PDF_PRIVATE_DIGEST_MISMATCH');
    await recheck(ref,m);
    return result;
   }finally{
    bytes.fill(0);
    if(!done)void reader.cancel().catch(()=>{});
    try{reader.releaseLock()}catch{}
   }
  }
  async function load(ref){
   const m=await current(ref);
   const evidence=await withVerifiedBytes(ref,m,async bytes=>{const e=await timed(extractTrusted(bytes,ref.order,signal));validateEvidence(e);assert(e.sha256===m.sha256&&e.byteLength===m.byteLength&&e.extractionOrder===ref.order,'PDF_PRIVATE_EXTRACTION_MISMATCH');return e});
   return {m,source:{projectId:a.projectId,layout:ref.layout,selection:ref.selection,evidence}}
  }
  try{
   const r=await load(rfq),o=await load(offer);
   const input={projectId:a.projectId,rfqSource:r.source,offerSource:o.source};
   const preview=await timed(createPdfMappingPreview(input));
   // The private preview is bound to authorized source revisions and access epochs,
   // even if a changed registry later points back to the same byte digest.
   const bindingSha256=await timed(sha(enc.encode(JSON.stringify({schema:'werkar-private-pdf-binding-v1',actorId:a.id,accessEpoch:a.accessEpoch,rfq:r.m,offer:o.m,previewSha256:preview.previewSha256}))));
   if(manualKind){
    assert(manualRequest.expectedBindingSha256===bindingSha256,'PDF_PRIVATE_STALE_BINDING');
    const selected=manualRequest.side==='rfq'?r.source:o.source;
    const automatic=(manualRequest.side==='rfq'?preview.currentCommercial.request:preview.currentCommercial.offer).fields[manualRequest.field];
    const result=manualKind==='evidence'?commercialEvidencePage(selected,manualRequest):manualCommercialCandidate({...manualRequest,source:selected,reviewerId:a.id,automatic,bindingSha256});
    await recheck(rfq,r.m);await recheck(offer,o.m);
    return {schema:'werkar-private-commercial-manual-v1',bindingSha256,side:manualRequest.side,result,priceComparable:false}
   }
   if(pageRequest!==undefined){
    assert(pageRequest.expectedBindingSha256===bindingSha256,'PDF_PRIVATE_STALE_BINDING');
    await recheck(rfq,r.m);await recheck(offer,o.m);
    const selected=pageRequest.side==='rfq'?rfq:offer,loaded=pageRequest.side==='rfq'?r:o;
    const image=await withVerifiedBytes(selected,loaded.m,async bytes=>{
     const v=await timed(renderTrusted(bytes,pageRequest.page,signal));
     assert(v?.sha256===loaded.m.sha256&&v.byteLength===loaded.m.byteLength&&v.page===pageRequest.page,'PDF_PAGE_RENDER_MISMATCH');
     const dims=validatePagePng(v.png);assert(dims.width===v.width&&dims.height===v.height,'PDF_PAGE_RENDER_MISMATCH');return {png:v.png.slice(),width:dims.width,height:dims.height}
    });
    await recheck(rfq,r.m);await recheck(offer,o.m);
    return {schema:'werkar-private-pdf-page-v1',bindingSha256,side:pageRequest.side,page:pageRequest.page,...image}
   }
   let review=null;
   if(decision!==undefined){
    assert(keys(decision,['expectedBindingSha256','previewSha256','links'])&&hash(decision.expectedBindingSha256)&&decision.expectedBindingSha256===bindingSha256,'PDF_PRIVATE_STALE_BINDING');
    review=await timed(reviewPdfMappings({...input,actor:a,decision:{previewSha256:decision.previewSha256,links:decision.links}}));
   }
   // Recheck both sources after extraction and mapping, including RFQ changes
   // during the second source's extraction. The registry must supply current epochs.
   await recheck(rfq,r.m);await recheck(offer,o.m);
   return {schema:'werkar-private-pdf-review-v1',projectId:a.projectId,bindingSha256,preview,review,priceComparable:false};
  }finally{clearTimeout(timer);controller.abort()}
 }
 return Object.freeze({
  preview:(actor,request)=>operation(actor,request,undefined),
  manual:(actor,request,manualRequest)=>{assert(manualRequest!==undefined,'PDF_MANUAL_REQUEST');return operation(actor,request,undefined,undefined,structuredClone(manualRequest))},
  page:(actor,request,pageRequest)=>{assert(pageRequest!==undefined,'PDF_PAGE_SELECTION');return operation(actor,request,undefined,structuredClone(pageRequest))},
  review:(actor,request,decision)=>{assert(decision!==undefined,'PDF_EXPLICIT_REVIEW_REQUIRED');return operation(actor,request,structuredClone(decision))}
 })
}
