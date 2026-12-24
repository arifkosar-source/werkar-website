import {getDocument,PDFWorker,GlobalWorkerOptions,AnnotationMode,version} from './vendor/pdf.min.mjs';
import {browserEvidence,validatePageSelection} from './local-evidence.mjs';
const MAX_FILE=12*1024*1024,MAX_TEXT=2*1024*1024,MAX_SIDE=1800,MAX_PAGES=80,TIME=25000;
const workerUrl=new URL('./vendor/pdf.worker.min.mjs',import.meta.url);
GlobalWorkerOptions.workerSrc=workerUrl.href;
function timed(p,ms=TIME){let timer;return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('timeout')),ms))]).finally(()=>clearTimeout(timer))}
export const pdfjsVersion=version;
function linesFromItems(items){
 if(!Array.isArray(items)||items.length>30000)throw Error('text-limit');
 const groups=[],positions=[];let chars=0;
 for(const item of items){if(typeof item.str!=='string'||!item.str.trim())continue;const a=item.transform;if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite))throw Error('text-layout');const x=a[4],y=a[5],h=Math.max(1,Math.abs(item.height)||Math.abs(a[3])||1);if(Math.abs(a[1])>0.05||Math.abs(a[2])>0.05)throw Error('rotated-text-review');
  chars+=item.str.length;if(item.str.length>10000||chars>MAX_TEXT)throw Error('text-limit');positions.push({x,y,h,text:item.str,width:Math.max(0,Number(item.width)||0)})
 }
 // Sort then group adjacent coordinates; no unbounded quadratic line search.
 positions.sort((a,b)=>b.y-a.y||a.x-b.x);
 for(const v of positions){const g=groups.at(-1);if(g&&Math.abs(g.y-v.y)<=Math.max(1,Math.min(g.h,v.h)*.25))g.items.push(v);else groups.push({y:v.y,h:v.h,items:[v]});if(groups.length>10000)throw Error('text-limit')}

 return groups.sort((a,b)=>b.y-a.y).map((g,i)=>({line:i+1,text:g.items.sort((a,b)=>a.x-b.x).map(v=>v.text.trim()).join(' ')}))
}
export async function openLocalPdf(file){
 if(!(file instanceof File)||!file.name.toLowerCase().endsWith('.pdf')||file.size<5||file.size>MAX_FILE)throw Error('file');
 let bytes,task,doc,port,worker,closed=false;
 const close=async()=>{if(closed)return;closed=true;try{await task?.destroy()}catch{}try{await worker?.destroy()}catch{}port?.terminate();if(bytes?.byteLength)bytes.fill(0)};
 try{
  bytes=new Uint8Array(await timed(file.arrayBuffer()));if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('file');
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  // Explicit module worker; no fake-worker fallback into the main UI thread.
  port=new Worker(workerUrl,{type:'module'});worker=PDFWorker.create({port});task=getDocument({data:bytes,worker,isEvalSupported:false,enableScripting:false,useWasm:false,disableRange:true,disableStream:true,disableAutoFetch:true,maxImageSize:4_000_000,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,enableXfa:false,stopAtErrors:true,useSystemFonts:true,verbosity:0});
  task.onPassword=()=>{void close()};doc=await timed(task.promise);if(doc.numPages<1||doc.numPages>MAX_PAGES)throw Error('page-limit');
  async function evidence(selected){
   if(closed)throw Error('closed');const list=validatePageSelection(selected,doc.numPages),pages=[];let size=0,started=Date.now();
   try{for(const n of list){const page=await timed(doc.getPage(n),Math.max(1,TIME-(Date.now()-started)));const content=await timed(page.getTextContent(),Math.max(1,TIME-(Date.now()-started)));const lines=linesFromItems(content.items);for(const l of lines){size+=new TextEncoder().encode(l.text).length;if(size>MAX_TEXT)throw Error('text-limit')}pages.push({page:n,lines});page.cleanup()}
    return browserEvidence({sha256:digest,byteLength:file.size,pageCount:doc.numPages,pages})
   }catch(e){await close();throw e}
  }
  async function render(n,canvas){if(closed||!Number.isInteger(n)||n<1||n>doc.numPages)throw Error('page');let renderTask;try{const page=await timed(doc.getPage(n));const v=page.getViewport({scale:1});if(!Number.isFinite(v.width)||!Number.isFinite(v.height)||v.width<=0||v.height<=0)throw Error('size');
    const scale=Math.min(2,(MAX_SIDE-2)/Math.max(v.width,v.height)),viewport=page.getViewport({scale});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);if(canvas.width<1||canvas.height<1||canvas.width>MAX_SIDE||canvas.height>MAX_SIDE)throw Error('size');
    renderTask=page.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE});await timed(renderTask.promise);page.cleanup()
   }catch(e){renderTask?.cancel();canvas.width=0;canvas.height=0;await close();throw e}}
  return {sha256:digest,pageCount:doc.numPages,evidence,render,close}
 }catch(e){await close();throw e}
}
