(() => {
  const panel = document.getElementById("panel");
  const dialog = document.getElementById("help-drawer");
  const launch = document.getElementById("help-launch");
  const content = document.getElementById("help-content");
  const guides = window.werkarHelpGuides;
  const tr = document.documentElement.lang === "tr";
  const t = (en, turkish) => tr ? turkish : en;
  launch.textContent = t("Training & user guide", "Eğitim & Kullanım Kılavuzu");
  dialog.querySelector("h2").textContent = launch.textContent;
  dialog.querySelector("[data-help-close]").textContent = t("Close", "Kapat");
  const menu = document.getElementById("management-nav");
  const sourceGuides = {projects:"rows", suppliers:"suppliers-form", products:"products-form", quotations:"quotations-form",
    purchase_orders:"order-preview-form", shipments:"shipments-form", cost_entries:"cost_entries-form",
    fx_rates:"fx_rates-form", cost_conversions:"cost_conversions-form"};
  const keyFor = section => section.dataset.helpTarget || section.querySelector("form[id]")?.id || section.id || section.querySelector("tbody[id]")?.id;
  const titleFor = section => [...(section.querySelector("h2")?.childNodes || [])]
    .filter(node=>node.nodeType===3||!node.classList?.contains("help-icon")).map(node=>node.textContent).join("").trim();
  const views = new Map();
  const known = new WeakSet();
  let opener;

  function visibleToRole(section) {
    if (["users-center","orders-center","cockpit-center","brand-center"].includes(section.id)) {
      return !menu.querySelector('[data-panel-page="'+section.id+'"]')?.hidden;
    }
    return !section.hidden;
  }
  function viewDescription(key) {
    const section = views.get(key);
    const title = titleFor(section);
    const entry = guides[key];
    const copy = (entry?.[tr ? 1 : 0] || [
      t("Use this module to work with ", "Bu modülde şu alanı yönetin: ") + title + ".",
      t("Review the current fields; complete the required entries; use the module action to continue.",
        "Güncel alanları inceleyin; zorunlu alanları tamamlayın; ilgili işlem düğmesini kullanın."),
      t("Review required fields and linked records before submitting.", "Göndermeden önce zorunlu alanları ve bağlantılı kayıtları kontrol edin.")
    ]).map(line=>line.replaceAll("{{brand_name}}",window.werkarBrand?.name||t("the company","şirket")));
    const sources = new Set([...section.querySelectorAll("[data-source]")].map(el=>sourceGuides[el.dataset.source]).filter(Boolean));
    const outputs = new Set((entry?.[2] || []).filter(id=>views.has(id)));
    for (const [candidate, other] of views) {
      if (candidate !== key && [...other.querySelectorAll("[data-source]")].some(el=>sourceGuides[el.dataset.source]===key)) outputs.add(candidate);
    }
    return {section,title,copy,sources,outputs};
  }
  const fieldRules = {
    country_code: ["Selecting a country filters city choices and suggests the project currency or supplier phone prefix. A saved project also supplies the certificate market.","Ülke seçimi şehirleri filtreler, proje para birimini veya tedarikçi telefon ön ekini önerir. Kayıtlı proje sertifika pazarını da belirler."],
    project_classification:["This category is recorded with the project. Check applicable building-code requirements separately.","Bu kategori projeyle kaydedilir. Uygulanan yapı mevzuatını ayrıca doğrulayın."],
    certificate_project_id:["Choose a saved project to load the destination market and applicable certificate suggestions.","Hedef pazarı ve belge önerilerini yüklemek için kayıtlı projeyi seçin."],
    requirement:["Enter an additional requirement or choose the suggested certificates below. Evidence must be verified separately.","Ek bir gereklilik girin veya önerilen belgeleri seçin. Kanıt ayrıca doğrulanmalıdır."],
    rate_decimal:["Review the proposed reference or enter a bank rate manually. Saved rates are used by historical cost conversions.","Önerilen referansı kontrol edin veya banka kurunu elle girin. Kayıtlı kur tarihsel maliyet dönüşümlerinde kullanılır."],
    rate_date:["Use the effective date of the rate. Historical cost conversion checks the transaction date.","Kurun geçerli olduğu tarihi kullanın. Tarihsel maliyet dönüşümü işlem tarihini kontrol eder."],
    source_currency:["Select the currency being converted. Choosing both currencies starts a reference lookup.","Çevrilecek para birimini seçin. İki para birimi seçilince referans kur sorgusu başlar."],
    target_currency:["Select the currency you want to convert to. It must differ from the source.","Dönüşümün hedef para birimini seçin. Kaynak para biriminden farklı olmalıdır."],
    identity_subject:["Enter the verified identity identifier. It is used by the account permission checks.","Doğrulanmış kimlik tanımlayıcısını girin. Hesap yetki kontrollerinde kullanılır."]
  };
  const element = (tag,text) => {
    const el = document.createElement(tag);
    if (text) el.textContent=text;
    return el;
  };
  document.getElementById("help-module").setAttribute("aria-label",t("Module","Modül"));
  const helpButton = document.createElement("button");
  const popup = element("div");
  popup.className="help-popup";
  popup.hidden=true;
  popup.id="management-help-popup";
  const explanation=element("p");
  const more=element("button",t("Open the step-by-step guide →","Bu modülün adım adım kullanım rehberini aç →"));
  more.type="button";
  popup.append(explanation,more);
  document.body.append(popup);
  let active, activeKey, timer, pinned;
  function hidePopup(){
    clearTimeout(timer);
    popup.hidden=true;
    active?.setAttribute("aria-expanded","false");
    active=null;
    pinned=false;
  }
  function hideSoon(){clearTimeout(timer);if(!pinned)timer=setTimeout(hidePopup,175);}
  function place(){
    if(!active)return;
    const rect=active.getBoundingClientRect();
    popup.style.left=Math.max(8,Math.min(rect.left,innerWidth-popup.offsetWidth-8))+"px";
    popup.style.top=Math.max(8,rect.bottom+popup.offsetHeight<innerHeight-8 ? rect.bottom : rect.top-popup.offsetHeight)+"px";
  }
  popup.addEventListener("pointerenter",()=>clearTimeout(timer));
  popup.addEventListener("pointerleave",hideSoon);
  window.addEventListener("scroll",place,true);
  window.addEventListener("resize",place);
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!popup.hidden)hidePopup();});
  document.addEventListener("pointerdown",event=>{if(active&&!active.contains(event.target)&&!popup.contains(event.target))hidePopup();});
  function icon(anchor,key,label,field){
    if(known.has(anchor))return;
    known.add(anchor);
    const button=helpButton.cloneNode();
    button.className="help-icon";
    button.type="button";
    button.textContent="ⓘ";
    button.setAttribute("aria-label",t("Help: ","Yardım: ")+label);
    button.setAttribute("aria-controls",popup.id);
    button.setAttribute("aria-expanded","false");
    button.dataset.helpKey=key;
    function show(pin){
      if(active!==button)hidePopup();
      clearTimeout(timer);
      active=button;activeKey=key;pinned=pin||pinned;
      const {copy,sources,outputs}=viewDescription(key);
      const relation=[...new Set([...sources,...outputs])].find(id=>views.has(id)&&visibleToRole(views.get(id)));
      const rule=fieldRules[field?.name];
      explanation.textContent=rule?.[tr?1:0] || (field
        ? t("Enter or select the value for ","Şu alan için değer girin veya seçin: ")+label+"."
        : copy[0])+(relation&&!rule?" "+t("Related module: ","Bağlı modül: ")+titleFor(views.get(relation))+".":"");
      popup.hidden=false;
      place();
      button.setAttribute("aria-expanded","true");
    }
    if(!anchor.classList.contains("help-menu-anchor"))button.addEventListener("pointerenter",()=>show(false));
    button.addEventListener("pointerleave",hideSoon);
    button.addEventListener("blur",hideSoon);
    button.addEventListener("click",event=>{
      event.preventDefault();event.stopPropagation();
      if(active===button&&pinned)hidePopup();else show(true);
    });
    anchor.append(button);
  }

  function discover(){
    for(const section of panel.querySelectorAll("section")){
      const heading=section.querySelector("h2"), key=keyFor(section);
      if(!heading||!key)continue;
      views.set(key,section);
      icon(heading,key,titleFor(section));
      for(const label of section.querySelectorAll("form label")){
        const field=label.querySelector("input[name],select[name],textarea[name]");
        if(!field || (!fieldRules[field.name]&&!field.required&&!field.dataset.source&&
          !label.querySelector('[role="combobox"][required]')))continue;
        const name=[...label.childNodes].filter(node=>node.nodeType===3 || node.nodeName==="SPAN"&&!node.classList.contains("form-combobox"))
          .map(node=>node.textContent.trim()).filter(Boolean).join(" ")||field.name;
        icon(label,key,name,field);
      }
    }
    for(const item of menu.querySelectorAll("[data-panel-page], [data-operational-link]")){
      const key=item.dataset.helpTarget || keyFor((document.getElementById(item.dataset.panelPage)||document.querySelector('[data-operational-page="'+item.dataset.operationalLink+'"]'))) || (item.dataset.panelPage==="entry-center"?"project":"");
      if(!views.has(key)||known.has(item))continue;
      known.add(item);
      const wrapper=element("span");
      wrapper.className="help-menu-anchor";
      const row=element("div");
      row.className="help-menu-row";
      item.before(row);
      row.append(item,wrapper);
      icon(wrapper,key,item.textContent.trim());
    }
    for(const anchor of menu.querySelectorAll(".help-menu-anchor"))anchor.parentElement.hidden=anchor.previousElementSibling.hidden;
  }
  function sectionText(title,value){
    const group=element("section");
    group.append(element("h4",title),value);
    return group;
  }
  function render(key){
    discover();
    const allowed=[...views].filter(([,section])=>visibleToRole(section));
    if(!allowed.length)return;
    if(!allowed.some(([id])=>id===key))key=allowed[0][0];
    const selector=document.getElementById("help-module");
    selector.replaceChildren(...allowed.map(([id,section])=>new Option(titleFor(section),id)));
    selector.value=key;
    const {title,copy,sources,outputs,section}=viewDescription(key);
    const relation=element("div");
    for(const [label, ids] of [[t("Prerequisites","Ön koşullar"), sources],[t("Used by","Sonraki modüller"),outputs]]){
      const line=element("p",label+": ");
      const permitted=[...ids].filter(id=>views.has(id)&&visibleToRole(views.get(id)));
      if(!permitted.length)line.append(t("None listed","Bağlantı listelenmedi"));
      for(const [i,id] of permitted.entries()){
        if(i)line.append(" · ");
        const button=element("button",titleFor(views.get(id)));
        button.type="button";button.className="help-link";
        button.addEventListener("click",()=>render(id));
        line.append(button);
      }
      relation.append(line);
    }
    const steps=element("ol");
    for(const step of copy[1].split(";"))steps.append(element("li",step.trim()));
    const fields=element("ul");
    for(const label of section.querySelectorAll("form label, #cockpit-filters label")){
      if(label.hidden||!label.querySelector("input:not([type=hidden]),select,textarea"))continue;
      const clone=label.cloneNode(true);
      clone.querySelectorAll("input,select,textarea,button,ul").forEach(el=>el.remove());
      const name=clone.textContent.trim();
      if(name)fields.append(element("li",name+(label.querySelector("[required]")?" *":"")));
    }
    content.replaceChildren(element("h3",title),
      sectionText(t("Purpose","Modülün amacı"),element("p",copy[0])),
      sectionText(t("Prerequisites and connections","Ön koşullar ve bağlantılar"),relation),
      sectionText(t("Step by step","Adım adım kullanım"),steps),
      sectionText(t("Common mistakes and tips","Sık yapılan hatalar ve ipuçları"),element("p",copy[2])));
    if(fields.children.length)content.append(sectionText(t("Current form fields","Güncel form alanları"),fields));
    const currentRules=element("ul");
    for(const prompt of section.querySelectorAll(".certificate-questions label"))currentRules.append(element("li",
      [...prompt.childNodes].filter(node=>node.nodeType===3).map(node=>node.textContent.trim()).join(" ")));
    if(currentRules.children.length)content.append(sectionText(t("Current conditional rules","Geçerli koşullu kurallar"),currentRules));
  }
  function open(key,from){
    opener=from;
    hidePopup();
    render(key);
    if(!dialog.open)dialog.showModal();
    document.getElementById("help-module").focus();
  }
  more.addEventListener("click",()=>open(activeKey,active));
  launch.addEventListener("click",()=>open(undefined,launch));
  dialog.querySelector("[data-help-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener("close",()=>opener?.focus());
  document.getElementById("help-module").addEventListener("change",event=>render(event.target.value));
  function sync(){
    launch.hidden=panel.hidden;
    if(!panel.hidden)discover();
    else if(dialog.open)dialog.close();
  }
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  sync();
})();
