/* Protected staging-only read path. No API, upload or persistence. */
const prefix='/management-pdf-draft';
const assets=new Set(['','/','/index.html','/draft.css','/draft.mjs','/strings.mjs','/pdf-engine.mjs','/local-evidence.mjs','/NOTICE.txt','/vendor/pdf.min.mjs','/vendor/pdf.worker.min.mjs','/vendor/LICENSE.txt']);
const roles=['administrator','project_manager','procurement'];
const h={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; font-src data: blob:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
export function matchesDeviceDraft(path){try{const decoded=decodeURIComponent(path);return decoded===prefix||decoded.startsWith(prefix+'/')}catch{return false}}
export async function deviceDraftRoute(request,env,authenticate){
 const path=new URL(request.url).pathname;
 if(env.PDF_DEVICE_DRAFT_ENABLED!=='true'||!path.startsWith(prefix)||!assets.has(path.slice(prefix.length)))return new Response('Not found',{status:404,headers:h});
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:h});
 const actor=await authenticate(request,env);
 if(!actor)return new Response('Unauthorized',{status:401,headers:h});
 if(!Array.isArray(actor.roles)||!actor.roles.some(r=>roles.includes(r)))return new Response('Forbidden',{status:403,headers:h});
 const asset=await env.ASSETS.fetch(request);
 const headers=new Headers(asset.headers);
 for(const [key,value] of Object.entries(h))headers.set(key,value);
 // Prevent static asset canonicalization from redirecting to another origin.
 if(asset.status>=300&&asset.status<400){const loc=headers.get('location');if(!loc)return new Response('Not found',{status:404,headers:h});const dst=new URL(loc,request.url);if(dst.origin!==new URL(request.url).origin||!matchesDeviceDraft(dst.pathname))return new Response('Not found',{status:404,headers:h})}
 return new Response(asset.body,{status:asset.status,headers});
}
export function deviceDraftLink(env,actor,url){
 if(env.PDF_DEVICE_DRAFT_ENABLED!=='true'||!actor?.roles?.some(r=>roles.includes(r)))return null;
 const lang=['tr','en','de','fr'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'en';
 const label={tr:'PDF teklif karşılaştırma (cihazda taslak)',en:'PDF quotation comparison (local draft)',de:'PDF-Angebotsvergleich (lokaler Entwurf)',fr:'Comparer les offres PDF (brouillon local)'}[lang];
 return {href:'/management-pdf-draft/index.html?lang='+lang,label}
}
