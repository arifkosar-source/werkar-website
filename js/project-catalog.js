(()=>{
 const form=document.getElementById("products-form"), link=document.getElementById("project_products-form");
 const lang=new URLSearchParams(location.search).get("lang")||document.documentElement.lang;
 const t=(tr,en,fr,de)=>({tr,en,fr,de}[lang]||en);
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const root=node("div",""), dialog=node("dialog",""),grid=node("div",""), filters=node("div","");
 root.id="wk-browser";dialog.id="wk-detail";grid.id="wk-grid";filters.className="wk-filters";
 const search=node("input",""), maker=node("select",""), count=node("p","");
 search.type="search";search.placeholder=t("Kod, model veya seri","Code, model or series","Code, modèle ou série","Code, Modell oder Serie");
 search.setAttribute("aria-label",search.placeholder);
 maker.add(new Option(t("Tüm firmalar","All brands","Toutes les marques","Alle Marken"),""));
 maker.setAttribute("aria-label",maker.options[0].text);
 for(const brand of new Set(window.werkarCatalog.map(p=>p.brand)))maker.add(new Option(brand,brand));
 filters.append(search,maker);root.append(filters,count,grid);form.before(root);document.body.append(dialog);
 let data,project,write,showEntry;
 const fold=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\s.-]/g,"").replaceAll("ı","i");
 const image=p=>{
   const img=node("img","");img.src="images/project-catalog/"+p.id+".jpg";img.alt=p.code;img.loading="lazy";return img;
 };
 function action(title,fn){
   const b=node("button",title);b.type="button";b.onclick=fn;dialog.append(b);
 }
 function detail(p,saved,linked){
   dialog.replaceChildren();
   action(t("Kapat","Close","Fermer","Schließen"),()=>dialog.close());
   dialog.append(image(p),node("h3",p.brand+" · "+p.code),node("p",[p.series,p.model,p.info,p.sku].filter(Boolean).join(" · ")));
   if(saved)dialog.append(node("p",[saved.name,saved.technical_specs].filter(Boolean).join(" · ")));
   for(const [url,title] of [[p.source,t("Katalog","Catalogue","Catalogue","Katalog")+" · "+p.page],[p.extra,t("Teknik belge","Technical sheet","Fiche technique","Datenblatt")]]){
     if(url){const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener";dialog.append(a)}
   }
   if(p.code==="PKS 012"){
     dialog.append(node("p",t("İki seride aynı kod var. Üretici teyidi gerekli.","Duplicate code. Verify series with manufacturer.","Code en double. Vérifier la série.","Doppelter Code. Serie prüfen.")));
   }else if(!saved&&write.includes("products")){
     action(t("Ürün formunu doldur","Fill product form","Remplir la fiche","Produktformular ausfüllen"),()=>{
       const fields={sku:p.sku,name:p.brand+" "+p.series+" · "+p.code,model:p.code,technical_specs:[p.model,p.info].filter(Boolean).join(" · "),catalogue_url:p.source,image_url:new URL(image(p).src).href};
       if(Object.keys(fields).some(k=>form.elements[k].value)&&!confirm(t("Ürün alanları değiştirilsin mi?","Replace product fields?","Remplacer les champs ?","Felder ersetzen?")))return;
       for(const [k,v] of Object.entries(fields))form.elements[k].value=v;
       const category=p.brand==="Enderpen"?"PVC Fenestration Systems":p.brand==="KLEIDCO"?"Aluminium Façade & Fenestration":"08 - Openings - Doors & Windows";
       form.elements.category.dispatchEvent(new CustomEvent("werkar:category",{detail:category}));
       dialog.close();form.scrollIntoView({block:"center"});form.elements.sku.focus();
     });
   }else if(saved&&!linked&&project&&data.project_products&&write.includes("project_products")&&
     Array.from(link.elements.product_id.options).some(o=>o.value===saved.id)){
     action(t("Proje formuna aktar","Fill project form","Remplir le projet","Projektformular ausfüllen")+" · "+project.name,()=>{
       dialog.close();showEntry();
       link.elements.project_id.value=project.id;
       link.elements.product_id.value=saved.id;
       link.elements.product_id.dispatchEvent(new Event("change",{bubbles:true}));
       link.elements.quantity.value="1";link.elements.unit.value="pcs";
       link.scrollIntoView({block:"center"});link.elements.quantity.focus();
     });
   }
   dialog.showModal();dialog.scrollTop=0;
 }
 const previews=[link,document.getElementById("quotation_lines-form")].map(target=>{
   const select=target.elements.product_id,preview=node("button","");
   preview.type="button";preview.hidden=true;preview.className="wk-preview";
   select.closest("label").after(preview);
   function refresh(){
     preview.replaceChildren();preview.hidden=true;preview.onclick=null;
     const row=data?.products?.find(item=>item.id===select.value);
     const card=row&&window.werkarCatalog.find(item=>item.sku===row.sku.toUpperCase());
     if(!card)return;
     preview.append(image(card),node("span",card.brand+" · "+card.code+" · "+card.series));
     preview.hidden=false;preview.onclick=()=>detail(card,row,true);
   }
   select.addEventListener("change",refresh);
   target.addEventListener("reset",()=>queueMicrotask(refresh));
   return refresh;
 });
 function render(){
   previews.forEach(refresh=>refresh());
   grid.replaceChildren();if(!data?.products)return;
   const existing=new Map(data.products.map(row=>[row.sku.toUpperCase(),row]));
   const assigned=new Set((data.project_products||[]).filter(r=>r.project_id===project?.id).map(r=>r.product_id));
   for(const p of window.werkarCatalog){
     if(maker.value&&maker.value!==p.brand)continue;
     if(!fold([p.brand,p.model,p.code,p.series,p.sku].join(" ")).includes(fold(search.value)))continue;
     const saved=existing.get(p.sku),linked=saved&&assigned.has(saved.id);
     const b=node("button","");b.type="button";
     b.append(image(p),node("small",p.brand+" · "+p.series),node("strong",p.code),node("small",p.model));
     if(saved)b.append(node("b",linked?t("Projede","In project","Dans le projet","Im Projekt"):t("Kayıtlı","Saved","Enregistré","Gespeichert")));
     b.title=[p.info,p.model,p.sku].filter(Boolean).join(" · ");
     b.onclick=()=>detail(p,saved,linked);grid.append(b);
   }
   count.textContent=(project?.name||"")+" · "+grid.childElementCount+" / "+window.werkarCatalog.length;
 }
 search.oninput=maker.onchange=render;
 window.werkarCatalogUI={
   update(records,active,allowed,show){dialog.close();data=records;project=active;write=allowed;showEntry=show;render()},
   clear(){dialog.close();dialog.replaceChildren();data=project=null;search.value=maker.value=count.textContent="";render()}
 };
})();

