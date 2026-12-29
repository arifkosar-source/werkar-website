// Dedicated category selection, no mixed catalogue product grid on the entry screen.
(async()=>{await window.WKPublication.ready;
 const langs=['tr','en','de','fr'], page=location.pathname.split('/').pop()||'index.html';
 const q=new URLSearchParams(location.search);
 const lang=()=>{const k=q.get('lang')||window.werkarRequestedLanguage||document.documentElement.lang;return langs.includes(k)?k:'tr'};
 const txt=(...a)=>a[langs.indexOf(lang())];
 const models=Object.fromEntries(Object.entries(window.werkarShowroomModels||{}).map(([key,val])=>[key,Array.isArray(val)?window.WKPublication.allowedRows(val):val]));
 const labels=()=>({doors:txt('Kapılar','Doors','Türen','Portes'),windows:txt('Pencereler','Windows','Fenster','Fenêtres'),'winter-gardens':txt('Kış bahçesi','Winter gardens','Wintergärten','Jardins d’hiver')});
 const link=(key,brand)=>'product-detail.html?'+new URLSearchParams({lang:lang(),product:key,v:'20261226r6',...(brand?{brand}:{})})+'#specs';
 const brands={peksan:['doors','PEKSAN'],'kent-kapi-urban':['doors','Kent Kapı'],variodor:['doors','VarioDor'],'tali-doors':['doors','TALI DOORS'],enderpen:['windows','Enderpen']};
 function build(){
  const main=document.querySelector('main');if(!main)return;
  if(!['showroom.html','catalogues.html'].includes(page))return;
  const maker=window.WKPublication.knownVisible(q.get('maker'))?brands[q.get('maker')]:undefined;
  const category=q.get('product')||q.get('category');
  if(page==='catalogues.html'&&location.hash==='#products'){
   if(['doors','windows','winter-gardens'].includes(category)){
    const brand=maker?.[0]===category?maker[1]:q.get('maker')==='kleidco'?'KLEIDCO':undefined;
    location.replace(link(category,brand));return
   }
   if(maker){location.replace(link(...maker));return}
   // A generic or mixed-system manufacturer link must not expose old mixed model cards.
   location.replace('catalogues.html?'+new URLSearchParams({lang:lang(),v:'20261226r6'}));return
  }
  if(page==='catalogues.html'&&q.get('archive')==='1')return;
  if(page==='showroom.html'&&['#kapilar','#pencereler','#urun','#urun-peksan','#urun-kent'].includes(location.hash)){
   location.replace(link(location.hash==='#pencereler'?'windows':'doors',location.hash==='#urun-peksan'?'PEKSAN':location.hash==='#urun-kent'?'Kent Kapı':undefined));return
  }
  document.body.dataset.wkEntry=page==='showroom.html'?'showroom':page==='catalogues.html'?'catalogues':'home';
  let entry=document.getElementById('wk-category-entry');if(entry)entry.remove();
  entry=document.createElement('section');entry.id='wk-category-entry';entry.className='wk-category-entry';
  const heading=document.createElement('h2');heading.textContent=txt('İncelemek istediğiniz ürün grubunu seçin','Choose your product category','Produktgruppe auswählen','Choisissez votre catégorie de produits');entry.append(heading);
  const grid=document.createElement('div');grid.className='wk-category-entry-grid';entry.append(grid);
  for(const key of ['doors','windows','winter-gardens']){
   const a=document.createElement('a');a.href=link(key);a.className='wk-category-choice';a.dataset.category=key;
   const h=document.createElement('strong');h.textContent=labels()[key];a.append(h);
   const n=document.createElement('span');n.textContent=key==='winter-gardens'?txt('Sistem tanıtımı','System overview','Systemübersicht','Présentation du système'):((key==='doors'?models.doorModels?.length:models[key]?.length)||0)+' '+txt('katalog girdisi','catalogue entries','Katalogeinträge','entrées catalogue');a.append(n);
   const v=document.createElement('small');v.textContent=key==='winter-gardens'?txt('Katalog modeli henüz doğrulanmadı.','No catalogue model verified yet.','Noch kein Katalogmodell bestätigt.','Aucun modèle de catalogue vérifié à ce jour.'):[...new Set(((key==='doors'?models.doorModels:models[key])||[]).map(x=>x.brand))].join(' · ');a.append(v);
   const c=document.createElement('b');c.textContent=txt('Modelleri incele','Browse models','Modelle ansehen','Voir les modèles')+' →';a.append(c);grid.append(a)
  }
  if(page==='showroom.html'){
   const hero=document.getElementById('showroom');hero?.append(entry);
   document.querySelectorAll('nav a[href="#kapilar"],nav a[href="#pencereler"],nav a[href="#urun"]').forEach(a=>{
    if(a.getAttribute('href')==='#urun'){a.hidden=true;return}a.href=link(a.getAttribute('href')==='#kapilar'?'doors':'windows');
   });
  }else if(page==='catalogues.html'){
   const archive=document.createElement('a');archive.href='catalogues.html?'+new URLSearchParams({lang:lang(),archive:'1',v:'20261226r6'});archive.className='wk-original-archive';archive.textContent=txt('Orijinal üretici katalog belgeleri arşivi','Original manufacturer catalogue document archive','Archiv der Original-Herstellerkataloge','Archives des catalogues originaux des fabricants')+' →';entry.append(archive);
   document.querySelector('.wk-global-hero')?.after(entry);
  }

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
 if(page==='showroom.html')document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')queueMicrotask(()=>{q.set('lang',document.documentElement.lang);build()})});
 window.addEventListener('werkar:languagechange',build);
})();
