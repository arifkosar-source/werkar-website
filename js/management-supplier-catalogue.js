import { decimal, expenseKinds, simulate } from "./management-simulator.js";
import { column, expenseFields, excel, importDecimal, parseImport, productFields } from "./management-catalogue-import.js";

const $ = id => document.getElementById(id);
const get = suffix => $("catalogue-"+suffix);
const status = $("supplier-catalogue-status");
const endpoint = "/api/admin/supplier_catalogue";
const local = document.documentElement.lang === "tr" ? "tr" : "en";
const regions = new Intl.DisplayNames([local],{type:"region",fallback:"none"});
const currencyNames = new Intl.DisplayNames([local],{type:"currency",fallback:"none"});
const currencies = new Set(Intl.supportedValuesOf("currency"));
const country = code => code ? code+" - "+(regions.of(code)||code) : "—";
const chosen = new Map(), projects = new Map(), rateCache = new Map();
let data, target="", requestKey, loadVersion=0, busy=false;
let sourceRows=[], headers=[], previewRows=[], mappingKey=0;
function node(tag,text,parent) {
  const element=document.createElement(tag);
  if(text!==null)element.textContent=text;
  parent?.append(element);
  return element;
}
function select(element, options, first="—") {
  const current=element.value;
  element.replaceChildren(...(first===null?[]:[new Option(first,"")]),...options.map(([key,label])=>new Option(label,key)));
  if([...element.options].some(option=>option.value===current))element.value=current;
  return element;
}
function field(parent,label,control) {
  const item=node("label",label,parent);
  item.append(control);
  return control;
}
function input(value="") {
  const element=node("input",null);
  element.value=value;
  return element;
}
function money(value,currency=target) {
  if(value===null||value===undefined)return "—";
  return new Intl.NumberFormat(local,{style:"currency",currency,currencyDisplay:"code"}).format(Number(value));
}
async function api(path="",payload) {
  const response=await fetch(endpoint+path,payload?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)}:{cache:"no-store"});
  const body=await response.json();
  if(!response.ok)throw new Error(body.error||response.statusText);
  return body;
}
const unique = values=>[...new Set(values.filter(Boolean))].sort();
const itemKey = row=>row.supplier_id+"/"+row.product_id;
function renderGrid() {
  const grid=get("grid");
  grid.replaceChildren();
  const supplier=get("supplier").value, category=get("category").value, origin=get("origin").value;
  const search=get("search").value.trim().toLocaleLowerCase(local);
  const visible=data.items.filter(row=>(!supplier||row.supplier_id===supplier)&&(!category||row.category===category)&&
    (!origin||(row.origin_country||"unknown")===origin)&&(!search||[row.sku,row.name,row.model,row.technical_specs].some(text=>text?.toLocaleLowerCase(local).includes(search))));
  for(const row of visible.slice(0,100)){
    const card=node("article",null,grid);card.className="catalogue-card";
    if(row.image_url){
      const image=node("img",null,card);image.src=row.image_url;image.alt=row.name;image.loading="lazy";image.referrerPolicy="no-referrer";
    }
    node("h3",row.sku+" · "+row.name,card);
    node("p",row.supplier+" · "+country(row.supplier_country),card);
    node("p","Menşei: "+country(row.origin_country),card);
    node("p",[row.category,row.model,row.technical_specs].filter(Boolean).join(" · "),card);
    if(row.catalogue_url){const link=node("a","Dijital katalog",card);link.href=row.catalogue_url;link.target="_blank";link.rel="noopener noreferrer";}
    if(data.can_price){
      node("p",row.unit_price===null?"Teklif bekleniyor / tahmini fiyat gir":money(row.unit_price,row.currency),card);
      const checkbox=node("input",null);checkbox.type="checkbox";checkbox.checked=chosen.has(itemKey(row));
      field(card,"Sepete ekle",checkbox);
      checkbox.addEventListener("change",()=>{
        if(checkbox.checked&&chosen.size>=20){checkbox.checked=false;status.textContent="Sepete en fazla 20 ürün eklenebilir.";return;}
        if(checkbox.checked)chosen.set(itemKey(row),{row,quantity:"1",unit:row.unit,unit_price:row.unit_price||"",currency:row.currency||"",rate_id:""});
        else chosen.delete(itemKey(row));
        renderLines();
      });
    }
  }
  if(!visible.length)node("p","Eşleşen ürün bulunamadı.",grid);
  if(visible.length>100)node("p",visible.length+" sonuç. İlk 100 ürün gösteriliyor.",grid);
}
async function load(){
  const version=++loadVersion;
  try{
    const active=$("active-project").value;
    const result=await api(active?"?"+new URLSearchParams({project_id:active}):"");
    if(version!==loadVersion)return;
    data=result;
    const visibleSuppliers=new Set(data.items.map(row=>row.supplier_id));
    select(get("supplier"),data.suppliers.filter(row=>!active||visibleSuppliers.has(row.id)).map(row=>[row.id,row.name]),"Tümü");
    select(get("import-supplier"),data.suppliers.map(row=>[row.id,row.name]));
    select(get("category"),unique(data.items.map(row=>row.category)).map(value=>[value,value]),"Tümü");
    select(get("origin"),[...unique(data.items.map(row=>row.origin_country)).map(code=>[code,country(code)]),["unknown","Menşei belirtilmemiş"]],"Tümü");
    get("simulator").hidden=!data.can_price;
    get("order").hidden=!data.can_order;
    get("import").hidden=!data.can_price;
    const canImportProducts=data.can_import;
    get("import-type").options[0].disabled=!canImportProducts;
    if(!canImportProducts)get("import-type").value="expenses";
    get("import-supplier-label").hidden=get("import-type").value==="expenses";
    status.textContent=data.storage_available?"":"Ürün fiyatı ve menşei kaydı bu ortamda henüz etkin değil.";
    renderGrid();renderLines();renderImport();
  }catch(error){if(version===loadVersion)status.textContent=error.message;}
}
function rateEntry(base) {
  if(base===target)return {current:{rate_decimal:"1",source_name:"Aynı para birimi"},locked:[]};
  const key=base+"/"+target;
  if(!rateCache.has(key)){
    const params=new URLSearchParams({mode:"rate",base,target});
    const state={loading:true};
    rateCache.set(key,state);
    api("?"+params).then(result=>Object.assign(state,result)).catch(()=>{state.current=null;}).finally(()=>{
      state.loading=false;
      for(const line of chosen.values())if(line.currency===base)refreshLineRate(line);
      recalculate();
    });
  }
  return rateCache.get(key);
}
function refreshLineRate(line) {
  if(!line.ratePicker)return;
  const entry=target&&line.currency?rateEntry(line.currency):{};
  select(line.ratePicker,(entry.locked||[]).map(rate=>[rate.id,[rate.rate_date,rate.source_name,rate.rate_decimal].join(" · ")]),"Referans kuru");
  line.ratePicker.value=line.rate_id;
  const rate=line.rate_id?entry.locked?.find(item=>item.id===line.rate_id):entry.current;
  line.rateNote.textContent=entry.loading?"Kur alınıyor…":rate?[rate.rate_decimal,rate.source_name,rate.rate_date,rate.stale?"Eski önbellek":""].filter(Boolean).join(" · "):"Kur bekleniyor";
}
const watch=(element,callback)=>{element.addEventListener("input",callback);return element;};
const unitOptions=[["each","Adet"],["m2","m²"],["m","Metretül"]];
function renderLines() {
  const container=get("lines");
  container.replaceChildren();
  for(const line of chosen.values()){
    const box=node("article",null,container);box.className="catalogue-line";
    node("h4",line.row.sku+" · "+line.row.supplier,box);
    const controls=node("div",null,box);controls.className="catalogue-controls";
    watch(field(controls,"Miktar",input(line.quantity)),event=>{line.quantity=event.target.value;recalculate();});
    const unit=field(controls,"Ölçü birimi",select(node("select",null),unitOptions,null));
    unit.value=line.unit;watch(unit,event=>{line.unit=event.target.value;recalculate();});
    watch(field(controls,"Birim alış fiyatı",input(line.unit_price)),event=>{line.unit_price=event.target.value;recalculate();});
    const currency=field(controls,"Para birimi",select(node("select",null),[...currencies].map(code=>[code,code+" - "+currencyNames.of(code)])));
    currency.value=line.currency;
    watch(currency,event=>{line.currency=event.target.value;line.rate_id="";refreshLineRate(line);recalculate();});
    line.ratePicker=field(controls,"Kur seçimi",node("select",null));
    watch(line.ratePicker,event=>{line.rate_id=event.target.value;refreshLineRate(line);recalculate();});
    line.rateNote=node("p",null,box);
    line.output=node("p",null,box);
    refreshLineRate(line);
  }
  recalculate();
}
function addExpense(value={kind:"packing",mode:"fixed",amount:"0"}) {
  if(get("expenses").children.length>=40)return false;
  const row=node("div",null,get("expenses"));row.className="catalogue-controls";
  const kind=field(row,"Gider türü",select(node("select",null),Object.entries(expenseKinds),null));kind.value=value.kind;kind.dataset.expense="kind";
  const mode=field(row,"Yöntem",select(node("select",null),[["fixed","Sabit"],["percent","Yüzde"]],null));mode.value=value.mode;mode.dataset.expense="mode";
  const amount=field(row,"Tutar",input(value.amount));amount.dataset.expense="amount";
  const remove=node("button","Kaldır",row);remove.type="button";
  remove.onclick=()=>{row.remove();recalculate();};
  return true;
}
function calculation(attempt=false){
  const lines=[...chosen.values()].map(line=>{
    const entry=target&&line.currency?rateEntry(line.currency):{};
    const rate=line.rate_id?entry.locked?.find(item=>item.id===line.rate_id):entry.current;
    return {supplier_id:line.row.supplier_id,product_id:line.row.product_id,unit:line.unit,quantity:line.quantity.trim(),
      currency:line.currency,unit_price:line.unit_price.trim(),rate_id:line.rate_id,rate:rate?.rate_decimal};
  });
  const expenses=[...get("expenses").children].map(row=>Object.fromEntries([...row.querySelectorAll("[data-expense]")].map(input=>[input.dataset.expense,input.value.trim()])));
  const values={lines,expenses,term:get("term").value,allocation:get("allocation").value,markup:get("markup").value.trim()};
  const result=target?simulate(values):null;
  if(attempt)return {result,values};
  [...chosen.values()].forEach((line,index)=>{
    const row=result?.rows[index];
    line.output.textContent=row?"Birim alış "+money(row.unitBase)+" · birim gider "+money(row.unitExtra)+
      " · birim teslim maliyeti "+money(row.unitLanded)+" · satır satış "+money(row.sale):"";
  });
  const summary=get("summary");
  summary.replaceChildren();
  if(result){
    node("p","Alış: "+money(result.base)+" · Gider: "+money(result.extra)+" · Teslim maliyeti: "+money(result.landed),summary);
    node("p","Satış fiyatı: "+money(result.sale)+" · Brüt marj: "+(result.margin===null?"—":"%"+result.margin),summary);
    if(result.excluded.length)node("p","Bu teslim şeklinin dışında: "+unique(result.excluded).map(key=>expenseKinds[key]).join(", "),summary);
  }else if(chosen.size)node("p",target?"Miktar, fiyat, kur ve giderleri kontrol edin. Miktara göre dağıtım için birimler aynı olmalı.":"Proje seçin.",summary);
  get("transfer").disabled=busy||!result;
  get("order").disabled=busy||!result||!get("place").value.trim()||new Set(lines.map(line=>line.supplier_id)).size!==1;
}
function recalculate(){calculation();}
function projectChange(){
  target=projects.get(get("project").value)?.base_currency||"";
  for(const line of chosen.values()){line.rate_id="";refreshLineRate(line);}
  recalculate();
}
async function transfer(action) {
  const {result,values}=calculation(true);
  if(!result||busy)return;
  const project_id=get("project").value;
  const signature=JSON.stringify({action,project_id,values,place:get("place").value});
  if(!requestKey||signature!==requestKey.signature)requestKey={signature,key:crypto.randomUUID()};
  busy=true;recalculate();
  try{
    const response=await api("",{...values,project_id,action,key:requestKey.key,named_place:get("place").value});
    status.textContent=action==="project"?"Proje ürünleri ve maliyet senaryosu kaydedildi. Önceden bağlı ürün miktarları korundu.":"Teklif taslağı oluşturuldu.";
    if(response.quotation_id)await window.werkarCatalogue.openOrder(response.quotation_id);
  }catch(error){status.textContent=error.message;}
  finally{busy=false;recalculate();}
}
const importStatus=get("import-status");
const importFields=()=>get("import-type").value==="expenses"?expenseFields:productFields;
function normalizeRow(row) {
  const values=Object.fromEntries(Object.entries(row.data).map(([key,value])=>[key,value.trim()]));
  if(importFields()===expenseFields){
    values.amount=importDecimal(values.amount);
    values.kind=Object.hasOwn(expenseKinds,values.kind)?values.kind:Object.keys(expenseKinds).find(key=>expenseKinds[key]===values.kind)||values.kind;
    values.mode=({Sabit:"fixed",Yüzde:"percent"})[values.mode]||values.mode;
  }else{
    values.unit_price=importDecimal(values.unit_price);
    values.origin_country=values.origin_country.toUpperCase().replace(/^([A-Z]{2})\s+[-–].*/,"$1");
    values.currency=values.currency.toUpperCase();
    values.unit=({Adet:"each","m²":"m2",Metretül:"m"})[values.unit]||values.unit||"each";
  }
  return values;
}
function errorsFor(values) {
  if(importFields()===expenseFields)return [
    ...(!Object.hasOwn(expenseKinds,values.kind)?["kind"]:[]),...(!["fixed","percent"].includes(values.mode)?["mode"]:[]),
    ...(decimal(values.amount)===null?["amount"]:[])
  ];
  const bad=["sku","name","category"].filter(key=>!values[key]||values[key].length>({sku:80,name:200,category:120})[key]);
  if(!/^[A-Z]{2}$/.test(values.origin_country)||!regions.of(values.origin_country))bad.push("origin_country");
  if(values.unit_price!==""&&decimal(values.unit_price)===null)bad.push("unit_price");
  if(values.unit_price!==""?!currencies.has(values.currency):!!values.currency)bad.push("currency");
  if(!unitOptions.some(([key])=>key===values.unit))bad.push("unit");
  for(const key of ["catalogue_url","image_url"]){
    if(!values[key])continue;
    try{const url=new URL(values[key]);if(url.protocol!=="https:"||url.username||url.password||url.href.length>1000)bad.push(key);}
    catch{bad.push(key);}
  }
  return bad;
}
function validatePreview(row,controls,message) {
  const invalid=errorsFor(normalizeRow(row));
  for(const [key,control] of Object.entries(controls))control.setAttribute("aria-invalid",String(invalid.includes(key)));
  message.textContent=row.error||invalid.map(key=>importFields()[key]).join(", ");
}
function renderImport(){
  const container=get("preview");
  container.replaceChildren();
  if(!previewRows.length)return;
  const table=node("table",null,container);
  const head=node("tr",null,node("thead",null,table));
  for(const label of Object.values(importFields()))node("th",label,head);
  node("th","Durum",head);
  const body=node("tbody",null,table);
  for(const [index,row] of previewRows.entries()){
    const tr=node("tr",null,body), controls={};
    for(const [key,label] of Object.entries(importFields())){
      const control=input(row.data[key]||"");
      node("td",null,tr).append(control);
      control.setAttribute("aria-label",(index+1)+" · "+label);
      controls[key]=control;
    }
    const message=node("span",null,node("td",null,tr));
    for(const [key,control] of Object.entries(controls))watch(control,()=>{
      row.data[key]=control.value;row.error="";validatePreview(row,controls,message);
    });
    validatePreview(row,controls,message);
  }
}
function applyMapping(){
  const fields=Object.keys(importFields());
  previewRows=sourceRows.map(row=>({data:Object.fromEntries(fields.map(key=>{
    const index=get("mapping").querySelector('[data-field="'+key+'"]').value;
    return [key,index===""?"":row[Number(index)]||""];
  }))}));
  renderImport();
}
function renderMapping(){
  get("mapping").replaceChildren();
  if(!headers.length)return;
  for(const [key,label] of Object.entries(importFields())){
    const control=field(get("mapping"),label,select(node("select",null),headers.map((title,i)=>[String(i),title||"#"+(i+1)]),"Eşleştirilmedi"));
    control.dataset.field=key;
    const index=column(headers,key,label);if(index>=0)control.value=String(index);
    control.addEventListener("change",applyMapping);
  }
  applyMapping();
}
function download(bytes,extension,type){
  const url=URL.createObjectURL(new Blob([bytes],{type}));
  const link=node("a",null);link.href=url;link.download="werkar-"+get("import-type").value+"."+extension;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const template=()=>[Object.keys(importFields()),importFields()===expenseFields?
  ["packing","fixed","125"]:["DEMO-001","Demo pencere","08 - Openings","TR","145","EUR","each","","","",""]];
async function saveImport(){
  if(busy)return;
  const candidates=[];
  previewRows.forEach((row,index)=>{
    row.error="";
    const values=normalizeRow(row);
    if(errorsFor(values).length===0)candidates.push({row,values,index});
  });
  if(!candidates.length){importStatus.textContent="Önce en az bir satırı düzeltin.";renderImport();return;}
  busy=true;get("import-save").disabled=true;
  try{
    if(importFields()===expenseFields){
      let added=0;
      for(const {row,values} of candidates){
        if(addExpense(values)){row.saved=true;added++;}
        else row.error="Simülatörde en fazla 40 gider tutulabilir.";
      }
      importStatus.textContent=added+" gider simülatöre eklendi.";recalculate();
    }else{
      if(!data?.can_import||!get("import-supplier").value)throw new Error("Yetkili bir tedarikçi seçin.");
      const supplier=get("import-supplier").value;
      let saved=0;
      for(let offset=0;offset<candidates.length;offset+=14){
        const batch=candidates.slice(offset,offset+14);
        const result=await api("",{action:"import",supplier_id:supplier,rows:batch.map(item=>item.values)});
        const rejected=new Map(result.errors.map(item=>[item.index,item.error]));
        batch.forEach(({row},index)=>{row.error=rejected.get(index)||"";row.saved=!row.error;});
        saved+=result.saved;
      }
      importStatus.textContent=saved+" ürün kaydedildi.";
      await load();
    }
    previewRows=previewRows.filter(row=>!row.saved);
    if(previewRows.length)importStatus.textContent+=" "+previewRows.length+" satır düzeltme bekliyor.";
  }catch(error){
    const completed=previewRows.filter(row=>row.saved).length;
    previewRows=previewRows.filter(row=>!row.saved);
    importStatus.textContent=(completed?completed+" ürün kaydedildi. ":"")+error.message;
    if(completed)await load();
  }finally{busy=false;get("import-save").disabled=false;renderImport();recalculate();}
}
for(const control of ["supplier","category","origin","search"])watch(get(control),()=>{if(data)renderGrid();});
for(const control of ["term","allocation","markup","place","expenses"])watch(get(control),recalculate);
get("project").addEventListener("change",projectChange);
get("add-expense").onclick=()=>{addExpense();recalculate();};
get("transfer").onclick=()=>transfer("project");
get("order").onclick=()=>transfer("order");
get("rates-refresh").onclick=()=>{rateCache.clear();for(const line of chosen.values())refreshLineRate(line);recalculate();};
get("import-type").onchange=()=>{
  mappingKey++;headers=[];sourceRows=[];previewRows=[];get("import-file").value="";
  get("import-supplier-label").hidden=get("import-type").value==="expenses";renderMapping();renderImport();
};
get("import-manual").onclick=()=>{
  if(previewRows.length>=100)return;
  previewRows.push({data:Object.fromEntries(Object.keys(importFields()).map(key=>[key,""]))});
  renderImport();
};
get("import-file").onchange=async event=>{
  const file=event.target.files[0];
  if(!file)return;
  const key=++mappingKey;
  try{
    const [head,...rows]=await parseImport(file);
    if(key!==mappingKey)return;
    headers=head;sourceRows=rows;importStatus.textContent="Sütunları eşleştirin ve satırları kontrol edin.";renderMapping();
  }catch(error){if(key===mappingKey)importStatus.textContent=error.message;}
};
get("template-csv").onclick=()=>download("\uFEFF"+template().map(row=>row.join(",")).join("\r\n"),"csv","text/csv");
get("template-excel").onclick=async()=>{
  try{download((await excel({template:template()})).bytes,"xlsx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");}
  catch(error){importStatus.textContent=error.message;}
};
get("import-save").onclick=saveImport;
document.addEventListener("werkar:projects",event=>{
  projects.clear();for(const project of event.detail)projects.set(project.id,project);
  queueMicrotask(projectChange);
});
document.addEventListener("werkar:catalogue-open",load);
document.addEventListener("werkar:active-project",()=>{
  loadVersion++;
  data=null;
  chosen.clear();
  requestKey=null;
  get("grid").replaceChildren();
  get("expenses").replaceChildren();
  get("place").value="";
  renderLines();
  if(!$("supplier-catalogue-center").hidden)load();
});
$("logout").addEventListener("click",()=>{
  loadVersion++;data=null;target="";chosen.clear();rateCache.clear();requestKey=null;
  mappingKey++;headers=[];sourceRows=[];previewRows=[];
  get("grid").replaceChildren();get("lines").replaceChildren();get("expenses").replaceChildren();get("preview").replaceChildren();
  get("mapping").replaceChildren();get("summary").replaceChildren();get("import-file").value="";
  status.textContent="";importStatus.textContent="";
});
