// P3C private workbook reader contract; never fetch external URLs or accept a
// metadata registry from browser JSON. No object store or real file connection.
import {MAX_XLSX_BYTES} from "./supplier-price-xlsx.js";
const id=(v,n=80)=>typeof v==="string"&&v.length>0&&v.length<=n&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const assert=(ok,code)=>{if(!ok)throw new Error(code)};
export function privatePriceSourceLoader({lookupAuthorizedCurrent,openImmutablePrivateObject,limit=MAX_XLSX_BYTES,timeoutMs=15000}){
 assert(typeof lookupAuthorizedCurrent==="function"&&typeof openImmutablePrivateObject==="function"&&Number.isSafeInteger(limit)&&limit>0&&limit<=MAX_XLSX_BYTES&&Number.isSafeInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=30000,"INVALID_PRICE_SOURCE_ADAPTER");
 return async function read(actor,supplierId,sourceSha256){
  assert(actor?.active===true&&id(actor.id)&&id(supplierId)&&sha(sourceSha256),"PRICE_SOURCE_AUTHORITY_REQUIRED");
  const controller=new AbortController();let timer,reader,complete=false;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error("PRICE_SOURCE_TIMEOUT"))},timeoutMs)});
  const timed=p=>Promise.race([p,timeout]);
  try{
   const loaded=await timed(lookupAuthorizedCurrent(actor,supplierId,sourceSha256,controller.signal));
   const m=loaded&&Object.freeze({...loaded});
   const acceptable=x=>x&&x.supplier_id===supplierId&&x.source_sha256===sourceSha256&&x.authorized===true&&x.current===true&&x.private===true&&x.immutable===true&&x.revoked===false&&id(x.object_version,200)&&Number.isSafeInteger(x.byte_count)&&x.byte_count>0&&x.byte_count<=limit;
   assert(acceptable(m),"PRICE_SOURCE_METADATA_REJECTED");
   const o=await timed(openImmutablePrivateObject(actor,{supplier_id:supplierId,source_sha256:sourceSha256,object_version:m.object_version},controller.signal));
   assert(o?.object_version===m.object_version&&o.byte_count===m.byte_count&&o.stream instanceof ReadableStream,"PRICE_SOURCE_OBJECT_MISMATCH");
   reader=o.stream.getReader();const bytes=new Uint8Array(m.byte_count);let offset=0,chunks=0;
   for(;;){const {done,value}=await timed(reader.read());if(done){complete=true;break}
    assert(++chunks<=32768&&value instanceof Uint8Array&&value.byteLength>0&&value.byteLength<=bytes.length-offset,"PRICE_SOURCE_STREAM_LIMIT");bytes.set(value,offset);offset+=value.byteLength;
   }
   assert(offset===bytes.length,"PRICE_SOURCE_SIZE_MISMATCH");
   const actual=Array.from(new Uint8Array(await timed(crypto.subtle.digest("SHA-256",bytes))),b=>b.toString(16).padStart(2,"0")).join("");
   assert(actual===sourceSha256,"PRICE_SOURCE_BYTES_CHANGED");
   const current=await timed(lookupAuthorizedCurrent(actor,supplierId,sourceSha256,controller.signal));
   assert(acceptable(current)&&current.object_version===m.object_version&&current.byte_count===m.byte_count,"PRICE_SOURCE_ACCESS_CHANGED");
   return {supplier_id:supplierId,source_sha256:actual,object_version:m.object_version,byte_count:m.byte_count,bytes};
  }finally{
   clearTimeout(timer);controller.abort();
   if(reader){if(!complete)void reader.cancel().catch(()=>{});try{reader.releaseLock()}catch{}}
  }
 };
}
