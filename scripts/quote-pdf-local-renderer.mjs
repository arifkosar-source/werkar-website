import {execFile} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {validatePagePng,MAX_PNG_BYTES} from '../worker/quote-pdf-page-image.js';
const run=promisify(execFile),script=fileURLToPath(new URL('./render-quote-pdf-page.py',import.meta.url));
export function createLocalPdfRenderer({python='python',timeoutMs=20000}={}){
 if(typeof python!=='string'||!python||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)throw Error('PDF_RENDER_CONFIG');
 return async(bytes,page,signal)=>{
  if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>12*1024*1024||!Number.isInteger(page)||page<1||page>80||signal?.aborted)throw Error('PDF_RENDER_INPUT');
  const sha256=createHash('sha256').update(bytes).digest('hex'),byteLength=bytes.length,dir=await mkdtemp(join(tmpdir(),'werkar-page-render-'));
  try{
   const file=join(dir,'source.pdf');await writeFile(file,bytes,{mode:0o600,flag:'wx'});
   const {stdout}=await run(python,[script,file,String(page),sha256],{cwd:dir,timeout:timeoutMs,signal,maxBuffer:MAX_PNG_BYTES,encoding:'buffer',env:{PATH:process.env.PATH||'/usr/bin:/bin',LC_ALL:'C.UTF-8',PYTHONDONTWRITEBYTECODE:'1'}});
   const png=new Uint8Array(stdout);const {width,height}=validatePagePng(png);
   return {sha256,byteLength,page,width,height,png}
  }catch{throw Error('PDF_LOCAL_RENDER_FAILED')}finally{await rm(dir,{recursive:true,force:true})}
 }
}
