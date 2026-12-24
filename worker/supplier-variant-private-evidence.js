// Review-only P2D5 bounded private object reader contract. No actual storage,
// external URL, credential, or D1 access. Trusted server supplies both callbacks
// and the authenticated actor; never accept the registry or byte stream from JSON.
const bounded=(v,n=80)=>typeof v==="string"&&v.length>0&&v.length<=n&&v===v.trim()&&!/[\u0000-\u001f\u007f]/u.test(v);
const digest=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const max=20*1024*1024;
const assert=(ok,code)=>{if(!ok)throw new Error(code)};
export function privateVariantEvidenceLoader({lookupAuthorizedCurrent,openImmutablePrivateObject,limit=max}){
 assert(typeof lookupAuthorizedCurrent==="function"&&typeof openImmutablePrivateObject==="function"&&Number.isSafeInteger(limit)&&limit>0&&limit<=max,"INVALID_EVIDENCE_ADAPTER");
 return async function load(actor,ref,supplierId,productId){
  assert(actor&&actor.active===true&&bounded(actor.id)&&bounded(ref)&&bounded(supplierId)&&bounded(productId),"EVIDENCE_AUTHORITY_REQUIRED");
  const loaded=await lookupAuthorizedCurrent(actor,ref,supplierId,productId);
  const metadata=loaded&&Object.freeze({...loaded});
  assert(metadata&&metadata.ref===ref&&metadata.supplier_id===supplierId&&metadata.product_id===productId&&metadata.authorized===true&&metadata.current===true&&metadata.private===true&&metadata.immutable===true&&metadata.revoked===false&&Number.isSafeInteger(metadata.revision)&&metadata.revision>0&&bounded(metadata.object_version,200)&&digest(metadata.sha256)&&Number.isSafeInteger(metadata.byte_count)&&metadata.byte_count>0&&metadata.byte_count<=limit,"EVIDENCE_METADATA_REJECTED");
  // Adapter may open only the exact separately authorized immutable revision.
  // Recheck by object version and metadata again after reading, not just by ref.
  const opened=await openImmutablePrivateObject(actor,{ref,supplier_id:supplierId,product_id:productId,revision:metadata.revision,object_version:metadata.object_version});
  assert(opened&&opened.object_version===metadata.object_version&&opened.byte_count===metadata.byte_count&&opened.stream instanceof ReadableStream,"EVIDENCE_OBJECT_MISMATCH");
  const reader=opened.stream.getReader(),bytes=new Uint8Array(metadata.byte_count);let offset=0,completed=false,chunks=0;
  try{
   while(true){const {done,value}=await reader.read();if(done){completed=true;break}
    assert(++chunks<=65536&&value instanceof Uint8Array&&value.byteLength>0&&value.byteLength<=bytes.length-offset,"EVIDENCE_STREAM_LIMIT");
    bytes.set(value,offset);offset+=value.byteLength;
   }
   assert(offset===bytes.length,"EVIDENCE_SIZE_MISMATCH");
  }finally{if(!completed)try{await reader.cancel()}catch{}reader.releaseLock()}
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  assert(actual===metadata.sha256,"EVIDENCE_BYTES_CHANGED");
  const current=await lookupAuthorizedCurrent(actor,ref,supplierId,productId);
  assert(current&&current.authorized===true&&current.current===true&&current.private===true&&current.immutable===true&&current.revoked===false&&["ref","supplier_id","product_id","revision","object_version","sha256","byte_count"].every(key=>current[key]===metadata[key]),"EVIDENCE_CHANGED_DURING_READ");
  // Bytes are ephemeral and only returned to the trusted review core, not browser.
  return {ref,supplier_id:supplierId,product_id:productId,private:true,authorized:true,immutable:true,revision:metadata.revision,sha256:actual,bytes};
 };
}
