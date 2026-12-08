(() => {
  const $ = id => document.getElementById("quotation-document-"+id);
  const project=$("project"), dialog=$("dialog"), status=$("status"), rows=$("rows");
  const endpoint="/api/admin/quotation_documents";
  const statuses={review:"İnceleniyor",revision:"Revize istendi",approved:"Onaylandı (siparişe seçildi)",rejected:"Reddedildi"};
  const terms=["EXW","FCA","CPT","CIP","DAP","DPU","DDP","FAS","FOB","CFR","CIF"];
  const currencies=Intl.supportedValuesOf("currency");
  let files=[], version=0, busy=false;
  function add(parent,tag,value) {
    const element=document.createElement(tag);
    if(value!==undefined)element.textContent=value;
    parent.append(element);
    return element;
  }
  function button(parent,label,callback) {
    const element=add(parent,"button",label);
    element.type="button";
    element.addEventListener("click",callback);
    return element;
  }
  function money(amount,currency) {
    if(amount===null)return "Kur bekleniyor";
    return new Intl.NumberFormat(document.documentElement.lang,{style:"currency",currency}).format(Number(amount));
  }
  function url(projectId,id) {
    return endpoint+"?"+new URLSearchParams({project_id:projectId,...(id?{id}:{})});
  }
  async function read(response) {
    const body=await response.json();
    if(!response.ok)throw Error(body.error||response.statusText);
    return body;
  }
  function formFields(form,row={}) {
    form.replaceChildren();
    const definitions=[
      ["supplier_id","Tedarikçi","select"],["reference","Teklif numarası","text"],["quote_date","Teklif tarihi","date"],
      ["valid_until","Opsiyon tarihi","date"],["amount","Toplam tutar","text"],["currency","Para birimi","select",currencies],
      ["incoterm","Teslim şekli","select",terms],["lead_days","Teslim süresi (gün)","number"],["status","Durum","select",Object.keys(statuses)],
      ["notes","Kısa not","textarea"]
    ];
    for(const [name,label,type,options] of definitions){
      const control=add(add(form,"label",label),type==="select"||type==="textarea"?type:"input");
      control.name=name;
      control.required=name!=="notes";
      if(type==="select"){
        if(name==="supplier_id"){
          control.dataset.source="suppliers";
          const existing=document.querySelector('select[data-source="suppliers"]:not(#quotation-document-upload select):not(#quotation-document-edit select)');
          if(existing)control.append(...[...existing.options].map(option=>option.cloneNode(true)));
        }else for(const option of options)control.add(new Option(statuses[option]||option,option));
      }else if(type!=="textarea")control.type=type;
      if(name==="lead_days"){control.min=0;control.max=9999;}
      if(name==="amount"){control.inputMode="decimal";control.pattern="[0-9]+([.,][0-9]{1,4})?";}
      if(row[name]!==undefined)control.value=row[name];
    }
    add(form,"button",row.id?"Değişiklikleri kaydet":"PDF dosyalarını yükle").type="submit";
  }
  async function save(projectId,row,form,output) {
    if(busy||!projectId)return;
    if(!row&&!files.length){output.textContent="Önce PDF dosyası seçin.";return;}
    busy=true;
    const submit=form.querySelector('button[type="submit"]');
    submit.disabled=true;
    const entries=row?[null]:[...files];
    let uploaded=0;
    try{
      for(const entry of entries){
        const file=entry?.file;
        const body=new FormData(form);
        body.set("amount",body.get("amount").replace(",","."));
        if(file){
          body.set("pdf",file);
          if(entry.suffix)body.set("reference",body.get("reference").trim()+entry.suffix);
        }
        await read(await fetch(url(projectId,row?.id),{method:"POST",body}));
        uploaded++;
        if(entry)files=files.filter(candidate=>candidate!==entry);
      }
      output.textContent=row?"Teklif güncellendi.":uploaded+" PDF kaydedildi.";
      if(!row){files=[];$("files").value="";$("files-status").textContent="";}
      await load();
    }catch(error){
      output.textContent=(uploaded?uploaded+" kayıt tamamlandı. ":"")+error.message;
    }finally{busy=false;submit.disabled=false;}
  }
  function preview(row) {
    const projectId=project.value;
    $("title").textContent=row.reference+" · "+row.supplier;
    $("frame").src=url(projectId,row.id);
    $("edit-status").textContent="";
    formFields($("edit"),row);
    $("edit").onsubmit=event=>{event.preventDefault();return save(projectId,row,$("edit"),$("edit-status"));};
    if(!dialog.open)dialog.showModal();
  }
  const today=()=>new Date().toISOString().slice(0,10);
  async function load() {
    const iteration=++version, projectId=project.value;
    rows.replaceChildren();
    status.textContent=projectId?"Teklifler yükleniyor…":"Bir proje seçin.";
    $("upload").hidden=true;
    if(!projectId)return;
    try{
      const result=await read(await fetch(url(projectId),{cache:"no-store"}));
      if(iteration!==version)return;
      status.textContent=result.items.length+" teklif";
      $("upload").hidden=false;
      for(const row of result.items){
        const tr=add(rows,"tr");
        add(tr,"td",row.supplier+" · "+row.reference);
        const days=Math.round((Date.parse(row.valid_until)-Date.parse(today()))/86400000);
        add(tr,"td",row.quote_date+" / "+row.valid_until+(days<0?" · Süresi doldu":days<=7?" · "+days+" gün kaldı":""));
        add(tr,"td",money(row.amount,row.currency)+(row.currency===result.currency?"":" ("+money(row.converted,result.currency)+")")+(row.rate_date?" · "+row.rate_date:""));
        add(tr,"td",row.incoterm+" · "+row.lead_days+" gün");
        add(tr,"td",statuses[row.status]);
        const actions=add(tr,"td");
        button(actions,"Teklifi Görüntüle",()=>preview(row));
        if(row.status!=="approved"||days<0)continue;
        button(actions,"Maliyet ekranına bağla",()=>{
          const reference=document.getElementById("catalogue-quotation-reference");
          reference.textContent=row.supplier+" · "+row.reference+" · "+money(row.amount,row.currency);
          reference.hidden=false;
          window.werkarQuotationDocuments.openCosts(projectId);
        });
        if(row.quotation_id&&window.werkarQuotationDocuments.canOrder())button(actions,"Sipariş hazırlığını aç",()=>window.werkarCatalogue.openOrder(row.quotation_id));
      }
    }catch(error){if(iteration===version)status.textContent=error.message;}
  }
  function choose(list) {
    const selected=[...list].slice(0,10);
    files=selected.map((file,index)=>({file,suffix:selected.length>1?"-"+String(index+1).padStart(2,"0"):""}));
    $("files-status").textContent=files.map(entry=>entry.file.name).join(" · ")+(files.length>1?" · Kayıtlara sıra son eki eklenir.":"");
  }
  formFields($("upload"));
  $("upload").onsubmit=event=>{event.preventDefault();return save(project.value,null,$("upload"),$("files-status"));};
  $("files").onchange=event=>choose(event.target.files);
  $("drop").ondragover=event=>{event.preventDefault();$("drop").dataset.dragging="";};
  $("drop").ondragleave=()=>delete $("drop").dataset.dragging;
  $("drop").ondrop=event=>{event.preventDefault();delete $("drop").dataset.dragging;choose(event.dataTransfer.files);};
  project.addEventListener("change",load);
  $("close").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>$("frame").removeAttribute("src"));
  document.addEventListener("werkar:quotation-documents-open",load);
  document.getElementById("logout").addEventListener("click",()=>{
    version++;files=[];rows.replaceChildren();status.textContent="";$("files").value="";$("files-status").textContent="";
    if(dialog.open)dialog.close();
    document.getElementById("catalogue-quotation-reference").hidden=true;
  });
})();
