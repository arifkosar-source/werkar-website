(()=>{
 const form=document.getElementById("products-form"), link=document.getElementById("project_products-form");
 // This module runs before management.js; use the same validated preference resolution.
 let savedLanguage="";try{savedLanguage=localStorage.getItem("werkarLang")}catch{}
 const lang=[new URLSearchParams(location.search).get("lang"),savedLanguage,"en"].find(l=>["en","tr","fr","de"].includes(l));
 const inLanguage=(locale,translations)=>translations[({tr:0,en:1,fr:2,de:3})[locale]]||translations[1];
 const t=(...translations)=>inLanguage(lang,translations);
 const node=(tag,text="")=>{const n=document.createElement(tag);n.textContent=text;return n};
 const root=node("div"),dialog=node("dialog"),entryDialog=node("dialog"),grid=node("div"),filters=node("div");
 root.id="wk-browser";dialog.id="wk-detail";entryDialog.id="wk-product-entry";grid.id="wk-grid";filters.className="wk-filters";
 dialog.setAttribute("aria-labelledby","wk-detail-title");entryDialog.setAttribute("aria-labelledby","wk-entry-title");
 const search=node("input"),maker=node("select"),count=node("p");
 const manual=node("button",t("Ürün kayıt formu","Product entry form","Formulaire produit","Produktformular"));manual.type="button";manual.id="wk-new-product";manual.hidden=true;
 search.type="search";search.placeholder=t("Kod, model veya seri","Code, model or series","Code, modèle ou série","Code, Modell oder Serie");search.setAttribute("aria-label",search.placeholder);
 maker.add(new Option(t("Tüm firmalar","All brands","Toutes les marques","Alle Marken"),""));maker.setAttribute("aria-label",maker.options[0].text);
 for(const brand of new Set(window.werkarCatalog.map(p=>p.brand)))maker.add(new Option(brand,brand));
 filters.append(search,maker,manual);root.append(filters,count,grid);form.before(root);
 const entryHead=node("div"),entryBody=node("div"),entryPhoto=node("aside"),entrySide=node("div"),entryTitle=node("h2"),entryStatus=node("p");
 entryHead.className="wk-dialog-header";entryBody.className="wk-entry-layout";entryPhoto.className="wk-entry-photo";entrySide.className="wk-entry-form";entryTitle.id="wk-entry-title";entryStatus.setAttribute("role","status");entryStatus.className="wk-entry-status";
 const back=node("button",t("← Ürün listesine dön","← Back to product list","← Retour aux produits","← Zurück zur Produktliste"));back.type="button";back.className="wk-dialog-close";
 entryHead.append(entryTitle,back);entrySide.append(entryStatus);entryBody.append(entryPhoto,entrySide);entryDialog.append(entryHead,entryBody);form.before(entryDialog);entrySide.append(form);document.body.append(dialog);
 // Keep the original form and controls; make lengthy source-backed specifications readable.
 const technical=form.elements.technical_specs;if(technical?.tagName==="INPUT"){const area=node("textarea");area.name=technical.name;area.maxLength=technical.maxLength;area.value=technical.value;area.defaultValue=technical.defaultValue;area.rows=3;technical.replaceWith(area)}
 let data,project,write,showEntry,returnId=null,returnScroll=0,returnWindow=0,submitting=false,entryOpenProject=null,detailTarget=null;
 const fold=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\s.-]/g,"").replaceAll("ı","i");
 const labels={
  frameDepth:["Kasa derinliği","Frame depth","Profondeur du dormant","Rahmentiefe"],sashDepth:["Kanat derinliği","Sash depth","Profondeur de l'ouvrant","Flügeltiefe"],maxGlass:["Azami cam kalınlığı","Maximum glass thickness","Épaisseur maximale du vitrage","Maximale Glasdicke"],glass:["Cam kalınlığı","Glass thickness","Épaisseur du vitrage","Glasdicke"],maxWeight:["Azami kanat ağırlığı","Maximum sash weight","Poids maximal du vantail","Maximales Flügelgewicht"],maxHeight:["Azami kanat yüksekliği","Maximum sash height","Hauteur maximale du vantail","Maximale Flügelhöhe"],visibleFrame:["Görünür kasa genişliği","Visible frame width","Largeur visible du dormant","Sichtbare Rahmenbreite"],chambers:["Odacık sayısı","Chambers","Chambres","Kammern"]
 };
 const local={
  "İç kapı":["İç kapı","Interior door","Porte intérieure","Innentür"],"Lake":["Lake","Lacquered","Laqué","Lackiert"],"Ahşap kaplama":["Ahşap kaplama","Wood veneer","Placage bois","Holzfurnier"],"Laminant":["Laminant","Laminate","Stratifié","Laminat"],"Melamin":["Melamin","Melamine","Mélaminé","Melamin"],"PVC membran":["PVC membran","PVC membrane","Membrane PVC","PVC-Membran"],"Panel":["Panel","Panel","Panneau","Paneel"],"PVC profil":["PVC profil","PVC profile","Profilé PVC","PVC-Profil"],"Alüminyum sistem":["Alüminyum sistem","Aluminium system","Système aluminium","Aluminiumsystem"],"Doğrama":["Doğrama","Fenestration","Menuiserie","Fenster/Türen"],"Sürme":["Sürme","Sliding","Coulissant","Schiebe"],"Cephe":["Cephe","Façade","Façade","Fassade"],"Kapı":["Kapı","Door","Porte","Tür"],"Katlanır kapı":["Katlanır kapı","Folding door","Porte pliante","Falttür"],"Kilit":["Kilit","Lock","Serrure","Schloss"],"Opsiyonel donanım":["Opsiyonel donanım","Optional hardware","Quincaillerie optionnelle","Optionaler Beschlag"]
 };
 const loc=(s,locale=lang)=>local[s]?inLanguage(locale,local[s]):s;
 const kentNotes=[
 ["Ahşap görünümlü, hava koşullarına dayanıklı yüzey.","Wood-look surface designed for weather exposure.","Surface aspect bois conçue pour les intempéries.","Holzoptik-Oberfläche für Witterungseinflüsse."],
 ["Boyutsal stabilite ve darbe direnci; nem ve yağmura karşı koruma.","Dimensional stability, impact resistance and protection against moisture and rain.","Stabilité dimensionnelle, résistance aux chocs et protection contre l'humidité et la pluie.","Maßstabilität, Stoßfestigkeit sowie Schutz vor Feuchtigkeit und Regen."],
 ["Donma-çözülme, şişme, katman ayrılması, küf ve mantara karşı direnç; düşük bakım ihtiyacı.","Resistance to freeze-thaw cycles, swelling, delamination and fungal growth; low maintenance.","Résistance au gel-dégel, au gonflement, au délaminage et aux moisissures; entretien limité.","Beständigkeit gegen Frost-Tau-Wechsel, Quellen, Delaminierung und Schimmel; geringer Pflegebedarf."]
 ];
 function image(p){const img=node("img");img.src="images/project-catalog/"+p.id+".jpg";img.alt=p.brand+" · "+p.code;img.loading="lazy";return img}
 function makeButton(title,fn,cls){const b=node("button",title);b.type="button";b.onclick=fn;if(cls)b.className=cls;return b}
 function photo(p){const box=node("div");box.className="wk-photo";const view=node("div");view.className="wk-image-viewport";const img=image(p);img.loading="eager";view.append(img);
  const zoom=makeButton(t("Görseli büyüt","Enlarge image","Agrandir l’image","Bild vergrößern"),()=>{const on=view.classList.toggle("wk-zoomed");zoom.setAttribute("aria-expanded",String(on));zoom.textContent=on?t("Normal boyuta dön","Fit image","Ajuster l’image","Bild einpassen"):t("Görseli büyüt","Enlarge image","Agrandir l’image","Bild vergrößern");if(!on)view.scrollTo(0,0)},"wk-zoom-button");zoom.setAttribute("aria-expanded","false");
  box.append(view,zoom);if(p.representativeImage)box.append(node("small",t("Görsel seriyi temsil eder.","Image represents the series.","Image représentative de la série.","Abbildung repräsentiert die Serie.")));return box}
 function fieldList(target,values){const dl=node("dl");dl.className="wk-detail-fields";for(const [k,v] of values){if(!v)continue;dl.append(node("dt",k),node("dd",v))}target.append(dl)}
 function urlLink(target,url,title){if(!url)return;const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";target.append(a)}
 function facts(p,saved){
   const box=node("div");box.className="wk-detail-facts";const title=node("h3",p.brand+" · "+p.code);title.id="wk-detail-title";box.append(title);
   fieldList(box,[[t("Marka","Brand","Marque","Marke"),p.brand],[t("Seri / yüzey","Series / finish","Série / finition","Serie / Oberfläche"),loc(p.series)],[t("Ürün türü / model","Product type / model","Type / modèle","Produkttyp / Modell"),loc(p.model)],[t("Ürün kodu","Product code","Code produit","Produktcode"),p.code],["WERKAR SKU",p.sku]]);
   const heading=node("h4",t("Üretici katalog bilgileri","Manufacturer catalogue details","Données du catalogue fabricant","Herstellerkatalogdaten"));box.append(heading);
   if(p.specs)fieldList(box,Object.entries(p.specs).filter(([k])=>labels[k]).map(([k,v])=>[t(...labels[k]),v]));
   if(p.catalogueFeatureSet==="kent-urban-weather"){const ul=node("ul");for(const row of kentNotes)ul.append(node("li",t(...row)));box.append(ul)}
   if(p.catalogueConflict)box.append(node("p",t("Katalogdaki model/ölçü eşleşmesi teyit gerektiriyor.","Catalogue model/dimension match requires confirmation.","Le modèle et les dimensions du catalogue nécessitent une confirmation.","Modell- und Maßzuordnung im Katalog muss bestätigt werden.")));
   if(!p.specs&&!p.catalogueFeatureSet&&!p.catalogueConflict)box.append(node("p",t("Bu ürün için doğrulanmış ek teknik ölçü girilmemiştir. Kaynak katalog sayfasını inceleyin.","No additional verified technical measurements entered for this product. Consult the source catalogue page.","Aucune mesure technique supplémentaire vérifiée n’a été saisie. Consultez la page source.","Keine zusätzlichen bestätigten technischen Maße erfasst. Siehe Katalogquelle.")));
   if(p.specs||p.catalogueFeatureSet)box.append(node("small",t("Katalog beyanıdır; proje veya imalat uygunluğu ayrıca teyit edilmelidir.","Catalogue claims only; project and fabrication suitability require separate confirmation.","Données déclarées au catalogue ; aptitude au projet et à la fabrication à confirmer séparément.","Katalogangaben; Projekt- und Fertigungseignung separat bestätigen.")));
   if(saved){box.append(node("h4",t("WERKAR kayıt bilgisi","WERKAR saved record","Fiche WERKAR enregistrée","Gespeicherter WERKAR-Datensatz")));const record=localizedRecord(saved,p);box.append(node("p",[record.name,record.technical_specs].filter(Boolean).join(" · ")));if(record.originalNotes)box.append(node("small",t("Kullanıcı tarafından girilmiş notlar özgün dilinde korunur.","User-entered notes are preserved in their original language.","Les notes saisies sont conservées dans leur langue d’origine.","Benutzereingaben bleiben in ihrer Originalsprache erhalten.")))}
   const sources=node("div");sources.className="wk-catalog-sources";urlLink(sources,p.source,t("Orijinal katalog görseli","Original catalogue image","Image du catalogue original","Original-Katalogbild")+" · "+p.page);
   urlLink(sources,p.extra,t("Teknik katalog sayfası","Technical catalogue page","Page technique du catalogue","Technische Katalogseite")+(p.technicalPage?" · "+p.technicalPage:""));box.append(sources);return box
 }
 function sourceFacts(p,locale=lang){
  const items=[loc(p.model,locale),loc(p.series,locale)],tr=(...args)=>inLanguage(locale,args);
  if(p.specs)for(const [key,val] of Object.entries(p.specs))if(labels[key])items.push(tr(...labels[key])+": "+val);
  if(p.catalogueFeatureSet)items.push(...kentNotes.map(row=>tr(...row)));
  if(p.representativeImage)items.push(tr("Görsel seriyi temsil eder.","Image represents the series.","Image représentative de la série.","Abbildung repräsentiert die Serie."));
  if(p.specs||p.catalogueFeatureSet)items.push(tr("Üretici katalog beyanı; proje ve imalat uygunluğu ayrıca teyit edilmeli.","Manufacturer catalogue claim; project and fabrication suitability must be confirmed separately.","Données déclarées par le fabricant ; aptitude au projet et à la fabrication à confirmer séparément.","Herstellerkatalogangaben; Projekt- und Fertigungseignung separat bestätigen."));
  if(p.catalogueConflict)items.push(tr("Katalogdaki model/ölçü eşleşmesi teyit gerektiriyor.","Catalogue model/dimension match requires confirmation.","Le modèle et les dimensions du catalogue nécessitent une confirmation.","Modell- und Maßzuordnung im Katalog muss bestätigt werden."));
  return items.filter(Boolean).join(" · ");
 }
 const productName=(p,locale=lang)=>p.brand+" "+loc(p.series,locale)+" · "+p.code;
 function localizedRecord(record,p=window.werkarCatalog.find(item=>item.sku===String(record.sku||"").toUpperCase())){
   if(!p)return record;
   // Only translate exact generated catalogue text. Never overwrite or reinterpret user notes.
   const locales=["tr","en","fr","de"],generatedName=locales.some(l=>productName(p,l)===record.name),
     generatedFacts=locales.some(l=>sourceFacts(p,l)===record.technical_specs);
   return {...record,name:generatedName?productName(p):record.name,technical_specs:generatedFacts?sourceFacts(p):record.technical_specs,originalNotes:!!record.technical_specs&&!generatedFacts};
 }
 function anchor(){returnId=detailTarget?.dataset?.catalogId||null;returnScroll=grid.scrollTop;returnWindow=window.scrollY}
 function restore(){const target=returnId&&Array.from(grid.querySelectorAll("[data-catalog-id]")).find(b=>b.dataset.catalogId===returnId);grid.scrollTop=returnScroll;window.scrollTo(0,returnWindow);(target||manual).focus({preventScroll:true});returnId=null}
 function openEntry(p=null){
   if(!write?.includes("products")||entryDialog.open)return;
   if(p)anchor();else{ returnId=null;returnScroll=grid.scrollTop;returnWindow=window.scrollY }
   const fields=p?{sku:p.sku,name:productName(p),model:p.code,technical_specs:sourceFacts(p),catalogue_url:p.source,image_url:new URL(image(p).src).href}:null;
   const previous=form.elements.sku.value;
   const replacing=p&&previous!==p.sku&&Object.keys(fields).some(k=>form.elements[k].value);
   if(replacing&&!confirm(t("Mevcut ürün taslağı değiştirilsin mi?","Replace current product draft?","Remplacer le brouillon actuel ?","Aktuellen Produktentwurf ersetzen?")))return;
   if(p&&previous!==p.sku){for(const [k,v] of Object.entries(fields))form.elements[k].value=v;
    const category=p.brand==="Enderpen"?"PVC Fenestration Systems":p.brand==="KLEIDCO"?"Aluminium Façade & Fenestration":"08 - Openings - Doors & Windows";form.elements.category.dispatchEvent(new CustomEvent("werkar:category",{detail:category}));
   }
   if(!p&&previous){const found=window.werkarCatalog.find(x=>x.sku===previous);if(found)p=found}
   entryOpenProject=project?.id||null;entryTitle.textContent=p?p.brand+" · "+p.code+" · "+t("Ürün kaydı","Product record","Fiche produit","Produktdatensatz"):t("Yeni ürün kaydı","New product record","Nouvelle fiche produit","Neuer Produktdatensatz");
   entryPhoto.replaceChildren();if(p){entryPhoto.append(photo(p));fieldList(entryPhoto,[[t("Seri","Series","Série","Serie"),loc(p.series)],[t("Ürün türü","Product type","Type de produit","Produkttyp"),loc(p.model)]]);urlLink(entryPhoto,p.source,t("Orijinal katalog görseli","Original catalogue image","Image du catalogue original","Original-Katalogbild")+" · "+p.page);urlLink(entryPhoto,p.extra,t("Teknik katalog sayfası","Technical catalogue page","Page technique du catalogue","Technische Katalogseite")+(p.technicalPage?" · "+p.technicalPage:""))}
   else entryPhoto.append(node("p",t("Katalogdan seçilen ürünün görseli burada gösterilir.","A catalogue product image will appear here when selected.","L’image du produit du catalogue apparaît ici après sélection.","Hier erscheint das ausgewählte Katalogprodukt.")));
   entryStatus.textContent="";if(dialog.open)dialog.close();entryDialog.showModal();entryDialog.scrollTop=0;form.elements.sku.focus({preventScroll:true});
 }
 manual.onclick=()=>openEntry();
 back.onclick=()=>{if(!submitting)entryDialog.close()};
 entryDialog.addEventListener("cancel",e=>{if(submitting)e.preventDefault()});
 entryDialog.addEventListener("close",()=>{entryOpenProject=null;submitting=false;back.disabled=false;restore()});
 form.addEventListener("submit",()=>{submitting=true;back.disabled=true;entryStatus.textContent=t("Kaydediliyor…","Saving…","Enregistrement…","Speichern…")});
 form.addEventListener("reset",()=>{if(entryDialog.open)entryDialog.close()});
 const globalMessage=document.getElementById("message");if(globalMessage)new MutationObserver(()=>{if(entryDialog.open&&submitting){entryStatus.textContent=globalMessage.textContent;submitting=false;back.disabled=false}}).observe(globalMessage,{childList:true,characterData:true,subtree:true});
 function detail(p,saved,linked){
   detailTarget=document.activeElement;dialog.replaceChildren();const head=node("div");head.className="wk-dialog-header";
   const close=makeButton(t("← Ürün listesine dön","← Back to product list","← Retour aux produits","← Zurück zur Produktliste"),()=>dialog.close(),"wk-dialog-close");
   head.append(node("strong",t("Ürün detayları","Product details","Détails du produit","Produktdetails")),close);
   const layout=node("div");layout.className="wk-detail-layout";const details=facts(p,saved);layout.append(photo(p),details);dialog.append(head,layout);
   if(p.code==="PKS 012")details.append(node("p",t("İki seride aynı kod var. Üretici teyidi gerekli.","Duplicate code. Verify series with manufacturer.","Code en double. Vérifier la série.","Doppelter Code. Serie prüfen.")));
   else if(!saved&&write.includes("products"))details.append(makeButton(t("Ürün formunu doldur","Fill product form","Remplir la fiche","Produktformular ausfüllen"),()=>openEntry(p),"wk-primary"));
   else if(saved&&!linked&&project&&data.project_products&&write.includes("project_products")&&Array.from(link.elements.product_id.options).some(o=>o.value===saved.id))details.append(makeButton(t("Proje formuna aktar","Fill project form","Remplir le projet","Projektformular ausfüllen")+" · "+project.name,()=>{
     dialog.close();showEntry();link.elements.project_id.value=project.id;link.elements.product_id.value=saved.id;link.elements.product_id.dispatchEvent(new Event("change",{bubbles:true}));link.elements.quantity.value="1";link.elements.unit.value="pcs";link.scrollIntoView({block:"center"});link.elements.quantity.focus();
   },"wk-primary"));
   dialog.showModal();dialog.scrollTop=0;close.focus({preventScroll:true});
 }
 const previews=[link,document.getElementById("quotation_lines-form")].map(target=>{
   const select=target.elements.product_id,preview=node("button");preview.type="button";preview.hidden=true;preview.className="wk-preview";select.closest("label").after(preview);
   function refresh(){preview.replaceChildren();preview.hidden=true;preview.onclick=null;const row=data?.products?.find(item=>item.id===select.value);const card=row&&window.werkarCatalog.find(item=>item.sku===row.sku.toUpperCase());if(!card)return;preview.append(image(card),node("span",card.brand+" · "+card.code+" · "+loc(card.series)));preview.hidden=false;preview.onclick=()=>detail(card,row,true)}
   select.addEventListener("change",refresh);target.addEventListener("reset",()=>queueMicrotask(refresh));return refresh;
 });
 function render(){
   previews.forEach(refresh=>refresh());const scroll=grid.scrollTop;grid.replaceChildren();if(!data?.products)return;
   const existing=new Map(data.products.map(row=>[row.sku.toUpperCase(),row]));const assigned=new Set((data.project_products||[]).filter(r=>r.project_id===project?.id).map(r=>r.product_id));
   for(const p of window.werkarCatalog){if(maker.value&&maker.value!==p.brand)continue;if(!fold([p.brand,p.model,p.code,p.series,p.sku,loc(p.model),loc(p.series)].join(" ")).includes(fold(search.value)))continue;const saved=existing.get(p.sku),linked=saved&&assigned.has(saved.id);
    const b=node("button");b.type="button";b.dataset.catalogId=p.id;b.append(image(p),node("small",p.brand+" · "+loc(p.series)),node("strong",p.code),node("small",loc(p.model)));if(saved)b.append(node("b",linked?t("Projede","In project","Dans le projet","Im Projekt"):t("Kayıtlı","Saved","Enregistré","Gespeichert")));b.title=[loc(p.model),loc(p.series),p.sku].filter(Boolean).join(" · ");b.onclick=()=>detail(p,saved,linked);grid.append(b)}
   grid.scrollTop=scroll;count.textContent=(project?.name||"")+" · "+grid.childElementCount+" / "+window.werkarCatalog.length;
 }
 search.oninput=maker.onchange=()=>{grid.scrollTop=0;render()};
 window.werkarCatalogUI={
   localizedRecord,
   update(records,active,allowed,show){if(dialog.open)dialog.close();if(entryDialog.open&&((active?.id||null)!==entryOpenProject||!allowed.includes("products")))entryDialog.close();data=records;project=active;write=allowed;manual.hidden=!allowed.includes("products");showEntry=show;render()},
   openProductForm(){openEntry()},
   clear(){if(dialog.open)dialog.close();if(entryDialog.open)entryDialog.close();dialog.replaceChildren();entryPhoto.replaceChildren();entryStatus.textContent="";data=project=null;write=[];manual.hidden=true;search.value=maker.value=count.textContent="";render()}
 };
})();
