(()=>{"use strict";
const keys=["title","token","connect","new","code","name","country","city","type","residential","commercial","industrial","other","currency","responsible","save","list","status","logout"],dict={"tr":["Proje yönetimi","Yönetici erişim anahtarı","Bağlan","Yeni proje","Proje kodu","Proje adı","Ülke kodu (ISO)","Şehir","Proje türü","Konut","Ticari","Endüstriyel","Diğer","Ana para birimi (ISO)","Proje sorumlusu","Projeyi kaydet","Projeler","Durum","Çıkış"],"de":["Projektverwaltung","Administrator-Zugangsschlüssel","Verbinden","Neues Projekt","Projektcode","Projektname","Ländercode (ISO)","Stadt","Projekttyp","Wohnbau","Gewerbe","Industrie","Sonstige","Basiswährung (ISO)","Projektverantwortlicher","Projekt speichern","Projekte","Status","Abmelden"],"fr":["Gestion de projets","Jeton d’accès administrateur","Connexion","Nouveau projet","Code projet","Nom du projet","Code pays (ISO)","Ville","Type de projet","Résidentiel","Commercial","Industriel","Autre","Devise de référence (ISO)","Responsable du projet","Enregistrer","Projets","Statut","Déconnexion"]};let saved="";try{saved=localStorage.getItem("werkarLang")}catch{}const requested=new URLSearchParams(location.search).get("lang");const lang=[requested,saved,"en"].find(x=>["en","tr","de","fr"].includes(x));document.documentElement.lang=lang;if(dict[lang])document.querySelectorAll("[data-t]").forEach(el=>{const i=keys.indexOf(el.dataset.t);if(i>=0)el.textContent=dict[lang][i]});


const masterKeys=["suppliers","suppliers.name","suppliers.country_code","suppliers.city","suppliers.website","suppliers.contact_name","suppliers.email","suppliers.phone","products","products.sku","products.name","products.category","products.model","products.technical_specs","products.catalogue_url","products.image_url","save"],masterDict={"tr":["Tedarikçiler","Firma adı *","Ülke kodu *","Şehir *","İnternet sitesi","Yetkili kişi","E-posta","Telefon","Ürünler","Ürün kodu *","Ürün adı *","Ürün grubu *","Model","Teknik özellikler","Katalog bağlantısı","Görsel bağlantısı","Kaydet"],"de":["Lieferanten","Firmenname *","Ländercode *","Stadt *","Website","Kontaktperson","E-Mail","Telefon","Produkte","Artikelnummer *","Produktname *","Kategorie *","Modell","Technische Daten","Katalog-URL","Bild-URL","Speichern"],"fr":["Fournisseurs","Nom de société *","Code pays *","Ville *","Site web","Contact","Courriel","Téléphone","Produits","Référence *","Nom du produit *","Catégorie *","Modèle","Caractéristiques techniques","URL du catalogue","URL de l’image","Enregistrer"]};
if(masterDict[lang])document.querySelectorAll("[data-master]").forEach(el=>{const i=masterKeys.indexOf(el.dataset.master);if(i>=0)el.textContent=masterDict[lang][i]});
const uiTranslations={"Compliance":["Uygunluk belgeleri","Konformität","Conformité"],"Project products":["Proje ürünleri","Projektprodukte","Produits du projet"],"Supplier products":["Tedarikçi ürünleri","Lieferantenprodukte","Produits fournisseurs"],"Product":["Ürün","Produkt","Produit"],"Project":["Proje","Projekt","Projet"],"Supplier":["Tedarikçi","Lieferant","Fournisseur"],"Market country":["Hedef ülke","Zielland","Pays cible"],"Requirement":["Gereklilik","Anforderung","Exigence"],"Evidence URL":["Belge bağlantısı","Nachweis-URL","URL du justificatif"],"Quantity":["Miktar","Menge","Quantité"],"Unit":["Birim","Einheit","Unité"],"Supplier reference":["Tedarikçi referansı","Lieferantenreferenz","Référence fournisseur"],"Record saved.":["Kayıt tamamlandı.","Datensatz gespeichert.","Enregistrement effectué."],"Record saved; list refresh failed.":["Kayıt tamamlandı; liste yenilenemedi.","Gespeichert; Liste konnte nicht aktualisiert werden.","Enregistré ; actualisation impossible."],"Project saved.":["Proje kaydedildi.","Projekt gespeichert.","Projet enregistré."],"Project saved; list refresh failed.":["Proje kaydedildi; liste yenilenemedi.","Projekt gespeichert; Aktualisierung fehlgeschlagen.","Projet enregistré ; actualisation impossible."],"Project service is not configured.":["Proje servisi yapılandırılmamış.","Projektdienst nicht konfiguriert.","Service projet non configuré."],"Request failed":["İşlem başarısız.","Anfrage fehlgeschlagen.","Échec de la requête."]};Object.assign(uiTranslations,{"Quotations":["Teklifler","Angebote","Devis"],"Quotation lines":["Teklif kalemleri","Angebotspositionen","Lignes de devis"],"Export costs":["İhracat giderleri","Exportkosten","Coûts d’exportation"],"Quotation comparison":["Teklif karşılaştırması","Angebotsvergleich","Comparaison des devis"],"Quotation decisions":["Teklif kararları","Angebotsentscheidungen","Décisions sur les devis"],"Purchase orders":["Satın alma siparişleri","Bestellungen","Bons de commande"],"Shipments":["Sevkiyatlar","Sendungen","Expéditions"],"Shipment packages":["Sevkiyat paketleri","Packstücke","Colis"],"Shipment documents":["Sevkiyat belgeleri","Versanddokumente","Documents d’expédition"],"Shipment events":["Sevkiyat hareketleri","Versandereignisse","Événements d’expédition"],"Shipment summary":["Sevkiyat özeti","Versandübersicht","Résumé d’expédition"],"Historical exchange rates":["Tarihsel döviz kurları","Historische Wechselkurse","Taux de change historiques"],"Project costs":["Proje maliyetleri","Projektkosten","Coûts du projet"],"Historical conversions":["Tarihsel kur dönüşümleri","Historische Umrechnungen","Conversions historiques"],"Reference exchange rate lookup":["Referans kur sorgulama","Referenzkursabfrage","Recherche du taux de référence"],"Project cost report":["Proje maliyet raporu","Projektkostenbericht","Rapport des coûts du projet"],"Executive dashboard":["Yönetim panosu","Managementübersicht","Tableau de bord de direction"],"Project and supplier activity":["Proje ve tedarikçi faaliyetleri","Projekt- und Lieferantenaktivität","Activité des projets et fournisseurs"],"Consolidated financial report":["Konsolide finansal rapor","Konsolidierter Finanzbericht","Rapport financier consolidé"],"User management":["Kullanıcı yönetimi","Benutzerverwaltung","Gestion des utilisateurs"],"Quotation readiness":["Teklif hazırlık kontrolü","Angebotsprüfung","Vérification du devis"],"Access audit":["Erişim denetimi","Zugriffsprüfung","Audit des accès"],"Technical and financial review":["Teknik ve finansal inceleme","Technische und finanzielle Prüfung","Examen technique et financier"],"Final approval readiness":["Nihai onay uygunluğu","Prüfung der endgültigen Freigabe","Vérification de l’approbation finale"]});const translate=s=>uiTranslations[s]?.[["tr","de","fr"].indexOf(lang)]||s;
for(const el of document.querySelectorAll("h2,label")){for(const n of el.childNodes){if(n.nodeType===3&&n.textContent.trim())n.textContent=translate(n.textContent.trim())}}
const $=id=>document.getElementById(id);let token="",capabilities=null;
const message=t=>$("message").textContent=translate(t);
async function api(method="GET",body,resource="projects"){const r=await fetch("/api/admin/"+resource,{method,headers:{"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});if(!r.headers.get("content-type")?.includes("application/json"))throw Error("Project service is not configured.");const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");return data}
async function load(){const data=await api();populate("projects",data.projects);const rows=$("rows");rows.replaceChildren();for(const p of data.projects){const tr=document.createElement("tr");for(const k of ["code","name","city","base_currency","status"]){const td=document.createElement("td");td.textContent=p[k]??"";tr.append(td)}rows.append(tr)}}
$("auth").addEventListener("submit",async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{capabilities=await api("GET",undefined,"session");token="active";applyCapabilities();$("identity-info").textContent=capabilities.name+" · "+capabilities.roles.join(", ");if(capabilities.read.includes("projects"))await load();$("login").hidden=true;$("panel").hidden=false;message("")}catch(err){token="";message(err.message)}finally{btn.disabled=false}});
$("project").addEventListener("submit",async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{await api("POST",Object.fromEntries(new FormData(e.target)));e.target.reset();message("Project saved.");try{await load()}catch{message("Project saved; list refresh failed.")}}catch(err){message(err.message)}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{token="";capabilities=null;$("identity-info").textContent="";$("rows").replaceChildren();$("project").reset();$("panel").hidden=true;$("login").hidden=false;message("");location.assign("/cdn-cgi/access/logout")});

let session=0;
const records={};
function populate(resource,items){records[resource]=items;document.querySelectorAll("select[data-source="+resource+"]").forEach(el=>{const old=el.value;el.replaceChildren(new Option("—",""));for(const p of items)el.add(new Option([p.code||p.sku||p.reference||p.order_number||(p.rate_date?[p.rate_date,p.source_currency,p.target_currency,p.rate_decimal].join(" / "):""),p.name].filter(Boolean).join(" · "),p.id));el.value=old})}
const masterFields={fx_rates:["rate_date","source_currency","target_currency","rate_decimal","source_name"],cost_entries:["project_id","transaction_date","cost_type","amount_decimal","currency","cost_basis","reference"],cost_conversions:["cost_id","target_currency","fx_rate_id"],shipment_events:["shipment_id","event_type","event_date","notes","actor_id"],shipments:["reference","purchase_order_id","destination_place","transport_mode","status"],shipment_packages:["shipment_id","package_reference","length_cm","width_cm","height_cm","gross_weight_kg","volume_m3"],shipment_documents:["shipment_id","document_type","document_reference","status"],quotation_decisions:["quotation_id","previous_status","new_status","actor_id","reason"],purchase_orders:["order_number","quotation_id","status","created_at"],quotation_lines:["quotation_id","product_id","quantity_decimal","unit","unit_price_decimal"],quotation_costs:["quotation_id","cost_type","amount_decimal","currency","included_in_price"],quotations:["reference","project_id","supplier_id","currency","incoterm","status"],product_compliance:["product_id","market_country","requirement","status"],project_products:["project_id","product_id","quantity","unit"],supplier_products:["supplier_id","product_id","supplier_reference"],suppliers:["name","country_code","city","contact_name"],products:["sku","name","category","model"]};
function applyCapabilities(){
 $("final-approval-center").hidden=!capabilities?.roles.includes("administrator");
 $("review-center").hidden=!capabilities?.roles.some(r=>["administrator","auditor","project_manager","finance"].includes(r));
 $("audit-center").hidden=!capabilities?.roles.some(r=>["administrator","auditor"].includes(r));
 $("approval-check-center").hidden=!capabilities?.read.includes("quotation_decisions");
 $("users-center").hidden=!capabilities?.roles.includes("administrator");
 const canRead=r=>capabilities?.read.includes(r),canWrite=r=>capabilities?.write.includes(r);
 for(const resource of Object.keys(masterFields)){
 const form=$(resource+"-form"),rows=$(resource+"-rows"),section=(form||rows)?.closest("section");
 if(section)section.hidden=!canRead(resource)&&!canWrite(resource);
 if(form)form.hidden=!canWrite(resource);
 }
 $("project").closest("section").hidden=!canWrite("projects");
 $("rows").closest("section").hidden=!canRead("projects");
 for(const [id,resource] of [["compare-form","quotation_totals"],["shipment-summary-form","shipment_summary"],["fx-lookup-form","fx_lookup"],["cost-report-form","cost_report"],["executive-dashboard","dashboard"],["performance-report","dashboard"],["finance-report","dashboard"]]){
 const el=$(id);if(el)el.closest("section").hidden=!canRead(resource);
 }
}
async function loadMaster(resource){if(!capabilities?.read.includes(resource))return;const current=session;const data=await api("GET",undefined,resource);if(current!==session||!token)return;populate(resource,data.items);const rows=$(resource+"-rows");rows.replaceChildren();for(const p of data.items){const tr=document.createElement("tr");for(const k of masterFields[resource]){const td=document.createElement("td");const source={product_id:"products",project_id:"projects",supplier_id:"suppliers",quotation_id:"quotations",purchase_order_id:"purchase_orders",shipment_id:"shipments",cost_id:"cost_entries",fx_rate_id:"fx_rates"}[k];td.textContent=source?(records[source]?.find(x=>x.id===p[k])?.name||records[source]?.find(x=>x.id===p[k])?.reference||records[source]?.find(x=>x.id===p[k])?.order_number||records[source]?.find(x=>x.id===p[k])?.rate_date||p[k]):(k==="volume_m3"?(p.length_cm*p.width_cm*p.height_cm/1000000).toFixed(3):(p[k]??""));tr.append(td)}rows.append(tr)}}
for(const resource of Object.keys(masterFields).filter(r=>$(r+"-form"))){$(resource+"-form").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter;btn.disabled=true;try{const payload=Object.fromEntries(new FormData(e.target));if(resource==="project_products")payload.quantity=Number(payload.quantity);if(resource==="quotation_costs")payload.included_in_price=Number(payload.included_in_price);if(resource==="shipment_packages")for(const k of ["length_cm","width_cm","height_cm","gross_weight_kg"])payload[k]=Number(payload[k]);await api("POST",payload,resource);if(current!==session)return;e.target.reset();message("Record saved.");try{await loadMaster(resource);if(resource==="quotation_decisions")await loadMaster("quotations");if(resource==="shipment_events")await loadMaster("shipments")}catch{if(current===session)message("Record saved; list refresh failed.")}}catch(err){if(current===session)message(err.message)}finally{btn.disabled=false}})}
$("auth").addEventListener("submit",()=>{session++});
$("logout").addEventListener("click",()=>{session++;for(const source of ["projects","products","suppliers","quotations","purchase_orders","shipments","fx_rates","cost_entries","cost_conversions"])populate(source,[]);for(const resource of Object.keys(masterFields)){$(resource+"-rows").replaceChildren();$(resource+"-form")?.reset()}});
new MutationObserver(()=>{if(!$("panel").hidden&&token){Promise.all(["suppliers","products"].map(loadMaster)).then(()=>Promise.all(["product_compliance","project_products","supplier_products","quotations"].map(loadMaster))).then(()=>Promise.all(["quotation_lines","quotation_costs","quotation_decisions","purchase_orders"].map(loadMaster))).then(()=>loadMaster("shipments")).then(()=>Promise.all(["shipment_packages","shipment_documents","shipment_events"].map(loadMaster))).then(()=>Promise.all(["fx_rates","cost_entries"].map(loadMaster))).then(()=>loadMaster("cost_conversions")).catch(err=>{if(token)message(err.message)})}}).observe($("panel"),{attributes:true,attributeFilter:["hidden"]});

$("compare-form").addEventListener("submit",async e=>{
 e.preventDefault();const current=session,btn=e.submitter,ids=Object.fromEntries(new FormData(e.target)),rows=$("compare-rows"),warning=$("compare-warning");rows.replaceChildren();warning.textContent="";
 const a=records.quotations?.find(x=>x.id===ids.first),b=records.quotations?.find(x=>x.id===ids.second);
 if(!a||!b||a.id===b.id||a.project_id!==b.project_id){warning.textContent="Select two different quotations for the same project.";return}
 btn.disabled=true;
 try{const [x,y]=await Promise.all([a,b].map(q=>api("GET",undefined,"quotation_totals?id="+encodeURIComponent(q.id))));if(current!==session||!token)return;
 for(const c of new Set([...Object.keys(x.amounts),...Object.keys(y.amounts)])){const tr=document.createElement("tr");for(const v of [c,x.amounts[c]??"—",y.amounts[c]??"—"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}rows.append(tr)}
 warning.textContent="Recorded subtotals only; missing costs, quantities, delivery terms and exchange rates must be checked before selection. "+a.incoterm+" / "+b.incoterm;
 }catch(err){if(current===session)warning.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{$("compare-rows").replaceChildren();$("compare-warning").textContent="";$("compare-form").reset()});

$("shipment-summary-form").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter,out=$("shipment-summary-output");out.textContent="";btn.disabled=true;try{const id=new FormData(e.target).get("shipment_id"),s=await api("GET",undefined,"shipment_summary?id="+encodeURIComponent(id));if(current!==session||!token)return;out.textContent=s.package_count+" packages · "+Number(s.volume_m3).toFixed(3)+" m³ · "+Number(s.weight_kg).toFixed(2)+" kg"}catch(err){if(current===session)out.textContent=err.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{$("shipment-summary-form").reset();$("shipment-summary-output").textContent=""});

let referenceRate=null;
function clearReferenceRate(){referenceRate=null;$("fx-copy").disabled=true;$("fx-lookup-output").textContent=""}
$("fx-lookup-form").addEventListener("input",clearReferenceRate);
$("fx-lookup-form").addEventListener("submit",async e=>{e.preventDefault();clearReferenceRate();const current=session,btn=e.submitter,p=new URLSearchParams(new FormData(e.target));btn.disabled=true;try{const result=await api("GET",undefined,"fx_lookup?"+p.toString());if(current!==session||!token||p.toString()!==new URLSearchParams(new FormData(e.target)).toString())return;referenceRate=result;$("fx-lookup-output").textContent=[result.rate_date,result.source_currency+" / "+result.target_currency,result.rate_decimal,result.source_name].join(" · ");$("fx-copy").disabled=false}catch(err){if(current===session)$("fx-lookup-output").textContent=err.message}finally{btn.disabled=false}});
$("fx-copy").addEventListener("click",()=>{if(!referenceRate||!token)return;const form=$("fx_rates-form");for(const k of ["rate_date","source_currency","target_currency","rate_decimal","source_name","source_reference"])form.elements.namedItem(k).value=referenceRate[k];form.scrollIntoView({block:"start"})});
$("logout").addEventListener("click",()=>{clearReferenceRate();$("fx-lookup-form").reset()});

$("cost-report-form").addEventListener("submit",async e=>{
 e.preventDefault();const current=session,btn=e.submitter,rows=$("cost-report-rows"),out=$("cost-report-status"),params=new URLSearchParams(new FormData(e.target));rows.replaceChildren();out.textContent="";btn.disabled=true;
 try{const report=await api("GET",undefined,"cost_report?"+params.toString());if(current!==session||!token)return;
 for(const row of report.rows){const tr=document.createElement("tr");for(const value of [row.type,row.estimatedCount?row.estimated:"—",row.actualCount?row.actual:"—",row.variance??"—",row.missing]){const td=document.createElement("td");td.textContent=String(value);tr.append(td)}rows.append(tr)}
 out.textContent="Recorded subtotals ("+report.currency+"). Missing conversions: "+report.missing.length+". Report completeness has not been verified.";
 }catch(err){if(current===session)out.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{$("cost-report-form").reset();$("cost-report-rows").replaceChildren();$("cost-report-status").textContent=""});

$("dashboard-refresh").addEventListener("click",async ()=>{
 const current=session,btn=$("dashboard-refresh"),rows=$("dashboard-rows"),out=$("dashboard-status");rows.replaceChildren();out.textContent="";btn.disabled=true;
 try{const report=await api("GET",undefined,"dashboard");if(current!==session||!token)return;
 for(const [name,items] of Object.entries(report.metrics)){for(const item of items){const tr=document.createElement("tr");for(const v of [name,item.status??"Total",item.count]){const td=document.createElement("td");td.textContent=String(v);tr.append(td)}rows.append(tr)}}
 out.textContent="Updated: "+report.generated_at+" · Date basis: "+report.date_basis+" · Financial totals unavailable.";
 }catch(err){if(current===session)out.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{$("dashboard-rows").replaceChildren();$("dashboard-status").textContent=""});

function clearPerformance(){for(const id of ["performance-projects","performance-suppliers"])$(id).replaceChildren();for(const id of ["performance-status","performance-risks"])$(id).textContent=""}
$("performance-refresh").addEventListener("click",async()=>{
 const current=session,btn=$("performance-refresh");clearPerformance();btn.disabled=true;
 try{const report=await api("GET",undefined,"dashboard?view=performance");if(current!==session||!token)return;
 for(const [id,items,keys] of [["performance-projects",report.projects,["code","name","status","quotation_count","order_count","overdue_count"]],["performance-suppliers",report.suppliers,["name","country_code","quotation_count","order_count"]]])for(const item of items){const tr=document.createElement("tr");for(const k of keys){const td=document.createElement("td");td.textContent=String(item[k]??"—");tr.append(td)}$(id).append(tr)}
 $("performance-risks").textContent="Expired quotations: "+report.expired_quotations+" · Unresolved document records: "+report.unresolved_document_records;
 $("performance-status").textContent="Activity counts, not supplier quality ratings. Up to "+report.limit+" records per list. Date basis: "+report.date_basis;
 }catch(err){if(current===session)$("performance-status").textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",clearPerformance);

let financeReport=null;
function clearFinance(){financeReport=null;$("finance-export").disabled=true;$("finance-rows").replaceChildren();$("finance-status").textContent=""}
$("finance-form").addEventListener("change",clearFinance);
$("finance-form").addEventListener("submit",async e=>{
 e.preventDefault();clearFinance();const current=session,btn=e.submitter,p=new URLSearchParams(new FormData(e.target));btn.disabled=true;
 try{const report=await api("GET",undefined,"dashboard?view=finance&"+p.toString());if(current!==session||!token||p.toString()!==new URLSearchParams(new FormData(e.target)).toString())return;
 financeReport=report;for(const row of report.rows){const tr=document.createElement("tr");for(const v of [row.type,row.estimatedCount?row.estimated:"—",row.actualCount?row.actual:"—",row.variance??"—",row.missing]){const td=document.createElement("td");td.textContent=String(v);tr.append(td)}$("finance-rows").append(tr)}
 $("finance-status").textContent="Recorded subtotals ("+report.currency+"). Missing conversions: "+report.missing.length+". Completeness not verified.";$("finance-export").disabled=false;
 }catch(err){if(current===session)$("finance-status").textContent=err.message}finally{btn.disabled=false}
});
$("finance-export").addEventListener("click",()=>{
 if(!token||!financeReport)return;const r=financeReport;
 const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const lines=[["Currency",r.currency],["Generated",r.generated_at],["Completeness","Not verified"],["Missing conversions",r.missing.length],["Cost type","Estimated","Actual","Variance","Missing conversions"],...r.rows.map(x=>[x.type,x.estimatedCount?x.estimated:"",x.actualCount?x.actual:"",x.variance,x.missing])];
 const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(l=>l.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="werkar-finance-"+r.currency+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$("logout").addEventListener("click",()=>{clearFinance();$("finance-form").reset()});

async function loadUsers(){
 const current=session;const data=await api("GET",undefined,"users");if(current!==session||!token)return;
 const rows=$("users-rows");rows.replaceChildren();
 for(const u of data.items){const tr=document.createElement("tr");for(const v of [u.display_name,u.roles,u.status]){const td=document.createElement("td");td.textContent=v??"";tr.append(td)}
 const td=document.createElement("td"),btn=document.createElement("button");btn.type="button";btn.textContent=u.status==="active"?"Disable":"Activate";btn.disabled=(u.roles||"").split(",").includes("administrator");btn.addEventListener("click",async()=>{btn.disabled=true;try{await api("POST",{action:"set_status",id:u.id,status:u.status==="active"?"disabled":"active"},"users");if(current===session&&token)await loadUsers()}catch(e){if(current===session&&token)$("users-status").textContent=e.message}finally{btn.disabled=false}});td.append(btn);if(u.status==="disabled"&&!btn.disabled){const select=document.createElement("select");select.multiple=true;select.setAttribute("aria-label","Account roles");for(const role of ["project_manager","procurement","logistics","finance","auditor"]){const opt=document.createElement("option");opt.value=role;opt.textContent=role;opt.selected=(u.roles||"").split(",").includes(role);select.append(opt)}const save=document.createElement("button");save.type="button";save.textContent="Save roles";save.addEventListener("click",async()=>{save.disabled=true;try{await api("POST",{action:"set_roles",id:u.id,roles:Array.from(select.selectedOptions,o=>o.value)},"users");if(current===session&&token)await loadUsers()}catch(e){if(current===session&&token)$("users-status").textContent=e.message}finally{save.disabled=false}});td.append(select,save)}tr.append(td);rows.append(tr)}
}
$("users-refresh").addEventListener("click",async()=>{try{await loadUsers()}catch(e){if(token)$("users-status").textContent=e.message}});
$("users-create").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter,f=new FormData(e.target);btn.disabled=true;try{await api("POST",{identity_subject:f.get("identity_subject"),display_name:f.get("display_name"),roles:f.getAll("roles")},"users");if(current!==session||!token)return;e.target.reset();$("users-status").textContent="Account created (disabled).";await loadUsers()}catch(err){if(current===session&&token)$("users-status").textContent=err.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{$("users-center").hidden=true;$("users-rows").replaceChildren();$("users-create").reset();$("users-status").textContent=""});

function clearApproval(){ $("approval-check-issues").replaceChildren();$("approval-check-status").textContent=""; }
$("approval-check-form").addEventListener("change",clearApproval);
$("approval-check-form").addEventListener("submit",async e=>{
 e.preventDefault();clearApproval();const current=session,id=new FormData(e.target).get("quotation_id"),btn=e.submitter;btn.disabled=true;
 try{const report=await api("GET",undefined,"quotation_decisions?check="+encodeURIComponent(id));if(current!==session||!token||id!==new FormData(e.target).get("quotation_id"))return;
 for(const issue of report.issues){const li=document.createElement("li");li.textContent=issue;$("approval-check-issues").append(li)}
 $("approval-check-status").textContent=(report.recordChecksPassed?"Record checks passed.":"Missing or invalid records.")+" Final approval remains disabled.";
 }catch(err){if(current===session&&token)$("approval-check-status").textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{clearApproval();$("approval-check-form").reset();$("approval-check-center").hidden=true});

let auditItems=[];
function renderAudit(){const rows=$("audit-rows"),q=$("audit-filter").value.toLowerCase();rows.replaceChildren();for(const item of auditItems){const values=[item.created_at,item.display_name||item.user_id,item.action,item.resource,item.outcome];if(!values.join(" ").toLowerCase().includes(q))continue;const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");td.textContent=v??"";tr.append(td)}rows.append(tr)}}
$("audit-filter").addEventListener("input",renderAudit);
$("audit-refresh").addEventListener("click",async()=>{const current=session,btn=$("audit-refresh");btn.disabled=true;auditItems=[];renderAudit();$("audit-status").textContent="";try{const data=await api("GET",undefined,"audit");if(current!==session||!token)return;auditItems=data.items;renderAudit();$("audit-status").textContent="Latest "+data.limit+" access records; access permission does not establish successful completion."}catch(e){if(current===session&&token)$("audit-status").textContent=e.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{auditItems=[];$("audit-filter").value="";renderAudit();$("audit-status").textContent="";$("audit-center").hidden=true});

let reviewId=null;
function clearReviews(){reviewId=null;$("review-rows").replaceChildren();$("review-submit").hidden=true;$("review-status").textContent="";}
async function loadReviews(id,current){
 const data=await api("GET",undefined,"review_evidence?quotation_id="+encodeURIComponent(id));
 if(current!==session||!token||id!==new FormData($("review-query")).get("quotation_id"))return;
 reviewId=id;const rows=$("review-rows");rows.replaceChildren();
 for(const item of data.items){const tr=document.createElement("tr");for(const k of ["review_type","outcome","reviewer_id","evidence_reference","notes","created_at","quotation_snapshot_hash"]){const td=document.createElement("td");td.textContent=String(item[k]??"");tr.append(td)}rows.append(tr)}
 const select=$("review-submit").elements.namedItem("review_type");select.replaceChildren();
 for(const [role,type] of [["project_manager","technical"],["finance","financial"]])if(capabilities.roles.includes(role)){const opt=document.createElement("option");opt.value=type;opt.textContent=type;select.append(opt)}
 $("review-submit").hidden=!select.options.length;$("review-status").textContent=(data.readiness.currentReviewsPassed?"Current reviews passed.":data.readiness.issues.join(" · "))+" | Stale reviews: "+data.readiness.staleCount+" | Final approval disabled.";
}
$("review-query").addEventListener("change",clearReviews);
$("review-query").addEventListener("submit",async e=>{e.preventDefault();clearReviews();const current=session,id=new FormData(e.target).get("quotation_id");e.submitter.disabled=true;try{await loadReviews(id,current)}catch(err){if(current===session&&token)$("review-status").textContent=err.message}finally{e.submitter.disabled=false}});
$("review-submit").addEventListener("submit",async e=>{e.preventDefault();const current=session,id=reviewId;if(!id||!token)return;const body=Object.fromEntries(new FormData(e.target));e.submitter.disabled=true;try{await api("POST",{...body,quotation_id:id},"review_evidence");if(current===session&&token&&reviewId===id){e.target.reset();await loadReviews(id,current)}}catch(err){if(current===session&&token)$("review-status").textContent=err.message}finally{e.submitter.disabled=false}});
$("logout").addEventListener("click",()=>{clearReviews();$("review-query").reset();$("review-submit").reset();$("review-center").hidden=true});

function clearFinalApproval(){$("final-approval-status").textContent="";$("final-approval-issues").replaceChildren()}
$("final-approval-query").addEventListener("change",clearFinalApproval);
$("final-approval-query").addEventListener("submit",async e=>{e.preventDefault();clearFinalApproval();const current=session,id=new FormData(e.target).get("quotation_id"),btn=e.submitter;btn.disabled=true;try{const data=await api("GET",undefined,"final_approval?quotation_id="+encodeURIComponent(id));if(current!==session||!token||id!==new FormData(e.target).get("quotation_id"))return;for(const issue of data.issues){const li=document.createElement("li");li.textContent=issue;$("final-approval-issues").append(li)}$("final-approval-status").textContent=(data.eligible?"Eligibility checks passed.":"Eligibility checks failed.")+" Final approval unavailable."}catch(err){if(current===session&&token)$("final-approval-status").textContent=err.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{clearFinalApproval();$("final-approval-query").reset();$("final-approval-center").hidden=true});
})();
