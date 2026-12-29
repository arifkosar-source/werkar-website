import {getDocument,PDFWorker,GlobalWorkerOptions,AnnotationMode,version} from './vendor/pdf.min.mjs';
import {browserEvidence,validatePageSelection} from './local-evidence.mjs';
const MAX_FILE=12*1024*1024,MAX_TEXT=2*1024*1024,MAX_SIDE=1800,MAX_PAGES=80,TIME=25000;
const workerUrl=new URL('./vendor/pdf.worker.min.mjs',import.meta.url);
GlobalWorkerOptions.workerSrc=workerUrl.href;
function timed(p,ms=TIME){let timer;return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('timeout')),ms))]).finally(()=>clearTimeout(timer))}
export const pdfjsVersion=version;
// Private candidate only: recover complete item blocks from the original
// PDF.js text item stream, before y-sort merges independent visual columns.
// A joined line requires adjacent, left-to-right text in one narrow band.
// Never infer associations between columns based on nearest geometry.
function orderedGroups(positions){
 const groups=[];
 for(const v of positions){const g=groups.at(-1);
  if(g&&Math.abs(g.y-v.y)<=Math.min(3,Math.max(1,Math.min(g.h,v.h)*.25))&&v.x>=g.right-1&&v.x-g.right<=Math.min(14,Math.max(2,Math.min(g.h,v.h)*1.25))){
   g.text+=' '+v.text.trim();g.right=v.x+v.width;
  }else groups.push({x:v.x,y:v.y,h:v.h,right:v.x+v.width,text:v.text.trim()});
 }
 return groups
}
const nearX=(a,b)=>Math.abs(a.x-b.x)<=Math.min(24,Math.max(8,a.h*2));
const nearY=(a,b)=>Math.abs(a.y-b.y)<=Math.min(3,Math.max(1,Math.min(a.h,b.h)*.25));
function orderedItemBlocks(groups){
 const marked=groups.filter(g=>/Item #:|Quantity:|Frame Dimensions:/i.test(g.text));
 if(!marked.length||marked.some(g=>!(/^(?:Item #:\s*\d{1,3}|Quantity:\s*\d{1,3}|Frame Dimensions:)$/i.test(g.text))))return null;
 const heads=groups.flatMap((g,i)=>/^Item #:\s*\d{1,3}$/i.test(g.text)?[i]:[]);
 if(!heads.length||heads.length>200||groups.slice(0,heads[0]).some(g=>/Item #:|Quantity:|Frame Dimensions:/i.test(g.text)))return null;
 const output=[];
 for(let j=0;j<heads.length;j++){
  const b=groups.slice(heads[j],heads[j+1]??groups.length),h=b[0],desc=b[1],q=b.filter(g=>/^Quantity:\s*\d{1,3}$/i.test(g.text)),frames=b.flatMap((g,i)=>/^Frame Dimensions:$/i.test(g.text)?[i]:[]);
  if(!desc||q.length!==1||b.indexOf(q[0])<=1)return null;
  const sameColumnDown=(labels)=>labels.every((g,i)=>nearX(h,g)&&g.y<(i?labels[i-1].y:h.y)-.5);
  // A second, explicit layout: three separately positioned consecutive
  // anchors on one baseline. Only the quantity/spec column may supply its
  // frame label and immediate explicit dimension line. No nearest-row guess.
  const sameHeaderRow=b.indexOf(q[0])===2&&nearY(h,desc)&&nearY(h,q[0])&&desc.x>h.right+1&&q[0].x>desc.right+1&&!/Item #:|Quantity:|Frame Dimensions:/i.test(desc.text);
  const specColumnDown=(f,d)=>nearX(q[0],f)&&nearX(q[0],d)&&f.y<q[0].y-.5&&d.y<f.y-.5;
  if(/^INSTALLATION$/i.test(desc.text)&&frames.length===0){if(!sameColumnDown([desc,q[0]])&&!sameHeaderRow)return null;output.push(...[h,desc,q[0]].map(g=>g.text));continue}
  if(frames.length!==1||frames[0]<=b.indexOf(q[0]))return null;
  const f=b[frames[0]],d=b[frames[0]+1],labels=[desc,q[0],f,d];
  // Complete ordered labels must lie within the same column and move down.
  // A heading in an adjacent column cannot lend this block a missing measure.
  if(!d||(!sameColumnDown(labels)&&!(sameHeaderRow&&specColumnDown(f,d)))||!/^W:\s*[\d ./]+\s*x\s*H:\s*[\d ./]+\s*(inch|in|mm|cm)$/i.test(d.text))return null;
  const ds=b.findIndex(g=>/^Description:$/i.test(g.text)&&nearX(q[0],g));
  const product=ds>=0&&b[ds+1]&&nearX(q[0],b[ds+1])&&b[ds+1].y<b[ds].y-.5&&b[ds+1].text.length<=180?b[ds+1].text:null;
  const gl=b.findIndex(g=>/^Glazing:$/i.test(g.text)&&nearX(q[0],g));const glass=gl>=0&&b[gl+1]&&nearX(q[0],b[gl+1])&&b[gl+1].text.length<=180?b[gl+1].text:null;
  output.push(...[h,desc,q[0],f,d].map(g=>g.text));if(product)output.push('Product description: '+product);if(glass)output.push('Glazing specification: '+glass);
  // Preserve performance blocks only inside a validated position and the same
  // specification column. NFRC field values and NAFS sample labels are NOT
  // automatically whole-window certification, or the offered item's test size.
  const nfrc=b.flatMap((g,i)=>/^NFRC Values$/i.test(g.text)&&nearX(q[0],g)?[i]:[]);
  if(nfrc.length===1){
   let i=nfrc[0]+1;let count=0;
   while(i<b.length&&count<10){const a=b[i],z=b[i+1];if(!nearX(q[0],a)||!/^Field #\d{1,2}, U-Value:\s*\d+(?:\.\d+)?, SHGC:\s*\d+(?:\.\d+)?$/i.test(a.text)||a.y>=b[nfrc[0]].y-.5)break;
    const metric=z&&nearY(a,z)&&z.x>a.x&&/^Metric U-Value:\s*\d+(?:\.\d+)?$/i.test(z.text)?z.text:'';
    output.push('NFRC reference: '+a.text+(metric?' · '+metric:''));i+=metric?2:1;count++;
   }
  }
  const nafs=b.flatMap((g,i)=>/^NAFS Label$/i.test(g.text)&&nearX(q[0],g)?[i]:[]);
  if(nafs.length===1){const i=nafs[0],a=b[i+1],z=b[i+2],m=b[i+3];if(a&&z&&m&&[a,z,m].every(g=>nearX(q[0],g))&&a.y<b[i].y&&z.y<a.y&&m.y<z.y&&/^Series:.*Rating:.*Design$/i.test(a.text)&&/^pressure:\s*\d+ Pa, Water penetration:\s*\d+ Pa, Air leakage:.*Type:.*,$/i.test(z.text)&&/^Width:\s*\d+, Height:\s*\d+$/i.test(m.text))output.push('NAFS reference: '+a.text+' '+z.text+' '+m.text)}
  // Optional explicit whole-unit values in the same position's specification
  // column are materially different from field-only NFRC data.
  for(const g of b)if(nearX(q[0],g)&&/^(?:Uw|Ug|Uf|Ud)\s*:\s*\d+(?:[.,]\d+)?\s*W\/m²[·.]?K$/i.test(g.text))output.push('Explicit performance: '+g.text);

 }
 return output.map((text,i)=>({line:i+1,text}))
}
function orderedDrawingBlocks(groups){
 const heading=/^Poz:\s*\d{1,3},[^\r\n]*$/i, quantity=/^Adt:\s*\d{1,3}\s*$/i;
 const anchors=groups.flatMap((g,i)=>/Poz:|Adt:/i.test(g.text)?[i]:[]);
 const output=[];let incomplete=false;const consumed=new Set();
 for(const i of anchors){
  const h=groups[i];if(!/Poz:/i.test(h.text))continue;
  if(!heading.test(h.text)||[...h.text.matchAll(/Poz:/gi)].length!==1||/Adt:/i.test(h.text)){incomplete=true;continue}
  let end=i+1;while(end<Math.min(i+5,groups.length)&&!/Poz:/i.test(groups[end].text))end++;
  const q=groups.slice(i+1,end).flatMap((g,j)=>/Adt:/i.test(g.text)?[{g,index:i+1+j}]:[]);
  if(q.length!==1||!quantity.test(q[0].g.text)||!nearX(h,q[0].g)||q[0].g.y>=h.y-.5||consumed.has(q[0].index)){incomplete=true;continue}
  consumed.add(i);consumed.add(q[0].index);output.push(h.text,q[0].g.text)
 }
 if(anchors.some(i=>!consumed.has(i))||!output.length)incomplete=true;
 return {drawingBlockLines:output.map((text,i)=>({text,line:i+1})),drawingIncomplete:incomplete}
}
function linesFromItems(items){
 if(!Array.isArray(items)||items.length>30000)throw Error('text-limit');
 const groups=[],positions=[];let chars=0,rawBytes=0,rotated=false;
 for(const item of items){if(typeof item.str!=='string')continue;chars+=item.str.length;rawBytes+=new TextEncoder().encode(item.str).length;if(item.str.length>10000||chars>MAX_TEXT||rawBytes>MAX_TEXT)throw Error('text-limit');if(!item.str.trim())continue;const a=item.transform;if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite))throw Error('text-layout');const x=a[4],y=a[5],h=Math.max(1,Math.abs(item.height)||Math.abs(a[3])||1);if(Math.abs(a[1])>0.05||Math.abs(a[2])>0.05||a[0]<=0||a[3]<=0){rotated=true;continue}
  positions.push({x,y,h,text:item.str,width:Math.max(0,Number(item.width)||0)})
 }
 const original=orderedGroups(positions),actualSizes=original.flatMap((g,i)=>{
  if(!/^Actual Size$/i.test(g.text))return [];
  const d=original[i+1];if(!d||!nearX(g,d)||d.y>=g.y-.5||!/^\d+(?: \d+\/\d+)?(?:\.\d+)? x \d+(?: \d+\/\d+)?(?:\.\d+)?$/i.test(d.text))return [];
  return [{text:d.text,y:g.y}];
 }).sort((a,b)=>b.y-a.y).map(x=>x.text),itemBlockLines=orderedItemBlocks(original),drawing=orderedDrawingBlocks(original);
 // Sort then group adjacent coordinates; no unbounded quadratic line search.
 positions.sort((a,b)=>b.y-a.y||a.x-b.x);
 for(const v of positions){const g=groups.at(-1);if(g&&Math.abs(g.y-v.y)<=Math.max(1,Math.min(g.h,v.h)*.25))g.items.push(v);else groups.push({y:v.y,h:v.h,items:[v]});if(groups.length>10000)throw Error('text-limit')}

 return {rawBytes,itemBlockLines,actualSizes,...drawing,issues:rotated?['rotated-text-review']:[],lines:groups.sort((a,b)=>b.y-a.y).map((g,i)=>({line:i+1,text:g.items.sort((a,b)=>a.x-b.x).map(v=>v.text.trim()).join(' ')}))}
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
  async function evidence(selected,{partial=false}={}){
   if(closed)throw Error('closed');const list=validatePageSelection(selected,doc.numPages),pages=[],failed=[];let size=0,rawSize=0,started=Date.now(),budget=partial?90000:TIME;
   for(const n of list){let page;try{
    const remaining=budget-(Date.now()-started);if(remaining<=0)throw Error('timeout');
    page=await timed(doc.getPage(n),Math.min(partial?12000:TIME,remaining));const content=await timed(page.getTextContent(),Math.max(1,Math.min(partial?12000:TIME,budget-(Date.now()-started))));const {lines,issues,itemBlockLines,drawingBlockLines,drawingIncomplete,actualSizes,rawBytes}=linesFromItems(content.items);
    const bytes=[...lines,...(itemBlockLines??[]),...drawingBlockLines,...actualSizes.map(text=>({text}))].reduce((sum,l)=>sum+new TextEncoder().encode(l.text).length,0);
    if(rawSize+rawBytes>MAX_TEXT||size+bytes>MAX_TEXT)throw Error('text-limit');rawSize+=rawBytes;size+=bytes;
    pages.push({page:n,lines,issues,itemBlockLines,drawingBlockLines,drawingIncomplete,actualSizes});
   }catch(e){if(!partial)throw e;failed.push(n)}finally{try{page?.cleanup()}catch{}}}
   const out=browserEvidence({sha256:digest,byteLength:file.size,pageCount:doc.numPages,pages:pages.sort((a,b)=>a.page-b.page)});
   return {...out,failedPages:failed.sort((a,b)=>a-b),emptyPages:pages.filter(p=>!p.lines.length).map(p=>p.page)}
  }
  async function render(n,canvas){if(closed||!Number.isInteger(n)||n<1||n>doc.numPages)throw Error('page');let renderTask;try{const page=await timed(doc.getPage(n));const v=page.getViewport({scale:1});if(!Number.isFinite(v.width)||!Number.isFinite(v.height)||v.width<=0||v.height<=0)throw Error('size');
    const scale=Math.min(2,(MAX_SIDE-2)/Math.max(v.width,v.height)),viewport=page.getViewport({scale});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);if(canvas.width<1||canvas.height<1||canvas.width>MAX_SIDE||canvas.height>MAX_SIDE)throw Error('size');
    renderTask=page.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE});await timed(renderTask.promise);page.cleanup()
   }catch(e){renderTask?.cancel();canvas.width=0;canvas.height=0;throw e}}
  return {sha256:digest,pageCount:doc.numPages,evidence,render,close}
 }catch(e){await close();throw e}
}
