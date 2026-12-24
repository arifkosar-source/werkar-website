/* Trusted local executor for the private review bridge. NOT Cloudflare Worker code.
 * Invoked with exact already-authorized bytes; no external transport or output logs. */
import {execFile} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const run=promisify(execFile);
const extractor=fileURLToPath(new URL('./extract-quote-pdf.py',import.meta.url));
export function createLocalPdfExtractor({python='python',timeoutMs=55000}={}){
 if(typeof python!=='string'||!python||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('PDF_LOCAL_CONFIG');
 return async (bytes,order,signal)=>{
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<5||bytes.byteLength>12*1024*1024||!['layout','object-order'].includes(order)||signal?.aborted)throw Error('PDF_LOCAL_INPUT');
  const directory=await mkdtemp(join(tmpdir(),'werkar-verified-pdf-'));
  try{
   const file=join(directory,'source.pdf');await writeFile(file,bytes,{mode:0o600,flag:'wx'});
   const args=[extractor,file,...(order==='object-order'?['--object-order']:[])];
   const {stdout}=await run(python,args,{cwd:directory,timeout:timeoutMs,signal,maxBuffer:16*1024*1024,encoding:'utf8',env:{PATH:process.env.PATH||'/usr/bin:/bin',LC_ALL:'C.UTF-8',PYTHONDONTWRITEBYTECODE:'1'}});
   return JSON.parse(stdout)
  }catch{throw Error('PDF_LOCAL_EXTRACTION_FAILED')}
  finally{await rm(directory,{recursive:true,force:true})}
 }
}
