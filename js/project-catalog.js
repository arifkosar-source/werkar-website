(()=>{
 const form=document.getElementById("products-form"), link=document.getElementById("project_products-form");
 const lang=new URLSearchParams(location.search).get("lang")||document.documentElement.lang;
 const t=(tr,en,fr,de)=>({tr,en,fr,de}[lang]||en);
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const root=node("div",""), dialog=node("dialog",""),grid=node("div",""), filters=node("div","");
 root.id="wk-browser";dialog.id="wk-detail";grid.id="wk-grid";filters.className="wk-filters";
 const search=node("input",""), maker=node("select",""), count=node("p","");
 search.type="search";search.placeholder=t("Kod, model veya tedarikçi","Code, model or supplier","Code, modèle ou fournisseur","Code, Modell oder Lieferant");
 search.setAttribute("aria-label",search.placeholder);
 maker.add(new Option(t("Tüm firmalar","All brands","Toutes les marques","Alle Marken"),""));
 maker.setAttribute("aria-label",maker.options[0].text);
 for(const brand of new Set(window.werkarCatalog.map(p=>p.brand)))maker.add(new Option(brand,brand));
 const scope=node("select"), supplier=node("select");
 scope.setAttribute("aria-label",t("Ürün durumu","Product status","État du produit","Produktstatus"));
 for(const [key,label] of [
   ["",t("Tüm ürünler","All products","Tous les produits","Alle Produkte")],
   ["saved",t("Kayıtlı ürünler","Saved products","Produits enregistrés","Gespeicherte Produkte")],
   ["available",t("Projeye eklenebilir","Available for project","Ajout possible au projet","Zum Projekt hinzufügbar")],
   ["linked",t("Bu projede","In this project","Dans ce projet","In diesem Projekt")]
 ])scope.add(new Option(label,key));
 const all=t("Tüm tedarikçiler","All suppliers","Tous les fournisseurs","Alle Lieferanten");
 supplier.setAttribute("aria-label",all);
 supplier.hidden=true;
 const relation=document.getElementById("supplier_products-form");
 const byProduct=new Map();
 function refreshFilters(){
   byProduct.clear();
   const selected=supplier.value;
   supplier.replaceChildren(new Option(all,""));
   supplier.hidden=!(data?.supplier_products&&data?.suppliers);
   if(!supplier.hidden){
     const firms=new Map(data.suppliers.filter(f=>!f.archived_at).map(f=>[f.id,f]));
     const used=new Set();
     for(const row of data.supplier_products){
       const firm=firms.get(row.supplier_id);
       if(!firm)continue;
       used.add(firm.id);
       if(!byProduct.has(row.product_id))byProduct.set(row.product_id,[]);
       byProduct.get(row.product_id).push({firm,ref:row.supplier_reference});
     }
     for(const [id,firm] of firms)if(used.has(id))supplier.add(new Option(firm.name,id));
     if(used.has(selected))supplier.value=selected;
   }
   supplier.hidden ||= supplier.options.length===1;
   scope.options[2].disabled=!project||!data?.project_products||!write?.includes("project_products");
   scope.options[3].disabled=!project||!data?.project_products;
   if(scope.selectedOptions[0]?.disabled)scope.value="";
 }
 function supplierActions(saved){
   if(!saved||!data.suppliers||!data.supplier_products)return;
   const entries=byProduct.get(saved.id)||[];
   dialog.append(node("h4",t("Tedarikçiler","Suppliers","Fournisseurs","Lieferanten")));
   for(const {firm,ref} of entries)dialog.append(node("p",[firm.name,ref].filter(Boolean).join(" · ")));
   if(!entries.length)dialog.append(node("p",t("Yüklenen kayıtlarda bağlantı yok.","No link in loaded records.","Aucun lien chargé.","Keine geladene Zuordnung.")));
   const quote=document.getElementById("quotations-form");
   if(project&&quote&&write.includes("quotations")&&data.project_products?.some(x=>x.project_id===project.id&&x.product_id===saved.id)){
     for(const {firm} of entries){
       if(!["active","approved"].includes(firm.status)||!Array.from(quote.elements.supplier_id.options).some(o=>o.value===firm.id))continue;
       action(t("Teklif hazırla","Prepare quote","Préparer un devis","Angebot vorbereiten")+" · "+firm.name,()=>{
         const f=quote.elements;
         if(f.supplier_id.value&&f.supplier_id.value!==firm.id&&!confirm(t("Tedarikçi değiştirilsin mi?","Change supplier?","Changer de fournisseur ?","Lieferanten wechseln?")))return;
         dialog.close();showEntry();
         f.project_id.value=project.id;f.supplier_id.value=firm.id;
         f.supplier_id.dispatchEvent(new Event("change",{bubbles:true}));
         quote.scrollIntoView({block:"center"});f.reference.focus();
       });
     }
   }
   if(!write.includes("supplier_products")||!relation)return;
   const fields=relation.elements;
   const options=field=>new Set(Array.from(field.options,o=>o.value));
   if(!options(fields.product_id).has(saved.id))return;
   const ids=options(fields.supplier_id);
   const choices=data.suppliers.filter(f=>ids.has(f.id)&&!f.archived_at&&["approved","active"].includes(f.status)&&!entries.some(e=>e.firm.id===f.id));
   if(!choices.length)return;
   const pick=node("select");
   const title=t("Tedarikçi seç","Choose supplier","Choisir un fournisseur","Lieferanten wählen");
   pick.setAttribute("aria-label",title);
   pick.add(new Option(title,""));
   for(const firm of choices)pick.add(new Option(firm.name,firm.id));
   dialog.append(pick);
   action(t("Eşleştirme formunu doldur","Fill supplier link form","Préremplir le lien","Zuordnung vorbereiten"),()=>{
     if(!pick.value){pick.focus();return}
     if([fields.product_id,fields.supplier_id,fields.supplier_reference].some(f=>f.value)&&
       !confirm(t("Formdaki bilgiler değiştirilsin mi?","Replace form values?","Remplacer les valeurs ?","Formular ersetzen?")))return;
     dialog.close();showEntry();
     fields.supplier_id.value=pick.value;
     fields.product_id.value=saved.id;
     fields.supplier_reference.value="";
     relation.scrollIntoView({block:"center"});fields.supplier_reference.focus();
   });
 }
 filters.append(search,maker,scope,supplier);root.append(filters,count,grid);form.before(root);document.body.append(dialog);
 let data,project,write,showEntry;
 const fold=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\s.-]/g,"").replaceAll("ı","i");
 const image=p=>{
   const img=node("img","");img.src="images/project-catalog/"+p.id+".jpg";img.alt=p.code;img.loading="lazy";return img;
 };
 function action(title,fn){
   const b=node("button",title);b.type="button";b.onclick=fn;dialog.append(b);
 }
 function productFields(p){
   const category=p.brand==="Enderpen"?"PVC Fenestration Systems":p.brand==="KLEIDCO"?"Aluminium Façade & Fenestration":"08 - Openings - Doors & Windows";
   return {sku:p.sku,name:p.brand+" "+p.series+" · "+p.code,category,model:p.code,
     technical_specs:[p.model,p.info].filter(Boolean).join(" · "),catalogue_url:p.source,image_url:image(p).src};
 }
 const preview=node("button",t("Toplu kayıt önizlemesi","Preview import","Aperçu de l’import","Importvorschau"));
 const report=node("p","");
 report.role="status";
 preview.type="button";preview.hidden=true;
 grid.before(preview,report);
 let visible=[],saveProducts,busy=false,epoch=0;
 preview.onclick=()=>{
   if(busy||!saveProducts)return;
   dialog.replaceChildren();
   action(t("Kapat","Close","Fermer","Schließen"),()=>dialog.close());
   const list=node("div",""), rows=[], total=node("p","");
   list.className="wk-import";
   const save=node("button",t("Seçilen ürünleri kaydet","Save selected products","Enregistrer la sélection","Auswahl speichern"));
   save.type="button";
   const toggle=node("input",""), label=node("label",t("Uygun olanları seç","Select eligible items","Sélectionner les articles admissibles","Geeignete auswählen"));
   toggle.type="checkbox";label.prepend(toggle);
   function recount(){
     const n=rows.filter(r=>r.box.checked).length;
     total.textContent=n+" / "+visible.length;
     toggle.checked=n>0&&n===rows.length;
     toggle.indeterminate=n>0&&n<rows.length;
     save.disabled=!n;
   }
   toggle.onchange=()=>{for(const r of rows)r.box.checked=toggle.checked;recount()};
   for(const {p,saved} of visible){
     const box=node("input",""), line=node("label",p.brand+" · "+p.series+" · "+p.code+" · "+p.sku);
     box.type="checkbox";line.prepend(box);
     const reason=saved?t("Kayıtlı","Saved","Enregistré","Gespeichert"):
       p.code==="PKS 012"?t("Kod tekrarı","Duplicate code","Code en double","Doppelter Code"):
       !p.sku||!p.code||!p.brand||!p.series||!p.source?t("Eksik bilgi","Incomplete","Incomplet","Unvollständig"):"";
     if(reason){box.disabled=true;line.append(" — "+reason)}
     else{rows.push({box,p});box.onchange=recount}
     list.append(line);
   }
   dialog.append(label,list,total,save);
   recount();dialog.showModal();dialog.scrollTop=0;
   save.onclick=async()=>{
     if(busy)return;
     const batch=rows.filter(r=>r.box.checked).map(r=>productFields(r.p));
     if(!batch.length)return;
     const id=epoch;
     busy=true;preview.disabled=true;dialog.close();
     const progress=n=>{if(id===epoch)report.textContent=t("Kaydedilen","Saved","Enregistrés","Gespeichert")+" "+n+" / "+batch.length};
     progress(0);
     try{await saveProducts(batch,progress)}
     catch(error){if(id===epoch)report.append(" · "+t("İşlem durdu. Listeyi yenileyin.","Stopped. Refresh the list.","Arrêt. Actualisez la liste.","Gestoppt. Liste aktualisieren.")+" "+error.message)}
     finally{busy=false;preview.disabled=false}
   };
 };
 const company=document.getElementById("suppliers-form")?.elements.namedItem("name");
 if(company&&!company.hasAttribute("list")){
   const brands=node("datalist","");
   brands.id="wk-brand-suggestions";
   for(const brand of new Set(window.werkarCatalog.map(p=>p.brand)))brands.append(new Option(brand,brand));
   company.setAttribute("list",brands.id);company.after(brands);
 }
 function detail(p,saved,linked){
   dialog.replaceChildren();
   action(t("Kapat","Close","Fermer","Schließen"),()=>dialog.close());
   dialog.append(image(p),node("h3",p.brand+" · "+p.code),node("p",[p.series,p.model,p.info,p.sku].filter(Boolean).join(" · ")));
   if(saved)dialog.append(node("p",[saved.name,saved.technical_specs].filter(Boolean).join(" · ")));
   for(const [url,title] of [[p.source,t("Katalog","Catalogue","Catalogue","Katalog")+" · "+p.page],[p.extra,t("Teknik belge","Technical sheet","Fiche technique","Datenblatt")]]){
     if(url){const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener";dialog.append(a)}
   }
   if(p.code!=="PKS 012")supplierActions(saved);
   if(p.code==="PKS 012"){
     dialog.append(node("p",t("İki seride aynı kod var. Üretici teyidi gerekli.","Duplicate code. Verify series with manufacturer.","Code en double. Vérifier la série.","Doppelter Code. Serie prüfen.")));
   }else if(!saved&&write.includes("products")){
     action(t("Ürün formunu doldur","Fill product form","Remplir la fiche","Produktformular ausfüllen"),()=>{
       const {category,...fields}=productFields(p);
       if(Object.keys(fields).some(k=>form.elements[k].value)&&!confirm(t("Ürün alanları değiştirilsin mi?","Replace product fields?","Remplacer les champs ?","Felder ersetzen?")))return;
       for(const [k,v] of Object.entries(fields))form.elements[k].value=v;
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
   visible=[];
   preview.hidden=!data?.products||!write?.includes("products")||!saveProducts;
   grid.replaceChildren();if(!data?.products)return;
   const existing=new Map(data.products.map(row=>[row.sku.toUpperCase(),row]));
   const assigned=new Set((data.project_products||[]).filter(r=>r.project_id===project?.id).map(r=>r.product_id));
   const selectable=new Set(Array.from(link.elements.product_id.options,o=>o.value));
   for(const p of window.werkarCatalog){
     if(maker.value&&maker.value!==p.brand)continue;
     const saved=existing.get(p.sku),linked=saved&&assigned.has(saved.id);
     const firms=byProduct.get(saved?.id)||[];
     if(supplier.value&&!firms.some(e=>e.firm.id===supplier.value))continue;
     if(scope.value==="saved"&&!saved||scope.value==="linked"&&!linked)continue;
     if(scope.value==="available"&&(!saved||linked||p.code==="PKS 012"||!selectable.has(saved.id)))continue;
     if(!fold([p.brand,p.model,p.code,p.series,p.sku,...firms.flatMap(e=>[e.firm.name,e.ref])].join(" ")).includes(fold(search.value)))continue;
     const b=node("button","");b.type="button";
     b.append(image(p),node("small",p.brand+" · "+p.series),node("strong",p.code),node("small",p.model));
     if(saved)b.append(node("b",linked?t("Projede","In project","Dans le projet","Im Projekt"):t("Kayıtlı","Saved","Enregistré","Gespeichert")));
     if(firms.length)b.append(node("small",firms.map(e=>e.firm.name).join(" · ")));
     b.title=[p.info,p.model,p.sku].filter(Boolean).join(" · ");
     visible.push({p,saved});
     b.onclick=()=>detail(p,saved,linked);grid.append(b);
   }
   count.textContent=(project?.name||"")+" · "+grid.childElementCount+" / "+window.werkarCatalog.length;
 }
 search.oninput=maker.onchange=scope.onchange=supplier.onchange=render;
 window.werkarCatalogUI={
   update(records,active,allowed,show,save){saveProducts=save;dialog.close();data=records;project=active;write=allowed;showEntry=show;refreshFilters();render()},
   clear(){epoch++;report.textContent="";saveProducts=null;dialog.close();dialog.replaceChildren();data=project=write=null;scope.value="";refreshFilters();search.value=maker.value=count.textContent="";render()}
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
