(() => {
  const $=id=>document.getElementById(id);
  const panel=$("panel"), section=$("cockpit-center");
  const tr=document.documentElement.lang==="tr";
  const t=(en,turkish)=>tr?turkish:en;
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;return node;};
  const heading=section.querySelector("h2");
  heading.textContent=t("Project cockpit","Proje kokpiti");
  const currency=$("cockpit-currency"),filters=$("cockpit-filters");
  const caption=$("cockpit-caption");
  const labels=[
    ["country_code","Target country","Hedef ülke"],["type","Project type","Proje türü"],
    ["responsible","Responsible person","Sorumlu personel"],["completion","Completion","Tamamlanma"]
  ];
  const typeNames={
    residential_low_rise:["Residential · Part 9","Konut · Bölüm 9"],residential_multi_unit:["Multi-unit / high-rise · Part 3","Çok birimli / yüksek katlı · Bölüm 3"],
    commercial_retail:["Commercial and retail","Ticari ve perakende"],institutional_assembly:["Institutional and assembly","Kurumsal ve toplu kullanım"],
    industrial_warehouse:["Industrial and warehouse","Endüstriyel ve depolama"],infrastructure_civil:["Infrastructure and civil works","Altyapı ve kamu işleri"],
    renovation_tenant_improvement:["Renovation","Tadilat"],residential:["Residential","Konut"],commercial:["Commercial","Ticari"],
    industrial:["Industrial","Endüstriyel"],other:["Other","Diğer"]
  };
  const selectFor=(name,en,turkish)=>{
    const label=el("label",t(en,turkish));
    const input=el("select");input.name=name;
    label.append(input);filters.append(label);return input;
  };
  const fields=Object.fromEntries(labels.map(([name,en,turkish])=>[name,selectFor(name,en,turkish)]));
  fields.completion.add(new Option(t("All","Tümü"),""));
  for(const [key,en,turkish] of [["complete","100%","%100"],["open","Below 100%","%100 altında"]])fields.completion.add(new Option(t(en,turkish),key));
  const countryNames=new Intl.DisplayNames(document.documentElement.lang,{type:"region"});
  const stepNames=[
    ["Project definition","Proje tanımı","project"],["Suppliers and products","Tedarikçi ve ürün","project_products-form"],
    ["Certification evidence","Sertifikasyon kanıtı","product_compliance-form"],["Exchange and cost","Döviz ve maliyet","cost_entries-form"],
    ["Order and shipment","Sipariş ve sevkiyat","order-preview-form"]
  ];
  let data,revision=0,selected="";
  function labelType(code){return typeNames[code]?t(...typeNames[code]):code;}
  function number(value,code){
    return value==null?"—":new Intl.NumberFormat(document.documentElement.lang,{style:"currency",currency:code}).format(Number(value));
  }
  function card(title,value,detail){
    const article=el("article");
    article.append(el("h3",title),el("strong",value));
    if(detail)article.append(el("p",detail));
    return article;
  }
  function action(label,form,id,product,quotation){
    const button=el("button",label);
    button.type="button";
    button.className="cockpit-action";
    button.hidden=!window.werkarCockpit?.canOpen(form);
    button.addEventListener("click",()=>window.werkarCockpit?.open(form,id,product,quotation));
    return button;
  }
  function drawKpis(){
    const {active,countries,compliance,finance,queue}=data.kpis;
    const activeCard=card(t("Active projects","Aktif projeler"),String(active));
    const badges=el("div");badges.className="cockpit-badges";
    for(const [code,count] of Object.entries(countries))badges.append(el("span",code+" · "+count));
    activeCard.append(badges);
    const complianceCard=card(t("Verified certificate coverage","Doğrulanmış belge kapsamı"),
      compliance.percent==null?"—":compliance.percent+"%",
      t("With gaps","Eksik proje")+" "+compliance.missing+" · "+t("Not assessed","Değerlendirilmedi")+" "+compliance.unassessed);
    const financeCard=finance
      ?card(t("Recorded budget and order amounts","Kayıtlı bütçe ve sipariş tutarları"),number(finance.budget,finance.currency),
        t("Orders","Siparişler")+" "+number(finance.orders,finance.currency)+" · "+
        t("Unconverted costs / orders","Dönüşümsüz gider / sipariş")+" "+finance.missing_costs+" / "+finance.missing_orders)
      :null;
    const queueCard=card(t("Background jobs","Arka plan işleri"),queue.available?String(queue.pending):"—",
      queue.available?t("Completed in 24 hours","Son 24 saatte tamamlanan")+" "+queue.completed+" · "+t("In progress","İşleniyor")+" "+queue.running+
        (queue.scope==="own"?" · "+t("Your jobs","Kendi işleriniz"):"")
        :t("Queue unavailable","İş kuyruğu kullanılamıyor"));
    $("cockpit-kpis").replaceChildren(activeCard,complianceCard,...(financeCard?[financeCard]:[]),queueCard);
  }
  function drawDetail(project){
    const target=$("cockpit-detail");
    if(!project){target.replaceChildren();return;}
    const progress=el("progress");
    progress.max=100;progress.value=project.progress;progress.setAttribute("aria-label",t("Project progress","Proje ilerlemesi"));
    const stage=el("ol");stage.className="cockpit-steps";
    project.steps.forEach((state,i)=>{
      const [en,turkish,form]=stepNames[i];
      const step=el("li",t(en,turkish));step.dataset.state=state;
      const name={complete:t("Complete","Tamamlandı"),pending:t("Pending","Açık"),
        unassessed:t("Not assessed","Değerlendirilmedi"),restricted:t("Restricted","Yetki gerekli")}[state];
      step.append(el("small",name),action(t("Open module","Modülü aç"),form,project.id,null,project.order_quotation_id));
      stage.append(step);
    });
    const risks=el("ul");risks.className="cockpit-risks";
    for(const item of project.missing){
      const info=el("li",[project.country_code,item.product,item.certificate].filter(Boolean).join(" · ")+" — "+
        t("verified evidence is missing","doğrulanmış kanıt eksik"));
      info.append(action(t("Open certificates","Belgeleri aç"),"product_compliance-form",project.id,item.product_id));
      risks.append(info);
    }
    if(project.certification==="unassessed")risks.append(el("li",t("Certificate coverage has not been assessed.","Belge kapsamı henüz değerlendirilmedi.")));
    const projectProtection=project.finance;
    if(projectProtection&&(projectProtection.missing_costs||projectProtection.missing_orders)){
      risks.append(el("li",t("Some costs or orders have no recorded conversion in the reporting currency.","Bazı gider veya siparişlerin rapor para biriminde kayıtlı dönüşümü yok.")));
    }
    const nodes=[el("h3",project.code+" · "+project.name),el("p",project.country_code+" · "+project.city+" · "+
      labelType(project.project_classification||project.project_type)+" · "+project.responsible),
      progress,el("p",project.progress+"% · "+t("Stages assessed for your role","Rolünüze göre değerlendirilen adımlar")),
      stage,el("p",t("Suppliers / products / orders","Tedarikçi / ürün / sipariş")+" "+project.supplier_count+" / "+project.product_count+" / "+project.order_count)];
    if(risks.children.length)nodes.push(el("h4",t("Risks and gaps","Riskler ve eksikler")),risks);
    if(projectProtection){
      const finance=projectProtection;
      nodes.push(el("h4",t("Financial summary","Finans özeti")),
        el("p",project.base_currency+" → "+finance.target+" · "+t("Estimated","Tahmini")+" "+number(finance.estimated,finance.target)+
          " · "+t("Actual","Gerçekleşen")+" "+number(finance.actual,finance.target)+" · "+t("Orders","Siparişler")+" "+number(finance.orders,finance.target)));
      const rateList=el("ul");
      for(const rate of finance.rates)rateList.append(el("li",rate.source+" → "+rate.target+" · "+rate.value+" · "+rate.date+" · "+rate.name));
      if(rateList.children.length)nodes.push(el("h5",t("Applied recorded rates","Uygulanan kayıtlı kurlar")),rateList);
      nodes.push(action(t("Open export expenses","İhracat giderlerini aç"),"export-expense-form",project.id));
    }
    target.replaceChildren(...nodes);
  }
  function filterValues(){
    return {country_code:fields.country_code.value,type:fields.type.value,responsible:fields.responsible.value,completion:fields.completion.value};
  }
  function drawProjects(){
    if(!data)return;
    const f=filterValues();
    const projects=data.projects.filter(p=>(!f.country_code||p.country_code===f.country_code)&&
      (!f.type||(p.project_classification||p.project_type)===f.type)&&(!f.responsible||p.responsible===f.responsible)&&
      (!f.completion||(f.completion==="complete"?p.progress===100:p.progress<100)));
    const active=$("active-project").value;
    if(active)selected=projects.some(p=>p.id===active)?active:"";
    else if(!projects.some(p=>p.id===selected))selected=projects[0]?.id||"";
    $("cockpit-project").replaceChildren(...projects.map(p=>new Option(p.code+" · "+p.name,p.id)));
    $("cockpit-project").value=selected;
    caption.textContent=projects.length+" / "+data.projects.length+" "+t("projects","proje");
    drawDetail(projects.find(p=>p.id===selected));
  }
  async function load(){
    const request=++revision;
    const status=$("cockpit-status");
    status.textContent=t("Loading projects…","Projeler yükleniyor…");
    try{
      const response=await fetch("/api/admin/project_cockpit?currency="+encodeURIComponent(currency.value));
      if(!response.ok)throw Error();
      const result=await response.json();
      if(request!==revision||panel.hidden)return;
      data=result;
      currency.closest("label").hidden=!data.finance_allowed;
      const previous=filterValues();
      for(const key of ["country_code","type","responsible"]){
        const values=[...new Set(data.projects.map(p=>key==="type"?p.project_classification||p.project_type:p[key]))].sort();
        const label=value=>key==="country_code"?value+" - "+countryNames.of(value):key==="type"?labelType(value):value;
        fields[key].replaceChildren(new Option(t("All","Tümü"),""),...values.map(value=>new Option(label(value),value)));
        fields[key].value=values.includes(previous[key])?previous[key]:"";
      }
      drawKpis();drawProjects();
      status.textContent="";
    }catch{
      if(request===revision){
        data=null;$("cockpit-kpis").replaceChildren();$("cockpit-project").replaceChildren();caption.textContent="";drawDetail();
        status.textContent=t("Project data could not be loaded.","Proje verileri yüklenemedi.");
      }
    }
  }
  document.addEventListener("werkar:active-project",()=>{
    for(const field of Object.values(fields))field.value="";
    drawProjects();
  });
  filters.addEventListener("change",drawProjects);
  $("cockpit-project").addEventListener("change",()=>{selected=$("cockpit-project").value;if($("active-project").value){$("active-project").value=selected;$("active-project").dispatchEvent(new Event("change"));}else drawProjects();});
  $("cockpit-refresh").addEventListener("click",load);
  currency.addEventListener("change",load);
  new MutationObserver(()=>{
    if(panel.hidden){
      revision++;data=null;selected="";
      $("cockpit-kpis").replaceChildren();$("cockpit-project").replaceChildren();caption.textContent="";drawDetail();
    }
  }).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("werkar:cockpit-open",load);
})();
