/* Private supplier metadata, no URL fetch/open except explicit link action. */
(()=>{
'use strict';
const lang=window.werkarRequestedLanguage||'en',t=(en,tr,de,fr)=>({en,tr,de,fr}[lang]||en);
const L={
 qrTitle:t('Review QR resource','QR kaynağını incele','QR-Ressource prüfen','Vérifier la ressource QR'),
 qrChoose:t('Choose the company explicitly','Firmayı açıkça seçin','Firma ausdrücklich auswählen','Choisir explicitement l’entreprise'),
 qrNone:t('Choose a company','Firma seçin','Firma auswählen','Choisir une entreprise'),
 qrTypeNone:t('Choose resource type','Kaynak türünü seçin','Ressourcentyp wählen','Choisir le type de ressource'),
 qrFirmStatuses:{prospect:t('Prospective','Potansiyel','Interessent','Prospect'),active:t('Active','Aktif','Aktiv','Active'),passive:t('Passive','Pasif','Passiv','Inactive')},
 qrPrepare:t('Prepare resource for this company','Bu firma için kaynağı hazırla','Ressource für diese Firma vorbereiten','Préparer la ressource pour cette entreprise'),
 qrCompany:t('Selected company','Seçilen firma','Ausgewählte Firma','Entreprise sélectionnée'),
 qrChanged:t('Company list changed or is unavailable. Close and select again.','Firma listesi değişti veya erişilemiyor. Kapatıp yeniden seçin.','Firmenliste geändert oder nicht verfügbar. Schließen und erneut auswählen.','Liste modifiée ou indisponible. Fermer et sélectionner à nouveau.'),
 qrNoCompanies:t('No company exists yet. Save a company separately, then choose it here.','Henüz firma yok. Firmayı ayrı kaydedip buradan seçin.','Noch keine Firma vorhanden. Firma separat speichern und hier auswählen.','Aucune entreprise. Enregistrer l’entreprise séparément, puis la choisir ici.'),
 qrHint:t('QR does not identify a company or approve a document. Select the company and enter resource details; no link is opened.','QR firmayı tanımlamaz veya belgeyi onaylamaz. Firmayı seçip kaynak bilgilerini girin; bağlantı açılmaz.','QR identifiziert keine Firma und genehmigt kein Dokument. Firma wählen und Details eingeben; kein Link wird geöffnet.','Le QR n’identifie ni entreprise ni document approuvé. Choisir l’entreprise et saisir les détails ; aucun lien ouvert.'),
 resources:t('Resources','Kaynaklar','Ressourcen','Ressources'),
 info:t('Private links and references. Destinations are not verified. This does not approve products or certificates.','Özel bağlantı ve referanslar. Bağlantı hedefi doğrulanmaz. Ürün veya belge uygunluğu onayı değildir.','Private Links und Referenzen. Ziele sind nicht verifiziert. Keine Produkt- oder Zertifikatsfreigabe.','Liens et références privés. Destinations non vérifiées. Aucune approbation de produit ou certificat.'),
 add:t('Add resource','Kaynak ekle','Ressource hinzufügen','Ajouter une ressource'),edit:t('Edit','Düzenle','Bearbeiten','Modifier'),
 type:t('Type','Tür','Typ','Type'),title:t('Title','Başlık','Titel','Titre'),targetType:t('Reference format','Referans biçimi','Referenzformat','Format de référence'),target:t('HTTPS address / catalog reference','HTTPS adresi / katalog referansı','HTTPS-Adresse / Katalogreferenz','Adresse HTTPS / référence catalogue'),
 edition:t('Edition / reference','Baskı / referans','Ausgabe / Referenz','Édition / référence'),
 source:t('Declared source','Bildirilen kaynak','Angegebene Quelle','Source déclarée'),status:t('Status','Durum','Status','État'),
 open:t('Open link','Bağlantıyı aç','Link öffnen','Ouvrir le lien'),save:t('Save resource','Kaynağı kaydet','Ressource speichern','Enregistrer la ressource'),cancel:t('Cancel','İptal','Abbrechen','Annuler'),
 empty:t('No resources yet','Henüz kaynak yok','Noch keine Ressourcen','Aucune ressource'),
 waiting:t('Loading resources…','Kaynaklar yükleniyor…','Ressourcen werden geladen…','Chargement des ressources…'),
 invalid:t('Check the address or reference. Only HTTPS without credentials or an explicit catalog reference is accepted.','Adres veya referansı kontrol edin. Yalnız kimlik bilgisi içermeyen HTTPS ya da açık katalog referansı kabul edilir.','Adresse oder Referenz prüfen. Nur HTTPS ohne Zugangsdaten oder explizite Katalogreferenz.','Vérifier l’adresse ou la référence. Uniquement HTTPS sans identifiants ou référence catalogue explicite.'),
 failed:t('Request not confirmed. Refresh before trying again.','İstek doğrulanamadı. Yeniden denemeden önce yenileyin.','Anfrage nicht bestätigt. Vor erneutem Versuch aktualisieren.','Demande non confirmée. Actualiser avant de réessayer.'),
 duplicate:t('Resource already exists. Nothing overwritten. Refresh to review the stored entry.','Kaynak zaten var. Üzerine yazılmadı. Mevcut kaydı incelemek için yenileyin.','Ressource existiert bereits. Nichts überschrieben. Zum Prüfen aktualisieren.','Ressource existante. Rien écrasé. Actualiser pour vérifier la fiche.'),
 stale:t('Resource changed. Nothing overwritten. Refresh and review again.','Kaynak değişmiş. Üzerine yazılmadı. Yenileyip inceleyin.','Ressource geändert. Nichts überschrieben. Aktualisieren und prüfen.','Ressource modifiée. Rien écrasé. Actualiser et vérifier.'),
 refresh:t('Refresh','Yenile','Aktualisieren','Actualiser'),
 saved:t('Resource saved','Kaynak kaydedildi','Ressource gespeichert','Ressource enregistrée'),
 activeCount:t('Active','Aktif','Aktiv','Actives'),
 allCount:t('All','Tümü','Alle','Toutes'),
 types:{catalog:t('Catalog','Katalog','Katalog','Catalogue'),technical:t('Technical document','Teknik belge','Technisches Dokument','Document technique'),certificate:t('Certificate reference','Sertifika referansı','Zertifikatsreferenz','Référence de certificat'),website:t('Website','Web sitesi','Website','Site web'),other:t('Other','Diğer','Sonstiges','Autre')},
 targets:{https:'HTTPS',catalog_ref:t('Catalog reference','Katalog referansı','Katalogreferenz','Référence catalogue')},
 sources:{manual:t('Manual','Elle','Manuell','Manuelle'),qr:t('QR card','QR kart','QR-Karte','Carte QR'),existing:t('Existing reference','Mevcut referans','Vorhandene Referenz','Référence existante')},
 statuses:{active:t('Active','Aktif','Aktiv','Active'),archived:t('Archived','Arşiv','Archiviert','Archivée')}
};
const n=(tag,value,parent)=>{const el=document.createElement(tag);if(value!==null)el.textContent=value;parent?.append(el);return el};
const button=(host,label,fn)=>{const b=n('button',label,host);b.type='button';b.onclick=fn;return b};
const access=()=>window.werkarSupplierResourceAccess?.()||{};
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=80;
function targetValid(kind,value){if(kind==='https')return window.werkarCardQr?.safeUrl(value)||'';if(kind==='catalog_ref'&&/^[a-z0-9][a-z0-9._/-]{0,119}$/i.test(value)&&!value.split('/').some(x=>!x||x==='..'||x==='.' ))return value;return ''}
window.werkarSupplierResources={
 chooseQrCompany(parent,companies,reference,verifyCompany,onBusy){
  if(!parent?.isConnected||!access().read||!access().write)return;
  const kind=reference.type==='https'?'https':reference.type==='catalog'?'catalog_ref':'',target=targetValid(kind,reference.reference);
  if(!target)return;
  parent.replaceChildren();const box=n('section',null,parent);box.className='supplier-qr-handoff';n('h5',L.qrTitle,box);n('p',L.qrHint,box);n('p',target,box).className='supplier-resource-target';
  const status=n('p','',box);status.setAttribute('role','status');
  const valid=(Array.isArray(companies)?companies:[]).filter(c=>validId(c.id)&&typeof c.name==='string'&&c.name.trim());
  if(!valid.length){status.textContent=L.qrNoCompanies;return}
  const label=n('label',L.qrChoose,box),select=n('select',null,label);select.name='qr_company_id';select.add(new Option(L.qrNone,''));
  for(const c of valid.sort((a,b)=>a.name.localeCompare(b.name,lang)))select.add(new Option(c.name+' · '+(L.qrFirmStatuses[c.status]||''),c.id));
  select.value='';const prepare=button(box,L.qrPrepare,async()=>{
   const chosen=valid.find(c=>c.id===select.value);if(!chosen||!access().write||!box.isConnected)return;
   select.disabled=prepare.disabled=true;status.textContent=L.waiting;
   let current;try{current=await verifyCompany(chosen.id)}catch{}
   if(!box.isConnected||!access().read||!access().write)return;
   if(!current||current.id!==chosen.id||current.name!==chosen.name||current.status!==chosen.status||current.version!==chosen.version){status.textContent=L.qrChanged;return}
   box.replaceChildren();n('h5',L.qrCompany+': '+current.name,box);n('p',L.qrHint,box);
   window.werkarSupplierResources.mount(box,current,{qrDraft:{target_kind:kind,target,source:'qr',status:'active'},onBusy,verifyCompany});
  });prepare.disabled=true;select.onchange=()=>{prepare.disabled=!select.value};
 },
 mount(parent,company,options={}){

 if(!access().read||!validId(company?.id))return;
 const detail=n('details',null,parent);detail.className='supplier-resource-details';
 const summary=n('summary',L.resources,detail),content=n('div',null,detail);content.className='supplier-resource-content';
 let epoch=0,controller=null,items=[],writing=false,loaded=false;
 const qrMode=Boolean(options.qrDraft);let draftPending=qrMode?{...options.qrDraft}:null;
 const current=id=>id===epoch&&detail.isConnected&&detail.open&&access().read;
 const endpoint='/api/admin/supplier_resources?company_id='+encodeURIComponent(company.id);
 async function request(method='GET',data,signal){
  const r=await fetch(endpoint,{method,signal,cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
  let body={};try{body=await r.json()}catch{}
  if(!r.ok){const error=Error('request');error.code=body.code;error.status=r.status;throw error}return body;
 }
 const status=n('p','',content);status.setAttribute('role','status');
 const controls=n('div',null,content),formHost=n('div',null,content),list=n('div',null,content);
 controls.className='supplier-resource-controls';list.className='supplier-resource-list';
 const refresh=button(controls,L.refresh,()=>load());
 const add=access().write?button(controls,L.add,()=>edit({kind:'catalog',target_kind:'https',status:'active',source:'manual'})):null;
 if(add){add.disabled=true;if(qrMode)add.hidden=true;}
 n('p',L.info,content).className='supplier-resource-note';
 function lock(value){refresh.disabled=value;if(add)add.disabled=value||!loaded;for(const b of list.querySelectorAll('button'))b.disabled=value||!loaded}
 async function load(message=''){
  if(!detail.open||!access().read||writing)return;
  controller?.abort();controller=new AbortController();const id=++epoch;loaded=false;items=[];formHost.replaceChildren();list.replaceChildren();summary.textContent=L.resources;status.textContent=L.waiting;lock(true);
  try{
   const result=await request('GET',null,controller.signal);if(!current(id))return;
   items=(Array.isArray(result.items)?result.items:[]).filter(x=>x.company_id===company.id&&validId(x.id));loaded=true;render();status.textContent=message;
   if(draftPending&&access().write){const draft=draftPending;draftPending=null;edit(draft,true)}
  }catch{if(current(id))status.textContent=L.failed}finally{if(current(id))lock(false)}
 }
 function render(){
  list.replaceChildren();summary.textContent=L.resources+' ('+items.filter(x=>x.status==='active').length+')';
  const counts=n('p',L.activeCount+': '+items.filter(x=>x.status==='active').length+' · '+L.allCount+': '+items.length,list);counts.className='supplier-resource-note';
  if(!items.length)n('p',L.empty,list);
  for(const row of items){
   const card=n('article',null,list);card.className='supplier-resource-row';n('strong',row.title||'',card);
   n('p',[L.types[row.kind],row.edition,L.sources[row.source],L.statuses[row.status]].filter(Boolean).join(' · '),card).className='supplier-resource-note';
   const value=n('p',row.target||'',card);value.className='supplier-resource-target';
   const actions=n('div',null,card);actions.className='supplier-resource-controls';
   const link=row.target_kind==='https'?targetValid(row.target_kind,row.target):'';
   if(!qrMode&&link&&row.status==='active'){const a=n('a',L.open,actions);a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer'}
   if(access().write&&!qrMode)button(actions,L.edit,()=>edit(row));
  }
 }
 function edit(row,qrLocked=false){
  if(!loaded||writing||!access().write||!detail.isConnected)return;
  formHost.replaceChildren();const form=n('form',null,formHost);form.className='supplier-resource-form';
  const field=(key,label,max,options)=>{const wrap=n('label',label,form);let el;if(options){el=n('select',null,wrap);for(const [v,text] of Object.entries(options))el.add(new Option(text,v))}else{el=n('input',null,wrap);el.maxLength=max}el.name=key;el.value=row[key]||'';if(key!=='edition')el.required=true;return el};
  const type=field('kind',L.type,20,L.types);if(qrLocked){type.add(new Option(L.qrTypeNone,''),0);type.value=''}
  field('title',L.title,200);const targetKind=field('target_kind',L.targetType,20,L.targets);const target=field('target',L.target,400);field('edition',L.edition,120);const source=field('source',L.source,20,L.sources);field('status',L.status,20,L.statuses);
  if(qrLocked){targetKind.disabled=true;source.disabled=true;target.readOnly=true}

  const actions=n('div',null,form);actions.className='supplier-resource-controls';const save=n('button',L.save,actions);save.type='submit';button(actions,L.cancel,()=>formHost.replaceChildren());
  form.onsubmit=async e=>{
   e.preventDefault();if(writing||!loaded||!access().write||!detail.isConnected)return;
   const values=Object.fromEntries(new FormData(form));if(qrLocked){values.target_kind=row.target_kind;values.target=row.target;values.source='qr'}const safe=targetValid(values.target_kind,values.target.trim());if(!safe){status.textContent=L.invalid;target.focus();return}
   const data={...values,target:safe,company_id:company.id,...(row.id?{id:row.id,version:row.version}:{})};
   controller?.abort();controller=new AbortController();const id=++epoch;writing=true;options.onBusy?.(true);lock(true);for(const el of form.elements)el.disabled=true;status.textContent=L.waiting;
   try{
    if(qrLocked&&options.verifyCompany){
     const latest=await options.verifyCompany(company.id);
     if(!current(id)||!access().write)return;
     if(!latest||latest.id!==company.id||latest.name!==company.name||latest.status!==company.status||latest.version!==company.version){status.textContent=L.qrChanged;loaded=false;formHost.replaceChildren();lock(false);return}
    }
    if(!current(id)||!access().write)return;
    await request('POST',data,controller.signal);if(current(id)){writing=false;await load(L.saved)}
   }catch(error){
    if(current(id)){status.textContent=error.code==='resource-duplicate'?L.duplicate:error.code==='resource-revision-conflict'?L.stale:L.failed;loaded=false;formHost.replaceChildren();lock(false)}
   }finally{if(id===epoch)writing=false;options.onBusy?.(false)}
  };
 }
 summary.addEventListener('click',e=>{if(qrMode&&writing)e.preventDefault()});
 detail.addEventListener('toggle',()=>{
  if(!detail.isConnected)return;
  if(detail.open){writing=false;load()}else{epoch++;controller?.abort();controller=null;writing=false;loaded=false;items=[];formHost.replaceChildren();list.replaceChildren();status.textContent='';summary.textContent=L.resources}
 });
 if(qrMode)detail.open=true;
}};
})();
