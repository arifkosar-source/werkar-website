/* P4G synthetic-only private upload contract. Authenticated caller supplies actor
 * and trusted registry/storage/native parser; never wire directly to browser JSON.
 * No real bucket, network, DB or deletion capability is created by this module. */
import {validateEvidence} from './quote-pdf-evidence.js';
const MAX=12*1024*1024;
const id=(v,n=80)=>typeof v==='string'&&v.length>0&&v.length<=n&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const shaVal=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const int=v=>Number.isSafeInteger(v)&&v>=0;
const assert=(ok,code)=>{if(!ok)throw Error(code)};
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const roles=['administrator','project_manager','procurement'];
async function sha(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
function actorValid(a,p){return a?.status==='active'&&id(a.id)&&a.projectId===p&&Number.isSafeInteger(a.accessEpoch)&&a.accessEpoch>0&&Array.isArray(a.roles)&&a.roles.some(r=>roles.includes(r))}
function selection(q){
 assert(keys(q,['projectId','documentId','kind','supplierId','quotationId','expectedRevision','expectedRegistryEpoch','sha256','byteLength'])&&id(q.projectId)&&id(q.documentId)&&shaVal(q.sha256)&&int(q.byteLength)&&q.byteLength>=5&&q.byteLength<=MAX&&int(q.expectedRevision)&&q.expectedRevision<=2147483646&&int(q.expectedRegistryEpoch)&&((q.expectedRevision===0&&q.expectedRegistryEpoch===0)||(q.expectedRevision>0&&q.expectedRegistryEpoch>0)),'PDF_UPLOAD_REQUEST');
 assert((q.kind==='rfq'&&q.supplierId===null&&q.quotationId===null)||(q.kind==='supplier-quote'&&id(q.supplierId)&&(q.quotationId===null||id(q.quotationId))),'PDF_UPLOAD_PURPOSE');
 return Object.freeze({...q})
}
async function consume(stream,size,timed){
 assert(stream instanceof ReadableStream,'PDF_UPLOAD_STREAM');
 const reader=stream.getReader(),bytes=new Uint8Array(size);let count=0,offset=0,done=false,ok=false;
 try{
  for(;;){const r=await timed(reader.read());if(r.done){done=true;break}
   const b=r.value;assert(++count<=65536&&b instanceof Uint8Array&&b.byteLength>0&&b.byteLength<=size-offset,'PDF_UPLOAD_STREAM_LIMIT');bytes.set(b,offset);offset+=b.byteLength;
  }
  assert(offset===size&&bytes[0]===0x25&&bytes[1]===0x50&&bytes[2]===0x44&&bytes[3]===0x46&&bytes[4]===0x2d,'PDF_UPLOAD_INVALID_BYTES');
  ok=true;return bytes
 }finally{if(!ok)bytes.fill(0);if(!done)void reader.cancel().catch(()=>{});try{reader.releaseLock()}catch{}}
}
export function privatePdfUpload({getActor,registry,putPrivateIfAbsent,openPrivateVersion,inspectTrusted,timeoutMs=90000}={}){
 assert(typeof getActor==='function'&&['reserve','current','commit','abandon','receipt'].every(k=>typeof registry?.[k]==='function')&&typeof putPrivateIfAbsent==='function'&&typeof openPrivateVersion==='function'&&typeof inspectTrusted==='function'&&int(timeoutMs)&&timeoutMs>0&&timeoutMs<=120000,'PDF_UPLOAD_ADAPTER_CONFIG');
 return async function upload(actor,request,stream){
  const q=selection(request);
  assert(actorValid(actor,q.projectId),'PDF_UPLOAD_AUTHORITY');
  const a=Object.freeze({id:actor.id,projectId:actor.projectId,accessEpoch:actor.accessEpoch});
  const controller=new AbortController(),signal=controller.signal;let timer,bytes,readback,reserved=false,commitAttempted=false;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('PDF_UPLOAD_TIMEOUT'))},timeoutMs)});
  const timed=p=>Promise.race([p,timeout]);
  const uploadId=crypto.randomUUID(),p=Object.freeze({...q,uploadId,actorId:a.id,accessEpoch:a.accessEpoch,objectKey:'quote-pdf/'+uploadId+'.pdf',objectVersion:'pdf-'+uploadId});
  const checkActor=async()=>{const fresh=await timed(getActor(a.id,a.projectId));assert(actorValid(fresh,a.projectId)&&fresh.accessEpoch===a.accessEpoch,'PDF_UPLOAD_ACCESS_CHANGED')};
  const registered=r=>r?.outcome==='committed'&&r.revision===p.expectedRevision+1&&r.sha256===p.sha256&&r.byteLength===p.byteLength;
  const safe=r=>({status:'registered-review-only',uploadId,documentId:p.documentId,revision:r.revision,sha256:r.sha256,byteLength:r.byteLength,priceComparable:false});
  const uncertain=()=>({status:'registration-unverified',uploadId,priceComparable:false});
  try{
   await checkActor();
   bytes=await consume(stream,p.byteLength,timed);
   assert(await timed(sha(bytes))===p.sha256,'PDF_UPLOAD_DIGEST_MISMATCH');
   const order=p.kind==='rfq'?'object-order':'layout';
   const evidence=await timed(inspectTrusted(bytes,order,signal));
   validateEvidence(evidence);
   assert(evidence.sha256===p.sha256&&evidence.byteLength===p.byteLength&&evidence.extractionOrder===order&&await timed(sha(bytes))===p.sha256,'PDF_UPLOAD_INSPECTION_MISMATCH');
   await checkActor();
   await timed(registry.reserve(p));reserved=true;
   assert(await timed(registry.current(p))===true,'PDF_UPLOAD_STALE_RESERVATION');
   // The storage implementation must use a private bucket and atomic
   // create-if-absent. Never overwrite, never accept a browser object key.
   const written=await timed(putPrivateIfAbsent({objectKey:p.objectKey,objectVersion:p.objectVersion,bytes,sha256:p.sha256,byteLength:p.byteLength,mime:'application/pdf'},signal));
   assert(written?.created===true&&written.conditional===true&&written.private===true&&written.immutable===true&&id(written.storageVersion,200)&&written.objectKey===p.objectKey&&written.byteLength===p.byteLength,'PDF_UPLOAD_PRIVATE_PUT_UNVERIFIED');
   const opened=await timed(openPrivateVersion({objectKey:p.objectKey,storageVersion:written.storageVersion,byteLength:p.byteLength,sha256:p.sha256},signal));
   if(!(opened?.storageVersion===written.storageVersion&&opened.byteLength===p.byteLength&&opened.private===true&&opened.immutable===true&&opened.stream instanceof ReadableStream)){
    if(opened?.stream instanceof ReadableStream)void opened.stream.cancel().catch(()=>{});
    throw Error('PDF_UPLOAD_READBACK_VERSION')
   }
   readback=await consume(opened.stream,p.byteLength,timed);
   assert(await timed(sha(readback))===p.sha256,'PDF_UPLOAD_READBACK_DIGEST');
   await checkActor();
   assert(await timed(registry.current(p))===true,'PDF_UPLOAD_STALE_RESERVATION');
   // One immutable receipt statement in the candidate SQL creates source identity
   // and revision atomically; the guard rechecks epoch/head at commit time.
   commitAttempted=true;
   try{await timed(registry.commit(p,{storageVersion:written.storageVersion,sha256:p.sha256,byteLength:p.byteLength}))}catch{
    // Network/adapter errors can mean the commit succeeded. Never abandon/delete
    // an object once commit was attempted. Reconcile only the exact receipt.
    if(signal.aborted)return uncertain()
   }
   let r;try{r=await timed(registry.receipt(p))}catch{return uncertain()}
   if(!registered(r))return uncertain();
   return safe(r)
  }catch(error){
   if(commitAttempted)return uncertain();
   // Safe abandonment before commit. Never delete bytes, even on known failure;
   // a separate authorized orphan audit/retention worker must establish ownership.
   if(reserved&&!signal.aborted){try{await timed(registry.abandon(p))}catch{}}
   throw error
  }finally{if(bytes)bytes.fill(0);if(readback)readback.fill(0);clearTimeout(timer);controller.abort()}
 }
}
