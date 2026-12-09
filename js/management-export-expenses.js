(() => {
  const $=id=>document.getElementById(id);
  const form=$("export-expense-form"), notesForm=$("export-notes-form"), tip=$("export-expense-tip");
  const get=name=>form.elements.namedItem(name);
  const tr=document.documentElement.lang==="tr", t=(en,turkish)=>tr?turkish:en, lang=tr?1:0;
  const status=$("export-expense-status"), preview=$("export-conversion-preview");
  const project=get("project_id"), item=get("item"), search=$("export-expense-search"), rate=get("rate_id");
  let catalog=[], current=null, revision=0, previewRevision=0;
  const fold=text=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replaceAll("ı","i");
  async function api(method,params={},body){
    const response=await fetch("/api/admin/export_expenses?"+new URLSearchParams(params),{method,
      ...(body?{headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
    const result=await response.json();
    if(!response.ok)throw Error(result.error);
    return result;
  }
  function renderItems(){
    const selected=item.value, query=fold(search.value.trim());
    item.replaceChildren(new Option("—",""));
    for(const group of catalog){
      const options=group.items.filter(entry=>entry.id===selected||fold(entry.name.join(" ")+" "+group.label.join(" ")).includes(query));
      if(!options.length)continue;
      const list=document.createElement("optgroup");list.label=group.label[lang];
      for(const entry of options)list.append(new Option(entry.name[lang],entry.id));
      item.append(list);
    }
    item.add(new Option(t("Other / custom expense","Diğer / özel gider ekle"),"other"));
    item.value=selected;
  }
  function itemChange(){
    const entry=catalog.flatMap(group=>group.items).find(entry=>entry.id===item.value);
    const description=entry?.tip?.[lang];
    tip.hidden=!description;
    tip.open=false;
    tip.title=description||"";
    tip.querySelector("summary").setAttribute("aria-label",entry?.name[lang]||t("Information","Bilgi"));
    tip.querySelector("p").textContent=description||"";
    $("export-custom-label").hidden=item.value!=="other";
    get("custom_name").required=item.value==="other";
  }
  function formatted(value,currency){
    return new Intl.NumberFormat(document.documentElement.lang,{style:"currency",currency}).format(value);
  }
  function renderRows(data){
    let totals={estimated:0n,actual:0n},missing=0;
    const rows=data.items.map(row=>{
      const tr=document.createElement("tr");
      const entry=catalog.flatMap(group=>group.items).find(entry=>entry.id===row.item);
      let converted="—";
      if(row.converted){
        const n=BigInt(row.converted.numerator), d=BigInt(row.converted.denominator);
        const cents=(n*100n+d/2n)/d;
        totals[row.basis]+=cents;
        converted=formatted(Number(cents)/100,data.base_currency);
      }else missing++;
      for(const value of [entry?.name[lang]||row.custom_name||row.item,row.date,formatted(Number(row.amount),row.currency),converted,row.description]){
        const td=document.createElement("td");td.textContent=value;tr.append(td);
      }
      return tr;
    });
    $("export-expense-rows").replaceChildren(...rows);
    $("export-expense-total").textContent=t("Shown expenses · Estimated: ","Gösterilen giderler · Tahmini: ")+formatted(Number(totals.estimated)/100,data.base_currency)
      +" · "+t("Actual","Gerçekleşen")+" "+formatted(Number(totals.actual)/100,data.base_currency)
      +" · "+t("Unconverted lines","Dönüşümü eksik satırlar")+" "+missing;
  }
  async function loadProject(){
    const id=project.value, request=++revision;
    previewRevision++;
    current=null;
    rate.replaceChildren(new Option("—",""));
    $("export-rate-label").hidden=true;
    preview.textContent="";
    const order=get("order_id"), previousOrder=order.value;
    order.replaceChildren(new Option("—",""));
    $("export-expense-rows").replaceChildren();
    $("export-expense-total").textContent="";
    notesForm.reset();
    if(!id)return;
    try{
      const data=await api("GET",{project_id:id});
      if(request!==revision)return;
      current=data;
      for(const entry of data.orders)order.add(new Option(entry.order_number,entry.id));
      if(data.orders.some(entry=>entry.id===previousOrder))order.value=previousOrder;
      notesForm.elements.notes.value=data.notes;
      renderRows(data);
      void showConversion();
    }catch(error){if(request===revision)status.textContent=error.message;}
  }
  async function showConversion(){
    const pending=++previewRevision, id=project.value, date=get("date").value, currency=get("currency").value;
    const base=current?.base_currency, amount=Number(get("amount").value);
    preview.textContent="";
    if(!id||!base||!date||!currency)return;
    const previous=rate.value;
    if(currency===base){
      rate.replaceChildren(new Option("—",""));$("export-rate-label").hidden=true;
      if(amount>0)preview.textContent=formatted(amount,base);
      return;
    }
    try{
      const result=await api("GET",{project_id:id,date,currency});
      if(pending!==previewRevision)return;
      const candidates=result.rates;
      rate.replaceChildren(new Option("—",""),...candidates.map(x=>new Option(x.rate_decimal+" · "+x.source_name,x.id)));
      $("export-rate-label").hidden=!candidates.length;
      rate.value=candidates.some(x=>x.id===previous)?previous:candidates.length===1?candidates[0].id:"";
      const fixed=candidates.find(x=>x.id===rate.value);
      if(fixed){
        preview.textContent=t("Recorded rate","Kayıtlı kur")+" "+fixed.rate_decimal+(amount>0?" · "+formatted(amount*Number(fixed.rate_decimal),base):"");
      }else if(candidates.length){
        preview.textContent=t("Choose the applicable recorded rate.","Uygulanacak kayıtlı kuru seçin.");
      }else{
        const response=await fetch("/api/admin/fx_lookup?"+new URLSearchParams({mode:"latest",base:currency,quote:base}));
        if(pending!==previewRevision)return;
        if(!response.ok)throw Error();
        const reference=await response.json();
        if(pending!==previewRevision)return;
        preview.textContent=t("Reference estimate","Referans tahmini")+" · "+reference.rate_date+" · "+reference.rate_decimal+
          (amount>0?" · "+formatted(amount*Number(reference.rate_decimal),base):"");
      }
    }catch{if(pending===previewRevision)preview.textContent=t("No matching conversion available.","Eşleşen dönüşüm bulunamadı.");}
  }
  search.addEventListener("input",renderItems);
  item.addEventListener("change",itemChange);
  project.addEventListener("change",loadProject);
  for(const field of [get("date"),get("currency")])field.addEventListener("change",()=>{
    rate.replaceChildren(new Option("—",""));
    $("export-rate-label").hidden=true;
    void showConversion();
  });
  rate.addEventListener("change",showConversion);
  get("amount").addEventListener("change",showConversion);
  form.addEventListener("submit",async event=>{
    event.preventDefault();const id=project.value;event.submitter.disabled=true;
    try{
      const result=await api("POST",{},{...Object.fromEntries(new FormData(form)),project_id:project.value});
      if(project.value!==id)return;
      get("amount").value="";get("description").value="";
      status.textContent=result.conversion_missing?t("Saved. Matching conversion pending.","Kaydedildi. Eşleşen kur bekleniyor."):t("Expense saved.","Gider kaydedildi.");
      await loadProject();
    }catch(error){if(project.value===id)status.textContent=error.message;}
    finally{event.submitter.disabled=false;}
  });
  notesForm.addEventListener("submit",async event=>{
    event.preventDefault();const id=project.value;if(!id)return;
    event.submitter.disabled=true;
    try{
      await api("POST",{},{action:"notes",project_id:id,notes:notesForm.elements.notes.value});
      if(project.value===id)status.textContent=t("Notes saved.","Notlar kaydedildi.");
    }catch(error){if(project.value===id)status.textContent=error.message;}
    finally{event.submitter.disabled=false;}
  });
  $("logout").addEventListener("click",()=>{form.reset();search.value="";status.textContent="";void loadProject();});
  fetch("/js/management-export-costs.json").then(response=>{if(!response.ok)throw Error();return response.json();})
    .then(data=>{catalog=data;renderItems();}).catch(()=>renderItems());
})();
