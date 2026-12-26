// Version only the public customer catalogue routes, not source documents, mail links or forms.
(()=>{const version='20261226r3',routes=new Set(['1-index.html','index.html','de-index.html','fr-index.html','products.html','catalogues.html','showroom.html','product-detail.html']),base=new URL('.',location.href);
 function refresh(a){const raw=a.getAttribute('href');if(!raw||raw.startsWith('#'))return;let u;try{u=new URL(raw,location.href)}catch{return}if(u.origin!==base.origin||new URL('.',u).pathname!==base.pathname||!routes.has(u.pathname.split('/').pop()))return;if(u.pathname.endsWith('/product-detail.html')&&!u.hash&&['doors','windows','winter-gardens'].includes(u.searchParams.get('product')))u.hash='specs';u.searchParams.set('v',version);if(a.href!==u.href)a.href=u.href}
 function refreshAll(){document.querySelectorAll('a[href]').forEach(refresh)}
 document.addEventListener('DOMContentLoaded',refreshAll);document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a)refresh(a)},true)
 window.addEventListener('werkar:languagechange',refreshAll)
})();
