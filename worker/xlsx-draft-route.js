/* Protected staging-only read path. No API, upload or persistence. */
const prefix='/management-xlsx-draft';
const assets=new Set(['','/','/index.html','/draft.css','/draft.mjs','/strings.mjs','/parse-worker.mjs','/local-review.mjs','/catalogue.mjs','/supplier-price-xlsx.js','/supplier-price-list.js','/supplier-price-template-copy.js','/supplier-price-template-xlsx.js']);
const roles=['administrator','project_manager','procurement'];
const h={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; font-src data: blob:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
export function matchesXlsxDraft(path){try{const decoded=decodeURIComponent(path);return decoded===prefix||decoded.startsWith(prefix+'/')}catch{return false}}
export async function xlsxDraftRoute(request,env,authenticate){
 const path=new URL(request.url).pathname;
 if(env.XLSX_DEVICE_DRAFT_ENABLED!=='true'||!path.startsWith(prefix)||!assets.has(path.slice(prefix.length)))return new Response('Not found',{status:404,headers:h});
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:h});
 const actor=await authenticate(request,env);
 if(!actor)return new Response('Unauthorized',{status:401,headers:h});
 if(!Array.isArray(actor.roles)||!actor.roles.some(r=>roles.includes(r)))return new Response('Forbidden',{status:403,headers:h});
 // Canonical directory URLs retain relative module paths after authentication.
 if(path===prefix||path===prefix+'/index.html'){return new Response(null,{status:303,headers:{...h,location:prefix+'/'+new URL(request.url).search}})}
 const asset=await env.ASSETS.fetch(request);
 const headers=new Headers(asset.headers);
 for(const [key,value] of Object.entries(h))headers.set(key,value);
 // Prevent static asset canonicalization from redirecting to another origin.
 if(asset.status>=300&&asset.status<400){const loc=headers.get('location');if(!loc)return new Response('Not found',{status:404,headers:h});const dst=new URL(loc,request.url);if(dst.origin!==new URL(request.url).origin||!matchesXlsxDraft(dst.pathname))return new Response('Not found',{status:404,headers:h})}
 return new Response(asset.body,{status:asset.status,headers});
}
export function xlsxDraftLink(env,actor,url){
 if(env.XLSX_DEVICE_DRAFT_ENABLED!=='true'||!actor?.roles?.some(r=>roles.includes(r)))return null;
 const lang=['tr','en','de','fr'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'en';
 const label={tr:'Excel Fiyat Listesi',en:'Excel Price List',de:'Excel-Preisliste',fr:'Liste de prix Excel'}[lang];
 return {href:'/management-xlsx-draft/?lang='+lang,label}
}
