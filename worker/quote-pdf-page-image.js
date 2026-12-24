/* Exact bounded PNG contract; trusted renderer only, never client image input. */
export const MAX_PNG_BYTES=8*1024*1024;
export const MAX_PAGE_SIDE=2400;
const signature=[137,80,78,71,13,10,26,10];
export function validatePagePng(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<45||bytes.length>MAX_PNG_BYTES||!signature.every((b,i)=>bytes[i]===b))throw Error('PDF_PAGE_PNG_INVALID');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),w=v.getUint32(16),h=v.getUint32(20);
 if(v.getUint32(8)!==13||v.getUint32(12)!==0x49484452||w<1||h<1||w>MAX_PAGE_SIDE||h>MAX_PAGE_SIDE||bytes[24]!==8||bytes[25]!==2||bytes[26]!==0||bytes[27]!==0||bytes[28]!==0)throw Error('PDF_PAGE_PNG_DIMENSIONS');
 // A renderer result must be a single bounded PNG, no trailing payload.
 let i=8,seenIDAT=false,ended=false;
 while(i+12<=bytes.length){const n=v.getUint32(i),type=v.getUint32(i+4);if(n>bytes.length-i-12)throw Error('PDF_PAGE_PNG_CHUNK');
  if(type===0x49444154)seenIDAT=true;
  else if(type===0x49454e44){if(n!==0||i+12!==bytes.length||!seenIDAT)throw Error('PDF_PAGE_PNG_END');ended=true;break}
  else if(type!==0x49484452&&type!==0x70485973&&type!==0x73424954)throw Error('PDF_PAGE_PNG_CHUNK_TYPE');
  i+=n+12
 }
 if(!ended)throw Error('PDF_PAGE_PNG_END');return {width:w,height:h}
}
