document.addEventListener('DOMContentLoaded',()=>{
 const cards=window.werkarPublicCards;
 if(!cards?.length)return;
 const lang=window.werkarRequestedLanguage||'en';
 const t=(en,tr,de,fr)=>({en,tr,de,fr}[lang]||en);
 const labels={
 'İç kapı':t('Interior door','İç kapı','Innentür','Porte intérieure'),
 'Kapı':t('Door','Kapı','Tür','Porte'),
 'Kilit':t('Lock','Kilit','Schloss','Serrure'),
 'Alüminyum sistem':t('Aluminium system','Alüminyum sistem','Aluminiumsystem','Système aluminium'),
 'Katlanır kapı':t('Folding door','Katlanır kapı','Falttür','Porte pliante'),
 'PVC profil':t('PVC profile','PVC profil','PVC-Profil','Profilé PVC'),
 'Ahşap kaplama':t('Wood veneer','Ahşap kaplama','Holzfurnier','Placage bois'),
 'Opsiyonel donanım':t('Optional hardware','Opsiyonel donanım','Zubehör','Accessoires'),
 'Sürme':t('Sliding','Sürme','Schiebesystem','Coulissant'),
 'Cephe':t('Façade','Cephe','Fassade','Façade'),
 'Doğrama':t('Windows & doors','Doğrama','Fenster und Türen','Menuiserie'),
 'Lake':t('Lacquer','Lake','Lack','Laque'),
 'Melamin':t('Melamine','Melamin','Melamin','Mélamine'),
 'Laminant':t('Laminate','Laminant','Laminat','Stratifié'),
 'PVC membran':t('PVC membrane','PVC membran','PVC-Membran','Membrane PVC')
 };
 const node=(tag,text,parent)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
 const byId=id=>document.getElementById(id),maker=byId('maker'),origin=byId('origin');
 const grid=document.querySelector('.wk-global-grid'),filters=document.querySelector('.wk-global-filters');
 const bar=document.createElement('div');bar.className='wk-switch';filters.before(bar);
 const books=node('button',t('Catalogues','Kataloglar','Kataloge','Catalogues'),bar);
 const products=node('button',t('Products','Ürünler','Produkte','Produits')+' · '+cards.length,bar);
 const panel=document.createElement('div');panel.id='product-library';grid.after(panel);
 const search=node('input','',panel);search.type='search';
 search.placeholder=t('Search by model, series or code','Model, seri veya kod ara','Modell, Serie oder Code suchen','Rechercher un modèle, une série ou un code');
 search.setAttribute('aria-label',search.placeholder);
 const count=node('p','',panel);count.setAttribute('role','status');
 const list=node('div','',panel);
 const dialog=node('dialog','',document.body);dialog.id='product-view';
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s.-]/g,'').replaceAll('ı','i');
 const catalogues=[...grid.querySelectorAll('[data-maker]')];
 function show(brand,code,name,file,url){
   dialog.replaceChildren();
   const close=node('button','×',dialog);
   close.setAttribute('aria-label',t('Close','Kapat','Schließen','Fermer'));close.onclick=()=>dialog.close();
   node('small',brand,dialog);node('h2',code,dialog);node('p',name,dialog);
   const img=node('img','',dialog);img.src='images/catalogue-products/'+file;img.alt=code;
   const page=url.split('/').pop().split('.')[0];
   const link=node('a',t('Original page','Orijinal sayfa','Originalseite','Page originale')+' '+page+' ↗',dialog);
   link.href=url;link.target='_blank';link.rel='noopener';
   if(brand==='Enderpen')node('p',t('Series image','Seri görseli','Serienbild','Illustration de série'),dialog);
   dialog.showModal();dialog.scrollTop=0;
 }
 function render(){
   if(panel.hidden)return;
   list.replaceChildren();
   const makers=new Set(catalogues.filter(c=>!c.hidden).map(c=>c.dataset.maker));
   const q=fold(search.value);
   for(const [id,brand,code,series,model,file,url] of cards){
     const name=[labels[series]||series,labels[model]||model].join(' · ');
     if(!makers.has(id)||!fold([brand,code,name].join(' ')).includes(q))continue;
     const btn=node('button','',list),img=node('img','',btn);
     img.loading='lazy';img.src='images/catalogue-products/'+file;img.alt='';
     node('small',brand,btn);node('strong',code,btn);node('span',name,btn);
     btn.onclick=()=>show(brand,code,name,file,url);
   }
   count.textContent=list.childElementCount?list.childElementCount+' / '+cards.length:t('No matching products.','Eşleşen ürün bulunamadı.','Keine Treffer.','Aucun résultat.');
 }
 function mode(active){
   books.setAttribute('aria-pressed',String(!active));products.setAttribute('aria-pressed',String(active));
   panel.hidden=!active;grid.classList.toggle('wk-books-off',active);byId('wk-empty').classList.toggle('wk-books-off',active);
   render();
 }
 function route(){mode(location.hash==='#products')}
 function choose(active){
   history.pushState(null,'',active?'#products':location.pathname+location.search);mode(active)
 }
 books.onclick=()=>choose(false);products.onclick=()=>choose(true);
 window.addEventListener('hashchange',route);
 for(const field of [maker,origin])field.addEventListener('change',render);
 search.oninput=render;route();
});
