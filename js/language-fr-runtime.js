(()=>{
const D=window.WERKAR_FR||{}, home={en:'index.html',tr:'1-index.html',de:'de-index.html',fr:'fr-index.html'}, file=location.pathname.split('/').pop(), isHome=Object.values(home).includes(file), lang=window.werkarRequestedLanguage;
const translate=s=>D[s]||s;
function store(l){try{localStorage.setItem('werkarLang',l)}catch(e){}}
function urlFor(h,l){const u=new URL(h,location.href);if(u.origin!==location.origin||!u.pathname.endsWith('.html'))return h;const f=u.pathname.split('/').pop();if(Object.values(home).includes(f))u.pathname=u.pathname.replace(/[^/]+$/,home[l]);u.searchParams.set('lang',l);return u.href;}
function switchTo(l){store(l);location.href=urlFor(isHome?home[l]:location.href,l);}
function apply(){if(lang!=='fr')return;store('fr');if(document.documentElement.lang!=='fr')document.documentElement.lang='fr';const title=translate(document.title);if(document.title!==title)document.title=title;
 document.querySelectorAll('[data-en]').forEach(el=>{const k=el.dataset.en,v=D[k];if(!v)return;el.dataset.fr=v;if(el.tagName==='META')el.content=v;else if(el.tagName==='IMG')el.alt=v;else if(!el.children.length&&el.textContent!==v)el.textContent=v;});
 document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(el=>{for(const a of ['placeholder','aria-label','title','alt'])if(el.hasAttribute(a)&&D[el.getAttribute(a)])el.setAttribute(a,D[el.getAttribute(a)]);});
 if(typeof catalog!=='undefined'&&typeof item!=='undefined'){const p=catalog[item]||catalog.doors;for(const [id,k] of [['productTitle','en'],['productDesc','descEn'],['overview','overviewEn']]){const e=document.getElementById(id);if(e)e.textContent=translate(p[k]);}}
 document.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(!a.matches('.nav-tools a.lang,.wk-picker a')&&h&&!h.startsWith('#')&&!/^(https?:|mailto:|tel:)/i.test(h))a.href=urlFor(h,'fr');});
 document.querySelectorAll('.lang button,.legal-lang button,.nav-tools a.lang').forEach(b=>b.classList.toggle('active',b.id==='frBtn'||b.getAttribute('aria-label')==='Français'));
 document.querySelectorAll('img[src*="/brand/werkar-logo-"][src$=".svg"]').forEach(img=>{img.src=img.getAttribute('src').replace(/-(en|tr|de|fr)(\.svg)$/,'$2').replace(/\.svg$/,'-fr.svg');img.alt='WERKAR — Portes, fenêtres et solutions architecturales';});
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){if(n.parentElement.closest('script,style,textarea,button#frBtn,.wk-picker'))continue;const k=n.nodeValue.trim();if(D[k]&&D[k]!==k)n.nodeValue=n.nodeValue.replace(k,D[k]);}
}
document.addEventListener('click',e=>{const b=e.target.closest('#frBtn,#tr,#trBtn,#en,#enBtn,#de,#deBtn,.nav-tools a.lang');if(b){const l=({'Français':'fr','Türkçe':'tr','English':'en','Deutsch':'de'})[b.getAttribute('aria-label')]||b.id.replace('Btn','');if(l==='fr'||lang==='fr'){e.preventDefault();e.stopImmediatePropagation();switchTo(l);return;}}if(lang==='fr'){const a=e.target.closest('a[href]');if(a&&!a.matches('.nav-tools a.lang,.wk-picker a')&&!a.getAttribute('href').startsWith('#')){const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname.endsWith('.html'))a.href=urlFor(a.href,'fr');}}},true);
function start(){if(lang!=='fr')return;apply();window.dispatchEvent(new Event('werkar:languagechange'));apply();const observer=new MutationObserver(()=>{observer.disconnect();apply();observer.observe(document.body,{childList:true,subtree:true});});observer.observe(document.body,{childList:true,subtree:true});}
document.addEventListener('DOMContentLoaded',start);window.addEventListener('pageshow',apply);
})();
