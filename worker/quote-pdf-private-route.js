/* P4H: protected transport contract; not wired into the Worker or production.
 * authenticate must resolve a verified session server-side, never trust an
 * identity header from the browser. Fixed origin, POST only, no CORS. */
const MAX_PDF=12*1024*1024,MAX_JSON=64*1024;
const id=v=>typeof v==='string'&&v.length>0&&v.length<=80&&v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v);
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const fail=(status,code)=>Object.assign(Error(code),{routeStatus:status});
function response(status,value){return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}})}
function length(req,max){
 const n=req.headers.get('content-length');
 if(!n||!/^\d{1,8}$/.test(n)||Number(n)<1||Number(n)>max)throw fail(413,'body-size-invalid');
 return Number(n)
}
async function jsonBody(req){
 const size=length(req,MAX_JSON);if(!req.body)throw fail(400,'body-invalid');
 const reader=req.body.getReader(),bytes=new Uint8Array(size);let offset=0,done=false,timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(fail(408,'body-timeout')),10000)});
 try{
  for(;;){const x=await Promise.race([reader.read(),timeout]);if(x.done){done=true;break}
   if(!(x.value instanceof Uint8Array)||!x.value.length||offset+x.value.length>size)throw fail(400,'body-invalid');
   bytes.set(x.value,offset);offset+=x.value.length
  }
  if(offset!==size)throw fail(400,'body-invalid');
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw fail(400,'json-invalid')}
 }finally{clearTimeout(timer);bytes.fill(0);if(!done)void reader.cancel().catch(()=>{});try{reader.releaseLock()}catch{}}
}
export function privatePdfRoutes({origin,authenticate,getActor,upload,bridge}={}){
 if(!origin||new URL(origin).origin!==origin||typeof authenticate!=='function'||typeof getActor!=='function'||typeof upload!=='function'||typeof bridge?.preview!=='function'||typeof bridge?.review!=='function')throw Error('PDF_ROUTE_CONFIG');
 return async req=>{
  try{
   const url=new URL(req.url),op=url.pathname;
   if(url.origin!==origin||url.search||!['/private-pdf/upload','/private-pdf/preview','/private-pdf/review','/private-pdf/page','/private-pdf/manual-commercial'].includes(op))throw fail(404,'not-found');
   if(req.method!=='POST')throw fail(405,'method-not-allowed');
   if(req.headers.get('origin')!==origin||req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'||req.headers.get('x-werkar-pdf-request')!=='1')throw fail(403,'origin-forbidden');
   // Exact verified session principal. No body data before authentication.
   const principal=await authenticate(req);
   if(!id(principal?.userId))throw fail(401,'authentication-required');
   const projectId=req.headers.get('x-werkar-project');
   if(!id(projectId))throw fail(400,'project-required');
   const actor=await getActor(principal.userId,projectId);
   if(!actor||actor.id!==principal.userId||actor.projectId!==projectId)throw fail(403,'project-forbidden');
   if(op.endsWith('/upload')){
    if(req.headers.get('content-type')!=='application/pdf'||req.headers.get('content-encoding'))throw fail(415,'media-type-invalid');
    const size=length(req,MAX_PDF),raw=req.headers.get('x-werkar-pdf-metadata');
    if(!raw||raw.length>4096)throw fail(400,'metadata-invalid');
    let m;try{m=JSON.parse(raw)}catch{throw fail(400,'metadata-invalid')}
    if(!keys(m,['projectId','documentId','kind','supplierId','quotationId','expectedRevision','expectedRegistryEpoch','sha256','byteLength'])||m.projectId!==projectId||m.byteLength!==size)throw fail(400,'metadata-invalid');
    const result=await upload(actor,m,req.body);
    return response(result.status==='registered-review-only'?201:409,result)
   }
   if(req.headers.get('content-type')!=='application/json'||req.headers.get('content-encoding'))throw fail(415,'media-type-invalid');
   const body=await jsonBody(req),review=op.endsWith('/review'),page=op.endsWith('/page'),manual=op.endsWith('/manual-commercial');
   if(!keys(body,manual?['request','manualRequest']:page?['request','pageRequest']:review?['request','decision']:['request'])||body.request?.projectId!==projectId||review&&!body.decision)throw fail(400,'selection-invalid');
   if(manual){
    if(typeof bridge.manual!=='function'||!body.manualRequest)throw fail(400,'manual-selection-invalid');
    const result=await bridge.manual(actor,body.request,body.manualRequest);
    const fresh=await authenticate(req),now=await getActor(principal.userId,projectId);
    if(fresh?.userId!==principal.userId||!now||now.id!==actor.id||now.projectId!==projectId||now.accessEpoch!==actor.accessEpoch)throw fail(403,'project-forbidden');
    return response(200,result)
   }
   if(page){
    if(typeof bridge.page!=='function'||!body.pageRequest)throw fail(400,'page-selection-invalid');
    const rendered=await bridge.page(actor,body.request,body.pageRequest);
    // Re-resolve the same trusted session before returning any private pixels.
    const fresh=await authenticate(req),now=await getActor(principal.userId,projectId);
    if(fresh?.userId!==principal.userId||!now||now.id!==actor.id||now.projectId!==projectId||now.accessEpoch!==actor.accessEpoch)throw fail(403,'project-forbidden');
    if(rendered?.schema!=='werkar-private-pdf-page-v1'||!(rendered.png instanceof Uint8Array)||rendered.side!==body.pageRequest.side||rendered.page!==body.pageRequest.page||rendered.bindingSha256!==body.pageRequest.expectedBindingSha256)throw fail(422,'document-review-required');
    return new Response(rendered.png,{status:200,headers:{'Content-Type':'image/png','Content-Length':String(rendered.png.length),'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'X-Werkar-Page':String(rendered.page),'X-Werkar-Side':rendered.side,'X-Werkar-Binding':rendered.bindingSha256}})
   }
   const result=review?await bridge.review(actor,body.request,body.decision):await bridge.preview(actor,body.request);
   return response(200,result)
  }catch(e){
   // Never return native parser/SQL errors, private source paths or existence
   // details. A forbidden or stale source has the same generic review failure.
   const status=e.routeStatus||422;
   return response(status,{status:'rejected',code:e.routeStatus?e.message:'document-review-required',priceComparable:false})
  }finally{
   if(req.body&&!req.bodyUsed)void req.body.cancel().catch(()=>{})
  }
 }
}
