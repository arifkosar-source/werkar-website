'use strict';
(()=> {
 const alias=Object.freeze({
  'peksan':'peksan','kent kapı':'kent','kent kapi':'kent','kent-kapi-urban':'kent','kent':'kent',
  'variodor':'variodor','yildiz entegre · variodor':'variodor','tali doors':'tali','tali-doors':'tali','tali':'tali',
  'kleidco':'kleidco','enderpen':'enderpen','saray':'saray','kompen':'kompen','dortek':'dortek'
 });
 const norm=s=>String(s??'').trim().toLocaleLowerCase('tr').replace(/ı/g,'i');
 const ids=new Set(Object.values(alias));
 const identify=s=>{const k=norm(s);return Object.hasOwn(alias,k)?alias[k]:null};
 function modelBrand(s){
  const k=norm(s);
  for(const [a,id] of Object.entries(alias).sort((x,y)=>y[0].length-x[0].length)){
   if(k===a||k.startsWith(a+' '))return id;
  }
  if(/^(highline|klasline) classic/.test(k))return 'enderpen';
  return null;
 }
 function pathBrand(s){
  let p;try{p=new URL(s,location.href).pathname.toLowerCase()}catch{return null}
  const m=p.match(/\/catalogs\/(?:turkey|china)\/([^/]+)\//);if(m)return identify(m[1]);
  const file=p.split('/').pop()||'';
  if(p.includes('/images/')) {
   if(/^kent[-_]/.test(file))return 'kent';
   if(/^variodor[-_]|^werkar_variodor/.test(file))return 'variodor';
   if(/^peksan[-_]|^werkar_peksan/.test(file))return 'peksan';
   if(/^(?:werkar_)?kleidco[-_]|^werkar_(?:icon_75_d|panorama)/.test(file))return 'kleidco';
   if(/^(?:werkar_)?enderpen[-_]/.test(file))return 'enderpen';
   if(/^tali[-_]/.test(file))return 'tali';
   if(/^saray[-_]/.test(file))return 'saray';
  }return null;
 }
 let active=new Set(),sourceActive=new Set(),nameOnlyActive=new Set(),country='ZZ',available=false;
 const supported=['tr','en','de','fr'],homeFiles={tr:'1-index.html',en:'index.html',de:'de-index.html',fr:'fr-index.html'};
 const entryFile=location.pathname.split('/').pop()?.replace(/\.html$/,'')||'';
 const explicitLang=new URLSearchParams(location.search).get('lang');
 let previousPreference=null;try{previousPreference=localStorage.getItem('werkarLang')}catch{}
 const firstGenericHome=(!entryFile||entryFile==='index')&&!location.hash&&!supported.includes(explicitLang)&&!supported.includes(previousPreference);
 function chooseInitialLanguage(){
  if(!firstGenericHome)return;
  const language=({TR:'tr',CA:'en',US:'en',DE:'de',AT:'de',FR:'fr'})[country]||supported.find(l=>String(navigator.language||'').slice(0,2).toLowerCase()===l)||'en';
  if(language==='en')return;
  try{localStorage.setItem('werkarLang',language)}catch{}
  const u=new URL(location.href);u.pathname=u.pathname.replace(/[^/]*$/,homeFiles[language]);u.searchParams.set('lang',language);location.replace(u.href);
 }
 const visible=b=>{const id=identify(b)||b;return ids.has(id)&&active.has(id)};
 const knownVisible=b=>{const id=identify(b);return id?visible(id):true};
 const isModelVisible=s=>{const id=modelBrand(s);return id?visible(id):true};
 const visiblePath=s=>{const id=pathBrand(s);return id?visible(id):true};
 const endpoint='https://werkar-management-production.arifkosar.workers.dev/api/public/supplier-publication?v=20261230p1';
 const fetchPolicy=async()=>{try{
  const r=await fetch(endpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('Unavailable');const data=await r.json();
  if(!Array.isArray(data.visible)||data.visible.some(x=>!ids.has(x)||x==='dortek')||typeof data.country!=='string')throw Error('Invalid policy');
  active=new Set(data.visible);
  sourceActive=new Set(Array.isArray(data.sourceVisible)?data.sourceVisible.filter(x=>active.has(x)&&ids.has(x)&&x!=='dortek'):[]);nameOnlyActive=new Set(Array.isArray(data.nameOnlyVisible)?data.nameOnlyVisible.filter(x=>x==='dortek'):[]);country=data.country;available=true;
 }catch{active=new Set();sourceActive=new Set();nameOnlyActive=new Set();available=false;}};
 const style=document.createElement('style');style.textContent='[data-wk-publication-hidden]{display:none!important} html.wk-publication-pending [data-maker]:not([data-maker="archiline"]),html.wk-publication-pending [data-brand]{visibility:hidden!important} html.wk-publication-direct-pending body{visibility:hidden!important}';document.head.append(style);
 document.documentElement.classList.add('wk-publication-pending'); const direct=pathBrand(location.href);
 if(direct)document.documentElement.classList.add('wk-publication-direct-pending');
 function mark(node){if(node.nodeType!==1)return;
  const own=node.getAttribute('data-maker')||node.getAttribute('data-brand');
  if(node.tagName==='OPTION'&&identify(node.value)&&!visible(node.value)){const parent=node.parentElement;const selected=node.selected;node.remove();if(selected&&parent?.tagName==='SELECT'){parent.selectedIndex=0;parent.dispatchEvent(new Event('change'));}return}
  const id=own&&identify(own);
  const itemId=id||((node.tagName==='A'||node.tagName==='IMG')?pathBrand(node.getAttribute(node.tagName==='A'?'href':'src')):null);
  if(itemId&&!visible(itemId)){node.setAttribute('data-wk-publication-hidden','');if(node.tagName==='A')node.setAttribute('aria-hidden','true');}
  else if(node.hasAttribute('data-wk-publication-hidden')){node.removeAttribute('data-wk-publication-hidden');node.removeAttribute('aria-hidden');}
 }
 function scan(root=document){if(root!==document)mark(root);root.querySelectorAll?.('[data-maker],[data-brand],a[href],img[src],option[value]').forEach(mark)}
 function blockedPage(){
  const lang=new URLSearchParams(location.search).get('lang')||document.documentElement.lang||'en';
  const t={tr:['Bu katalog şu anda yayımlanmıyor.','Ana sayfaya dön'],en:['This catalogue is currently unavailable.','Return to home'],de:['Dieser Katalog ist derzeit nicht verfügbar.','Zur Startseite'],fr:['Ce catalogue est actuellement indisponible.','Retour à l’accueil']}[lang]||['This catalogue is currently unavailable.','Return to home'];
  const main=document.createElement('main');main.style.cssText='max-width:42rem;margin:4rem auto;padding:1.5rem;font:16px system-ui,sans-serif;color:#222';const h=document.createElement('h1');h.textContent=t[0];const a=document.createElement('a');a.textContent=t[1];const base=location.pathname.split('/catalogs/')[0];a.href=base+'/1-index.html?lang='+encodeURIComponent(lang);main.append(h,a);document.body.replaceChildren(main);
 }
 const ready=fetchPolicy().then(()=>{
  chooseInitialLanguage();
  const start=()=>{if(direct&&!visible(direct)){blockedPage();document.documentElement.classList.remove('wk-publication-direct-pending','wk-publication-pending');return}
   scan();document.documentElement.classList.remove('wk-publication-direct-pending','wk-publication-pending');
   new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')mark(r.target);else for(const n of r.addedNodes)if(n.nodeType===1)scan(n)}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-brand','data-maker','href','src']});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();return available;
 });
 window.WKPublication=Object.freeze({ready,visible,knownVisible,isModelVisible,visiblePath,nameOnlyVisible:b=>nameOnlyActive.has(identify(b)||b),sourceVisible:b=>sourceActive.has(identify(b)||b),sourceVisiblePath:s=>sourceActive.has(pathBrand(s)),identify,modelBrand,pathBrand,get country(){return country},get available(){return available},allowedRows:rows=>(rows||[]).filter(r=>r?.brand&&visible(r.brand)),allowedBrands:()=>[...active]});
})();
