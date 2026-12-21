document.addEventListener('DOMContentLoaded',()=>{
 const cards=window.werkarPublicCards;
 if(!cards?.length)return;
 const lang=window.werkarRequestedLanguage||'en';
 const t=(en,tr,de,fr)=>({en,tr,de,fr}[lang]||en);
 const varioModels=window.werkarVarioModels||[];
 const total=cards.length+varioModels.length;
 const seriesLabels={mono:'Mono Lake 2026',premium:'Alize Premium',alize:'Alize',classic:t('Classic','Klasik','Klassik','Classique')};
 const colour={
  pearl:t('Pearly White','İnci Beyaz','Perlweiß','Blanc nacré'),beige:t('Natural Beige','Doğal Bej','Naturbeige','Beige naturel'),
  silk:t('Silk Gray','İpek Gri','Seidengrau','Gris soie'),natural:t('Natural Gray','Naturel Gri','Naturgrau','Gris naturel'),
  white:t('Lacquer White','Lake Beyaz','Lackweiß','Blanc laqué'),belize:t('Belize Blue','Belize Mavi','Belizeblau','Bleu Belize'),
  soft:t('Soft Beige','Soft Bej','Soft-Beige','Beige doux'),khaki:t('Khaki Gray','Haki Gri','Khakigrau','Gris kaki'),
  cosmic:t('Cosmic Gray','Kozmik Gri','Kosmischgrau','Gris cosmique'),anthracite:t('Modern Anthracite','Modern Antrasit','Modernes Anthrazit','Anthracite moderne'),
  cream:t('Avola Cream','Avola Krem','Avola-Creme','Avola crème'),opera:t('Opera Walnut','Opera Ceviz','Opera-Nussbaum','Noyer Opera'),
  redWalnut:t('Red Walnut','Kızıl Ceviz','Roter Nussbaum','Noyer rouge'),rattan:t('Red Walnut / Cane','Kızıl Ceviz / Hasır','Roter Nussbaum / Geflecht','Noyer rouge / Cannage'),
  edition:t('Catalogue model','Katalog modeli','Katalogmodell','Modèle du catalogue')
 };
 const solid=t('Solid','Camsız','Ohne Verglasung','Sans vitrage');
 const glazed=t('Glazed','Camlı','Mit Verglasung','Vitrée');
 const sectionName=t('Series','Seri','Serie','Série');
 const labels={
 'İç kapı':t('Interior door','İç kapı','Innentür','Porte intérieure'),
 'Kapı':t('Door','Kapı','Tür','Porte'),
 'Kilit':t('Lock','Kilit','Schloss','Serrure'),
 'Alüminyum sistem':t('Aluminium system','Alüminyum sistem','Aluminiumsystem','Système aluminium'),
 'Katlanır kapı':t('Folding door','Katlanır kapı','Falttür','Porte pliante'),
 'PVC profil':t('PVC profile','PVC profil','PVC-Profil','Profilé PVC'),
 'Panel':t('Panel','Panel','Paneel','Panneau'),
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
 const products=node('button',t('Products','Ürünler','Produkte','Produits')+' · '+total,bar);
 const panel=document.createElement('div');panel.id='product-library';grid.after(panel);
 const search=node('input','',panel);search.type='search';
 search.placeholder=t('Search by model, series or code','Model, seri veya kod ara','Modell, Serie oder Code suchen','Rechercher un modèle, une série ou un code');
 search.setAttribute('aria-label',search.placeholder);
 const seriesFilter=node('select','',panel);seriesFilter.setAttribute('aria-label',sectionName);
 const seriesByMaker=new Map([
   ['variodor',Object.entries(seriesLabels)],
   ['peksan',Array.from(new Set(cards.filter(card=>card[0]==='peksan').map(card=>card[3])),key=>[key,labels[key]||key])],
   ['kent-kapi-urban',Array.from(new Set(cards.filter(card=>card[0]==='kent-kapi-urban').map(card=>card[4])),key=>[key,key])]
 ]);
 function syncSeries(){
   if(seriesFilter.dataset.maker===maker.value)return;
   seriesFilter.dataset.maker=maker.value;
   const kent=maker.value==='kent-kapi-urban';
   seriesFilter.setAttribute('aria-label',kent?t('Collection','Koleksiyon','Kollektion','Collection'):sectionName);
   seriesFilter.replaceChildren(new Option(kent?t('All collections','Tüm koleksiyonlar','Alle Kollektionen','Toutes les collections'):t('All series','Tüm seriler','Alle Serien','Toutes les séries'),''));
   for(const [key,name] of seriesByMaker.get(maker.value)||[])seriesFilter.add(new Option(name,key));
   seriesFilter.hidden=!seriesByMaker.get(maker.value)?.length;
 }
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
   if(brand==='PEKSAN'||brand==='Kent Kapı'){
     node('p',t('Colour and glazing options are confirmed per model and project.','Renk ve cam seçenekleri model ve proje bazında doğrulanır.','Farb- und Verglasungsoptionen werden je Modell und Projekt bestätigt.','Les options de couleur et de vitrage sont confirmées par modèle et par projet.'),dialog);
   }
   if(brand==='Enderpen')node('p',t('Series image','Seri görseli','Serienbild','Illustration de série'),dialog);
   dialog.showModal();dialog.scrollTop=0;
 }
 function showVario(model){
   dialog.replaceChildren();
   const close=node('button','×',dialog);
   close.setAttribute('aria-label',t('Close','Kapat','Schließen','Fermer'));close.onclick=()=>dialog.close();
   node('small','Yıldız Entegre · VarioDor · '+seriesLabels[model.series],dialog);
   node('h2',model.name,dialog);
   node('p',t('Interior door','İç kapı','Innentür','Porte intérieure')+(model.glazed?' · '+solid+' / '+glazed:''),dialog);
   if(model.photo){
     const img=node('img','',dialog);img.src='images/catalogue-products/'+model.photo;img.alt=model.name+(model.photoColour?' · '+colour[model.photoColour]:'');
     node('small',t('Catalogue image','Katalog görseli','Katalogabbildung','Image du catalogue')+' · '+t('Page','Sayfa','Seite','Page')+' '+model.photoPage,dialog);
   }

   const links=node('ul','',dialog);links.className='wk-vario-model-links';
   const appendLink=(label,url,external=false)=>{
     const link=node('a',label,node('li','',links));link.href=url;
     if(external){link.target='_blank';link.rel='noopener noreferrer'}
   };
   const pageLabel=t('Catalogue page','Katalog sayfası','Katalogseite','Page du catalogue');
   for(const variant of model.variants)appendLink((colour[variant.key]||variant.key)+' · '+pageLabel+' '+variant.page,'catalogs/turkey/variodor/'+model.reader+'?'+new URLSearchParams({lang,page:String(variant.page)}));
   if(model.links){
     const detail=t('Manufacturer product page','Üreticinin ürün sayfası','Produktseite des Herstellers','Page produit du fabricant');
     appendLink(detail+(model.links.glass?' · '+solid:''),model.links.solid,true);
     if(model.links.glass)appendLink(detail+' · '+glazed,model.links.glass,true);
   }
   node('p',t('Specifications, options and availability are confirmed per project.','Teknik özellikler, seçenekler ve temin durumu proje bazında doğrulanır.','Technische Angaben, Optionen und Verfügbarkeit werden projektbezogen bestätigt.','Les caractéristiques, options et disponibilités sont confirmées pour chaque projet.'),dialog);
   dialog.showModal();dialog.scrollTop=0;
 }
 function render(){
   if(panel.hidden)return;
   list.replaceChildren();
   const makers=new Set(catalogues.filter(c=>!c.hidden).map(c=>c.dataset.maker));
   const q=fold(search.value);
   syncSeries();
   for(const [id,brand,code,series,model,file,url] of cards){
     const name=[labels[series]||series,labels[model]||model].join(' · ');
     const activeSeries=maker.value===id?seriesFilter.value:'';
     if(!makers.has(id)||(activeSeries&&activeSeries!==(id==='kent-kapi-urban'?model:series))||!fold([brand,code,name,series,model].join(' ')).includes(q))continue;
     const btn=node('button','',list),img=node('img','',btn);
     img.loading='lazy';img.src='images/catalogue-products/'+file;img.alt='';
     node('small',brand,btn);node('strong',code,btn);node('span',name,btn);
     btn.onclick=()=>show(brand,code,name,file,url);
   }
   if(makers.has('variodor'))for(const model of varioModels){
     const summary=seriesLabels[model.series]+(model.glazed?' · '+solid+' / '+glazed:'');
     if(maker.value==='variodor'&&seriesFilter.value&&seriesFilter.value!==model.series)continue;
     if(!fold(['Yıldız Entegre','VarioDor',model.name,summary,...model.variants.map(v=>colour[v.key])].join(' ')).includes(q))continue;
     const btn=node('button','',list);btn.className='wk-vario-model-card';
     if(model.photo){
       const img=node('img','',btn);img.src='images/catalogue-products/'+model.photo;img.alt='';img.loading='lazy';
     }

     node('small','Yıldız Entegre · VarioDor',btn);
     node('strong',model.name,btn);
     node('span',t('Interior door','İç kapı','Innentür','Porte intérieure')+' · '+summary,btn);
     node('span',t('View model','Modeli incele','Modell ansehen','Voir le modèle')+' →',btn).className='wk-vario-model-cta';
     btn.onclick=()=>showVario(model);
   }
   count.textContent=list.childElementCount?list.childElementCount+' / '+total:t('No matching products.','Eşleşen ürün bulunamadı.','Keine Treffer.','Aucun résultat.');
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
 search.oninput=seriesFilter.onchange=render;
 const initialMaker=new URLSearchParams(location.search).get('maker');
 if(location.hash==='#products'&&Array.from(maker.options).some(option=>option.value===initialMaker)){
   maker.value=initialMaker;
   maker.dispatchEvent(new Event('change'));
 }
 route();
});