// Public portfolio references stay separate from customer and cost records.
(()=>{
 const anchor=document.getElementById('project-summary-empty');
 if(!anchor)return;
 const requested=new URLSearchParams(location.search).get('lang')||document.documentElement.lang;
 const lang=['tr','fr','de','en'].includes(requested)?requested:'en';
 const t=(tr,en,fr,de)=>({tr,en,fr,de}[lang]);
 const element=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const details=element('details');
 details.id='portfolio';
 const heading=t('Referans galerisi','Portfolio','Galerie de références','Referenzgalerie');
 details.append(element('summary',heading));
 anchor.after(details);
 const site='https://werkar-website.arifkosar.workers.dev/';
 const link=(href,label)=>Object.assign(element('a',label),{href,target:'_blank',rel:'noopener noreferrer'});
 function render(items){
   const fr={windows:'Fenêtres et vitrages','sliding-folding':'Systèmes coulissants et pliants',
     'stairs-railings':'Garde-corps en verre','winter-gardens':'Jardins d’hiver',
     'office-partitions':'Cloisons de bureau','aluminium-fences-garden':'Clôtures et jardins en aluminium'};
   const category=p=>({tr:p.categoryTr,en:p.categoryEn,de:p.categoryDe,fr:fr[p.product]}[lang]||p.categoryEn);
   const select=element('select'), search=element('input'), count=element('p'), grid=element('div');
   grid.className='reference-grid';
   count.role='status';
   search.type='search';
   search.placeholder=t('WK kodu ara','Search WK code','Chercher un code WK','WK-Code suchen');
   search.setAttribute('aria-label',search.placeholder);
   const all=t('Tüm kategoriler','All categories','Toutes les catégories','Alle Kategorien');
   select.setAttribute('aria-label',all);
   select.add(new Option(all,''));
   for(const [id,name] of new Map(items.map(p=>[p.category,category(p)])))select.add(new Option(name,id));
   details.append(element('p',t('Bu görseller örnektir. Müşteri projeleri ayrı kaydedilir.','These photos are examples. Customer projects are recorded separately.','Ces photos sont des exemples. Les projets clients sont enregistrés séparément.','Diese Fotos sind Beispiele. Kundenprojekte werden separat erfasst.')),select,search,count,grid);
   function filter(){
     const query=search.value.trim().toUpperCase();
     const cards=[];
     for(const item of items){
       if(select.value&&select.value!==item.category)continue;
       const ref=reference(item);
       if(!ref.includes(query))continue;
       const path=['images','projects',item.category,...item.file.split('/')].map(encodeURIComponent).join('/');
       const photo=link(site+path,ref);
       const image=element('img');
       Object.assign(image,{alt:category(item),loading:'lazy',decoding:'async',referrerPolicy:'no-referrer',src:photo.href});
       photo.prepend(image);
       const card=element('article');
       card.append(photo,link(site+'product-detail.html?product='+encodeURIComponent(item.product)+'&lang='+lang,category(item)+' ↗'));
       cards.push(card);
     }
     grid.replaceChildren(...cards);
     count.textContent=cards.length+' / '+items.length;
   }
   search.oninput=select.onchange=filter;
   filter();
 }
 // Same code as the public enquiry form in projects-auto-gallery.js.
  function reference(item){
    let hash=2166136261;
    for(const char of item.category+'/'+item.file){
      hash=Math.imul(hash^char.codePointAt(0),16777619);
    }
    return 'WK-'+(hash>>>0).toString(16).toUpperCase().padStart(8,'0');
  }
 let loaded=false;
 details.ontoggle=()=>{
   if(!details.open||loaded)return;
   loaded=true;
   const script=element('script');
   script.src='js/projects-gallery-data.js';
   const fallback=()=>details.append(link(site+'projects.html?lang='+lang,heading+' ↗'));
   script.onerror=fallback;
   script.onload=()=>window.WERKAR_PROJECTS?.length?render(window.WERKAR_PROJECTS):fallback();
   document.head.append(script);
 };
})();
