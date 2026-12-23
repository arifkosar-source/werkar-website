(()=>{
const host=document.getElementById('supplier-directory-center');if(!host)return;
const tr=(en,tr,de,fr)=>({en,tr,de,fr}[window.werkarRequestedLanguage||'en']||en);
const L={
 title:tr('Supplier contact directory','Tedarikçi iletişim rehberi','Lieferantenkontakte','Annuaire fournisseurs'),
 hint:tr('Private company contacts. Directory status does not approve purchasing.','Özel firma rehberi. Rehber durumu satın alma onayı değildir.','Private Kontakte. Status ist keine Einkaufsfreigabe.','Contacts privés. Le statut ne valide pas les achats.'),
 search:tr('Search company, person, sector, title, phone or email','Firma, kişi, sektör, unvan, telefon veya e-posta ara','Firma, Person, Branche, Funktion, Telefon oder E-Mail suchen','Rechercher entreprise, personne, secteur, fonction, téléphone ou e-mail'),
 company:tr('Company','Firma','Firma','Entreprise'), contact:tr('Contact','Yetkili kişi','Kontakt','Contact'),
 newCompany:tr('Add company','Firma ekle','Firma hinzufügen','Ajouter une entreprise'), newContact:tr('Add contact','Kişi ekle','Kontakt hinzufügen','Ajouter un contact'),
 name:tr('Company name','Firma adı','Firmenname','Nom entreprise'), first_name:tr('First name','Adı','Vorname','Prénom'), last_name:tr('Last name','Soyadı','Nachname','Nom'),
 titleField:tr('Original job title','Kartvizitteki unvan','Originaltitel','Fonction originale'),standard_title:tr('Standard title (review)','Standart unvan (kontrol edin)','Standardfunktion (prüfen)','Fonction standard (vérifier)'),standardUnknown:tr('Unspecified','Belirtilmemiş','Nicht angegeben','Non précisée'), email:tr('Email','E-posta','E-Mail','E-mail'), phone:tr('Office phone','Şirket telefonu','Bürotelefon','Téléphone bureau'),
 personDetails:tr('Personal contact details','Yetkili kişi bilgileri','Persönliche Kontaktdaten','Coordonnées du contact'),linkedFirm:tr('Linked company details','Bağlı firma bilgileri','Daten des verknüpften Unternehmens','Informations de l’entreprise liée'),personPhone:tr('Direct work phone','Yetkilinin iş telefonu','Direkte Geschäftsnummer','Téléphone professionnel direct'),companySector:tr('Company sector (inherited)','Firma sektörü (bağlı firmadan)','Branche des Unternehmens (übernommen)','Secteur de l’entreprise (hérité)'),companyStatus:tr('Company directory status','Firma rehber durumu','Firmenstatus im Verzeichnis','Statut de l’entreprise dans l’annuaire'),firmReadOnly:tr('Read-only information from the linked company; edit it on the company card.','Bağlı firmadan gelen salt okunur bilgiler; değişiklik firma kartından yapılır.','Schreibgeschützte Daten des verknüpften Unternehmens; auf der Firmenkarte bearbeiten.','Données en lecture seule de l’entreprise liée ; modifier sur sa fiche.'),firmUnavailable:tr('Linked company information could not be refreshed. Showing the last loaded values.','Bağlı firma bilgileri yenilenemedi. Son yüklenen bilgiler gösteriliyor.','Verknüpfte Firmendaten konnten nicht aktualisiert werden. Zuletzt geladene Werte werden angezeigt.','Les données de l’entreprise liée n’ont pas pu être actualisées. Dernières valeurs chargées affichées.'),
 companyEmail:tr('Company email','Kurumsal e-posta','Firmen-E-Mail','E-mail entreprise'),personEmail:tr('Contact email','Yetkili e-postası','Kontakt-E-Mail','E-mail du contact'),fax:tr('Fax','Faks','Fax','Fax'),website:tr('Website','İnternet sitesi','Website','Site web'),
 mobile:tr('Mobile','Cep telefonu','Mobiltelefon','Mobile'), notes:tr('Notes','Notlar','Notizen','Notes'),status:tr('Directory status','Rehber durumu','Kontaktstatus','Statut annuaire'),
 prospect:tr('Prospect','Potansiyel firma','Interessent','Prospect'),active:tr('Active','Aktif','Aktiv','Actif'),passive:tr('Passive','Pasif','Passiv','Passif'),
 save:tr('Save','Kaydet','Speichern','Enregistrer'),cancel:tr('Cancel','İptal','Abbrechen','Annuler'),edit:tr('Edit','Düzenle','Bearbeiten','Modifier'),
 loading:tr('Loading…','Yükleniyor…','Laden…','Chargement…'),empty:tr('No matching contacts','Eşleşen kayıt yok','Keine Kontakte','Aucun contact'),
 fail:tr('Request failed; reload and check permission.','İşlem başarısız; yenileyip yetkinizi kontrol edin.','Fehler; laden und Rechte prüfen.','Échec ; recharger et vérifier les droits.'),
 compose:tr('Compose email in your mail app','E-posta uygulamasında taslak aç','E-Mail im Mailprogramm verfassen','Rédiger dans votre messagerie'),
 sender:tr('Choose the company or personal account in your mail app. Nothing is sent automatically; Outlook/M365 integration is not connected.','Şirket veya kişisel hesabı e-posta uygulamanızda seçin. Otomatik gönderim yok; Outlook/M365 bağlı değil.','Konto im Mailprogramm wählen. Kein automatischer Versand; Outlook/M365 nicht verbunden.','Choisir le compte dans la messagerie. Aucun envoi automatique ; Outlook/M365 non connecté.'),
 scanCard:tr('Scan / import business cards','Kartvizit tara / aktar','Visitenkarten scannen','Scanner les cartes'),
 sector:tr('Sector','Sektör','Branche','Secteur'),allSectors:tr('All sectors','Tüm sektörler','Alle Branchen','Tous les secteurs'),
 link:tr('Optional existing supplier','Mevcut tedarikçi (isteğe bağlı)','Vorhandener Lieferant (optional)','Fournisseur existant (facultatif)')
};
const nav=document.querySelector('[data-panel-page="supplier-directory-center"]');nav.textContent=L.title;
const n=(tag,value,parent)=>{const el=document.createElement(tag);if(value!==null)el.textContent=value;parent?.append(el);return el};
const icon=(el,name)=>window.werkarIcon?.(el,name)||el;
const btn=(parent,label,fn,kind)=>{const b=n('button',label,parent);b.type='button';b.onclick=fn;return icon(b,kind||([L.newCompany,L.newContact].includes(label)?'plus':label===L.scanCard?'camera':(label===L.edit||label.startsWith(L.edit+' · '))?'edit':null))};
const access=()=>window.werkarSupplierDirectoryAccess?.()||{};
let state={companies:[],contacts:[]},selected=null,epoch=0;
// Page-memory only: never retain a photo, extracted text, contact values or digest in storage.
const reviewedPhotoIds=new Map(),verifiedScanIds=new Set();let photoContext=0;
const verifiedScanCount=()=>verifiedScanIds.size;
const validPhotoKey=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function photoMatch(key,fresh){if(!validPhotoKey(key))return null;const id=reviewedPhotoIds.get(key);if(!id)return null;const person=(fresh.contacts||[]).find(x=>x.id===id),company=person&&(fresh.companies||[]).find(c=>c.id===person.company_id);if(!person||!company){reviewedPhotoIds.delete(key);return null}return {status:'confirmed',exactPhoto:true,matches:[{id:person.id,company_id:company.id,first_name:person.first_name,last_name:person.last_name,company:company.name,confirmed:true}]}}
const api=async(method='GET',data,resource='supplier_directory')=>{
 const r=await fetch('/api/admin/'+resource,{method,cache:'no-store',headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
 if(!r.ok){
  let body={};try{body=await r.json()}catch{}
  const error=Error('request');error.status=r.status;
  if(r.status===409&&['directory-person-duplicate','directory-company-duplicate'].includes(body?.code)){error.code=body.code;error.existingId=typeof body.existingId==='string'&&body.existingId.length<=80?body.existingId:null}
  else if(r.status===409&&body?.error==='Record changed; reload before editing')error.code='revision-conflict';
  throw error;
 }return r.json();
};
let search,results,detail,feedback,editor,sectorFilter,scanHost,scanner;
const sectorLabels=window.werkarCardScan?.sectors||{};
const titles=window.werkarCardParser?.titleLabels(window.werkarRequestedLanguage||'en')||{};
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ı/g,'i').trim();
const phoneDigits=s=>String(s??'').replace(/\D/g,'');
const label=k=>L[k==='title'?'titleField':k]||k;
function safeWebsite(raw){try{const s=String(raw||'').trim();if(!s)return null;const v=/^https?:\/\//i.test(s)?s:(!/^[a-z][a-z0-9+.-]*:/i.test(s)&&!s.startsWith('//')?'https://'+s:'');const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.')&&!/\s/.test(v)?u.href:null}catch{return null}}
function contactLinks(parent,row){
 const actions=n('div',null,parent);actions.className='directory-actions';
 if(row.email&&/^[^\s@?&#]+@[^\s@?&#]+$/.test(row.email)){const a=n('a',row.email,actions);icon(a,'mail');a.href='mailto:'+encodeURIComponent(row.email).replace('%40','@');a.setAttribute('aria-label',(row.company_id?L.personEmail:L.companyEmail)+': '+row.email);}
 for(const key of ['phone','mobile'])if(row[key]&&/^\+?[0-9 ().-]{3,60}$/.test(row[key])){
  const a=n('a',(key==='phone'&&row.company_id?L.personPhone:label(key))+': '+row[key],actions);icon(a,'phone');a.href='tel:'+row[key].replace(/[^+0-9]/g,'');
 }
 const mobile=String(row.mobile||'').trim().replace(/[ ().-]/g,'');
 if(/^\+[1-9]\d{7,14}$/.test(mobile)){const a=n('a','WhatsApp',actions);icon(a,'chat');a.href='https://wa.me/'+mobile.slice(1);a.target='_blank';a.rel='noopener noreferrer';}
 if(row.fax){const text=n('span',L.fax+': '+row.fax,actions);text.className='directory-fax'}
 const website=safeWebsite(row.website);if(website){const a=n('a',row.website,actions);a.href=website;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',L.website+': '+row.website)}
 if(!actions.children.length)actions.remove();
}
function renderLinkedFirm(block,company){
 block.replaceChildren();n('h4',L.linkedFirm,block);n('strong',company?.name||L.standardUnknown,block).className='directory-linked-name';
 const list=n('dl',null,block),field=(key,value,code)=>{n('dt',key,list);const node=n('dd',value,list);node.dataset.linkedField=code};
 field(L.companySector,sectorLabels[company?.sector]||L.standardUnknown,'sector');field(L.companyStatus,L[company?.status]||L.standardUnknown,'status');
 if(company)contactLinks(block,company);n('small',L.firmReadOnly,block).className='directory-linked-note';
}
function linkedFirmBlock(parent,company){const block=n('section',null,parent);block.className='directory-linked-firm';block.setAttribute('aria-label',L.linkedFirm);renderLinkedFirm(block,company);return block}
async function refreshLinkedFirm(block,id,valid,onRefresh){
 if(!id||!access().read)return;const current=epoch;
 try{const fresh=await api();if(current!==epoch||!access().read||!block.isConnected||!valid())return;const company=(fresh.companies||[]).find(c=>c.id===id);if(!company){renderLinkedFirm(block,null);return}
  const index=state.companies.findIndex(c=>c.id===id);if(index>=0)state.companies[index]=company;
  // Keep the already-mounted list/group captions in sync without rebuilding or losing scroll/back state.
  for(const row of results.querySelectorAll('[data-linked-company-id]'))if(row.dataset.linkedCompanyId===id){const name=row.querySelector('.directory-row-company');if(name)name.textContent=company.name}
  for(const group of results.querySelectorAll('[data-company-group-id]'))if(group.dataset.companyGroupId===id){const name=group.querySelector(':scope > .directory-list-row .directory-row-name'),meta=group.querySelector(':scope > .directory-list-row .directory-row-company');if(name)name.textContent=company.name;if(meta)meta.textContent=[L[company.status],sectorLabels[company.sector]||L.standardUnknown].filter(Boolean).join(' · ')}
  renderLinkedFirm(block,company);onRefresh?.(company);
 }catch{if(current===epoch&&access().read&&block.isConnected&&valid())n('p',L.firmUnavailable,block).setAttribute('role','status')}
}
function itemDetail(parent,row,keys){const dl=n('dl',null,parent);for(const key of keys)if(row[key]){n('dt',label(key),dl);n('dd',key==='status'?L[row[key]]:key==='sector'?(sectorLabels[row[key]]||row[key]):row[key],dl);}if(!dl.children.length)dl.remove()}
function matches(row,q,fields){
 if(!q)return true;
 const hay=norm(fields.map(k=>k==='sector'?[row[k],sectorLabels[row[k]]].join(' '):k==='standard_title'?[row[k],titles[row[k]]].join(' '):row[k]).join(' '));
 const numbers=phoneDigits(q);const phoneSearch=/^[+0-9 ().-]+$/.test(q)&&numbers.length>=3;
 return q.split(/\s+/).every(word=>hay.includes(word))||(phoneSearch&&['phone','mobile','fax'].some(k=>phoneDigits(row[k]).includes(numbers)));
}
const listLang=window.werkarRequestedLanguage||'en';
const collator=new Intl.Collator(listLang,{sensitivity:'base',numeric:true});
const peopleLabel=tr('By person','Kişiye göre','Nach Person','Par personne');
const firmsLabel=tr('By company','Firmaya göre','Nach Firma','Par entreprise');
const orderLabel=tr('Order the same directory','Aynı rehberin sıralaması','Sortierung desselben Verzeichnisses','Ordre du même annuaire');
const groupEmpty=tr('No contacts recorded for this company','Bu firmaya henüz kişi kaydedilmemiş','Keine Kontakte für dieses Unternehmen erfasst','Aucun contact enregistré pour cette entreprise');
const displayPerson=c=>[c.first_name,c.last_name].filter(Boolean).join(' ');
// Imported labels explicitly confirmed by the user; presentation only, no nationality inference or identity changes.
const visiblePerson=c=>[String(c.first_name||'').replace(/^(?:🇹🇷|🇨🇳)\uFE0F?\s*|^(?:TR|CN)\s+(?=\S)/u,''),c.last_name].filter(Boolean).join(' ');
// Group by the same locale used for sort; keep Turkish letters distinct.
const headingFor=name=>{const first=Array.from(String(name||'').trim().normalize('NFC'))[0];if(!first||!/^\p{L}$/u.test(first))return '#';const upper=first.toLocaleUpperCase(listLang);if(listLang==='tr'&&/^[ÇĞİÖŞÜ]$/.test(upper))return upper;return Array.from(upper.normalize('NFD').replace(/\p{M}/gu,''))[0]||'#'};
const nameOrder=(a,b)=>{const x=headingFor(a),y=headingFor(b);return collator.compare(x,y)||(x===y?0:x.localeCompare(y,listLang,{sensitivity:'variant'}))||collator.compare(a,b)};
const originalNameLabel=tr('Original imported name','Orijinal aktarım adı','Ursprünglicher Importname','Nom importé original');
let mode='people',viewButtons={},presentation='cards',layoutButtons={},columnControls=null,swipeHint=null,expanded=new Set(),exportIds=new Set(),transferHost=null,transferOpen=false,importBusy=false,transferVersion=0;
const formats=window.werkarContactFormats;
const presentationPreference='werkar.directoryPresentation.v1';
try{if(localStorage.getItem(presentationPreference)==='columns')presentation='columns'}catch{}
function selectPresentation(next){if(importBusy||!['cards','columns'].includes(next))return;presentation=next;try{localStorage.setItem(presentationPreference,next)}catch{}render()}

// Only anonymous layout dimensions are saved; contact data and search remain untouched.
const columnKeys=['name','company','title','phone'],columnMin=[140,170,150,132],columnMax=[600,700,650,360],columnWeight=[.26,.32,.25,.17],columnPreference='werkar.directoryColumnWidths.v1';
const desktopColumns=window.matchMedia('(min-width:761px)');
const resizeLabel=tr('Resize column','Sütunu genişlet/daralt','Spaltenbreite ändern','Redimensionner la colonne');
const resetColumnsLabel=tr('Reset column widths','Sütunları sıfırla','Spalten zurücksetzen','Réinitialiser les colonnes');
const columnHelp=tr('Drag a header divider, or focus it and use arrow keys.','Başlık ayırıcısını sürükleyin veya odaklayıp yön tuşlarını kullanın.','Kopftrenner ziehen oder fokussieren und Pfeiltasten nutzen.','Glisser le séparateur ou utiliser les flèches après mise au point.');
const clampColumn=(i,value)=>Math.max(columnMin[i],Math.min(columnMax[i],Math.round(value)));
let customColumns=null,effectiveColumns=columnMin.slice(),columnObserver=null,columnReset=null,columnInputs=[];
try{const saved=JSON.parse(localStorage.getItem(columnPreference)||'null');if(Array.isArray(saved)&&saved.length===4&&saved.every((v,i)=>Number.isInteger(v)&&v>=columnMin[i]&&v<=columnMax[i]))customColumns=saved}catch{}
function saveColumnWidths(){try{if(customColumns)localStorage.setItem(columnPreference,JSON.stringify(customColumns));else localStorage.removeItem(columnPreference)}catch{/* Layout works without saved preferences. */}}
function defaultColumnWidths(available){const minTotal=columnMin.reduce((a,b)=>a+b,0),extra=Math.max(0,Math.floor(available)-minTotal);return columnMin.map((v,i)=>clampColumn(i,v+extra*columnWeight[i]));}
function applyColumnWidths(){
 if(!results||!results.isConnected||results.hidden||presentation!=='columns')return;
 effectiveColumns=customColumns?customColumns.slice():desktopColumns.matches?defaultColumnWidths(results.clientWidth):columnMin.slice();
 for(const [i,input] of columnInputs.entries())if(document.activeElement!==input)input.value=String(effectiveColumns[i]);
 columnKeys.forEach((key,i)=>host.style.setProperty('--directory-col-'+key,effectiveColumns[i]+'px'));
 for(const handle of results.querySelectorAll('[data-column-resize]'))handle.setAttribute('aria-valuenow',String(effectiveColumns[Number(handle.dataset.columnResize)]));
 if(columnReset)columnReset.disabled=!customColumns;
}
function resizeColumn(index,value,persist=false){if(!Number.isFinite(value))return;if(!customColumns)customColumns=effectiveColumns.slice();customColumns[index]=clampColumn(index,value);applyColumnWidths();if(persist)saveColumnWidths()}
function renderColumnHead(container){
 const headings=n('div',null,container);headings.className='directory-column-head';
 for(const [index,column] of [tr('Name','Ad Soyad','Name','Nom'),L.company,L.titleField,tr('Phone','Telefon','Telefon','Téléphone')].entries()){
  const cell=n('div',null,headings);cell.className='directory-column-heading';n('span',column,cell);
  const handle=n('span',null,cell);handle.className='directory-column-resize';handle.dataset.columnResize=String(index);handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-controls','directory-results');handle.setAttribute('aria-label',resizeLabel+': '+column);handle.title=resizeLabel+': '+column;handle.setAttribute('aria-valuemin',String(columnMin[index]));handle.setAttribute('aria-valuemax',String(columnMax[index]));handle.setAttribute('aria-valuenow',String(effectiveColumns[index]));
  let drag=null;
  handle.addEventListener('pointerdown',event=>{if(!desktopColumns.matches||event.pointerType==='touch'||event.button!==0||drag)return;event.preventDefault();event.stopPropagation();handle.focus({preventScroll:true});const before=customColumns?.slice()||null,base=effectiveColumns[index];if(!customColumns)customColumns=effectiveColumns.slice();drag={id:event.pointerId,start:event.clientX,base,before,moved:false};try{handle.setPointerCapture(event.pointerId)}catch{drag=null;customColumns=before;applyColumnWidths()}});
  handle.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const delta=event.clientX-drag.start;if(Math.abs(delta)>1)drag.moved=true;if(drag.moved)resizeColumn(index,drag.base+delta)});
  const finish=(event,cancel)=>{if(!drag||drag.id!==event.pointerId)return;const current=drag;drag=null;if(cancel||!current.moved){customColumns=current.before;applyColumnWidths()}else saveColumnWidths();try{if(handle.hasPointerCapture(event.pointerId))handle.releasePointerCapture(event.pointerId)}catch{}};
  handle.addEventListener('pointerup',event=>finish(event,false));handle.addEventListener('pointercancel',event=>finish(event,true));handle.addEventListener('lostpointercapture',event=>finish(event,true));
  handle.addEventListener('keydown',event=>{if(!desktopColumns.matches)return;const step=event.shiftKey?40:16;let value=effectiveColumns[index];if(event.key==='ArrowLeft')value-=step;else if(event.key==='ArrowRight')value+=step;else if(event.key==='Home')value=columnMin[index];else if(event.key==='End')value=columnMax[index];else return;event.preventDefault();resizeColumn(index,value,true)});
 }
}
if(desktopColumns.addEventListener)desktopColumns.addEventListener('change',applyColumnWidths);else desktopColumns.addListener?.(applyColumnWidths);

function switchView(next){if(importBusy)return;mode=next;editor.replaceChildren();render()}
function rowSection(title,subtitle,job,key,container){
 const wrapper=n('div',null,container);wrapper.className='directory-list-row';const row=n('details',null,wrapper);row.className='directory-row';row.open=expanded.has(key);
 row.addEventListener('toggle',()=>{if(!row.isConnected)return;if(row.open)expanded.add(key);else expanded.delete(key)});
 const summary=n('summary',null,row),text=n('div',null,summary);text.className='directory-row-text';
 n('strong',title,text).className='directory-row-name';
 if(subtitle)n('span',subtitle,text).className='directory-row-company';
 if(job)n('span',job,text).className='directory-row-title';
 n('span','›',summary).className='directory-chevron';summary.lastElementChild.setAttribute('aria-hidden','true');
 const body=n('div',null,row);body.className='directory-row-detail';return body;
}
const backList=tr('Back to directory','Fihriste dön','Zurück zum Verzeichnis','Retour à l’annuaire');
function showPersonDetail(body,contact,c,summary){
 const row=body.parentElement,scrollX=results.scrollLeft,scrollY=window.scrollY;
 detail.replaceChildren();detail.hidden=false;results.hidden=true;
 const back=btn(detail,backList,()=>{body.querySelector('.directory-linked-firm')?.remove();row.append(body);detail.replaceChildren();detail.hidden=true;results.hidden=false;summary.setAttribute('aria-expanded','false');results.scrollLeft=scrollX;summary.focus({preventScroll:true});window.scrollTo(0,scrollY)});back.className='directory-back';icon(back,'back');
 n('h3',visiblePerson(contact),detail).className='directory-detail-name';if(visiblePerson(contact)!==displayPerson(contact))n('small',originalNameLabel+': '+displayPerson(contact),detail).className='directory-original-name';
 const subtitle=n('p',[c.name,contact.title||titles[contact.standard_title]].filter(Boolean).join(' · '),detail);subtitle.className='directory-detail-subtitle';
 detail.append(body);const linked=linkedFirmBlock(body,state.companies.find(x=>x.id===contact.company_id)||c);refreshLinkedFirm(linked,contact.company_id,()=>!detail.hidden&&detail.contains(linked),company=>{subtitle.textContent=[company.name,contact.title||titles[contact.standard_title]].filter(Boolean).join(' · ')});summary.setAttribute('aria-expanded','true');back.focus({preventScroll:true});detail.scrollIntoView({block:'nearest'});
}
function contactRow(contact,c,container){
 const body=rowSection(visiblePerson(contact),c.name,contact.title||titles[contact.standard_title]||'', 'person:'+contact.id,container);
 body.classList.add('directory-contact');body.parentElement.parentElement.classList.add('directory-person-line');body.parentElement.parentElement.dataset.linkedCompanyId=c.id;
 const row=body.parentElement,summary=row.querySelector('summary');row.open=false;summary.setAttribute('aria-expanded','false');summary.setAttribute('aria-controls','directory-person-detail');summary.addEventListener('click',e=>{e.preventDefault();showPersonDetail(body,contact,c,summary)});
 const primary=contact.mobile||contact.phone;if(primary&&/^\+?[0-9 ().-]{3,60}$/.test(primary)){const a=n('a',primary,body.parentElement.parentElement);a.className='directory-list-phone';icon(a,'phone');a.href='tel:'+primary.replace(/[^+0-9]/g,'');a.setAttribute('aria-label',(contact.mobile?L.mobile:L.personPhone)+': '+primary)}
 const personal=n('section',null,body);personal.className='directory-person-fields';personal.setAttribute('aria-label',L.personDetails);n('h4',L.personDetails,personal);if(contact.title)n('p',L.titleField+': '+contact.title,personal).className='directory-meta';
 const standard=titles[contact.standard_title];if(standard&&norm(standard)!==norm(contact.title))n('p',tr('Standard title','Standart unvan','Standardfunktion','Fonction standard')+': '+standard,personal).className='directory-meta';
 if(contact.status==='passive')n('p',L.passive,personal).className='directory-meta';
 contactLinks(personal,contact);if(contact.notes)itemDetail(personal,contact,['notes']);
 if(access().write)btn(personal,L.edit,()=>edit('contact',contact));
 if(formats&&transferOpen){const label=n('label',null,body.parentElement.parentElement);label.className='directory-export-check';const check=n('input',null,label);check.type='checkbox';check.checked=exportIds.has(contact.id);check.setAttribute('aria-label',tr('Select for export','Dışa aktarım için seç','Für Export auswählen','Sélectionner pour export')+' '+visiblePerson(contact));check.onchange=()=>check.checked?exportIds.add(contact.id):exportIds.delete(contact.id);n('span',tr('Select','Seç','Auswählen','Sélectionner'),label)}
}
function render(){
 if(!access().read)return;
 const q=norm(search.value);
 for(const [k,button] of Object.entries(viewButtons))button.setAttribute('aria-pressed',String(k===mode));
 for(const [k,button] of Object.entries(layoutButtons))button.setAttribute('aria-pressed',String(k===presentation));
 const cards=presentation==='cards';columnControls.hidden=cards;swipeHint.hidden=cards;
 results.classList.toggle('directory-card-list',cards);
 results.classList.toggle('directory-company-cards',cards&&mode==='companies');
 const matching=state.companies.filter(company=>!sectorFilter?.value||company.sector===sectorFilter.value).map(company=>{
  const contacts=state.contacts.filter(c=>c.company_id===company.id),hit=contacts.filter(c=>matches({...c,company:company.name,sector:company.sector},q,['company','sector','first_name','last_name','title','standard_title','email','mobile','phone']));
  const own=matches(company,q,['name','sector','phone','fax','website','email']);
  return {company,contacts:own?contacts:hit,own};
 }).filter(x=>x.own||x.contacts.length);
 results.hidden=false;detail.hidden=true;results.replaceChildren();detail.replaceChildren();results.classList.add('directory-people-list');
 const entries=mode==='people'?matching.flatMap(x=>x.contacts.map(contact=>({company:x.company,contact,name:visiblePerson(contact)}))):matching.map(x=>({...x,name:x.company.name}));
 entries.sort((a,b)=>nameOrder(a.name,b.name)||nameOrder(a.company.name,b.company.name));
 if(!entries.length){n('p',L.empty,results);applyColumnWidths();return}
 if(!cards)renderColumnHead(results);
 let letter='',container=results;
 for(const entry of entries){
  const head=headingFor(entry.name);
  if(head!==letter){letter=head;const h=n('h3',letter,results);h.className='directory-letter';if(cards){container=n('div',null,results);container.className='directory-letter-cards';container.setAttribute('aria-label',letter)}}
  if(mode==='people'){contactRow(entry.contact,entry.company,container);continue}
  const c=entry.company,group=n('div',null,container);group.className='directory-firm-group';group.dataset.companyGroupId=c.id;
  const body=rowSection(c.name,[L[c.status],sectorLabels[c.sector]||L.standardUnknown].filter(Boolean).join(' · '),'','company:'+c.id,group);
  body.classList.add('directory-company');
  window.werkarSupplierResources?.mount(body,c);
  contactLinks(body,c);if(c.notes)itemDetail(body,c,['notes']);
  if(access().write){btn(body,L.edit,()=>edit('company',c));btn(body,L.newContact,()=>edit('contact',{company_id:c.id,status:'active'}));}
  const people=n('div',null,group);people.className='directory-firm-people';
  for(const contact of entry.contacts.sort((a,b)=>nameOrder(visiblePerson(a),visiblePerson(b))))contactRow(contact,c,people);
  if(!entry.contacts.length)n('small',groupEmpty,people).className='directory-group-empty';
 }
 applyColumnWidths();
}
// Existing offline libphonenumber-js 1.13.18 (see management-form-data.LICENSE.txt).
const phoneLib=window.libphonenumber;
const phoneCountries=phoneLib?.getCountries()||[];
const prefix=country=>phoneLib.getCountryCallingCode(country);
const regionNames=new Intl.DisplayNames([window.werkarRequestedLanguage||'en'],{type:'region'});
const countryName=c=>regionNames.of(c)||c;
const preferred=['TR','CA','US'];
const phoneOrder=[...preferred.filter(c=>phoneCountries.includes(c)),...phoneCountries.filter(c=>!preferred.includes(c)).sort((a,b)=>countryName(a).localeCompare(countryName(b),window.werkarRequestedLanguage||'en'))];
const phoneUnknown=tr('Country not specified / shared code','Ülke belirtilmemiş / ortak kod','Land nicht angegeben / gemeinsame Vorwahl','Pays non précisé / indicatif partagé');
const phoneError=tr('Enter a complete number; check the country code.','Tam numarayı girin; ülke kodunu kontrol edin.','Vollständige Nummer eingeben; Vorwahl prüfen.','Saisir le numéro complet ; vérifier l’indicatif.');
const phoneCountryLabel=tr('Country calling code','Ülke telefon kodu','Ländervorwahl','Indicatif pays');
const international=v=>{const t=v.trim();return t.startsWith('00')?'+'+t.slice(2):t.startsWith('+')?t:null};
function countryForInternational(v){
 try{const parsed=phoneLib.parsePhoneNumberFromString(v,{extract:false});if(!parsed)return '';const candidates=phoneCountries.filter(c=>prefix(c)===parsed.countryCallingCode);return candidates.length===1?candidates[0]:''}catch{return ''}
}
function telephone(wrap,input,original){
 if(!phoneLib||!phoneCountries.length)return {value:()=>input.value};
 const group=n('div',null,wrap);group.className='directory-phone-control';
 const select=n('select',null,group);select.setAttribute('aria-label',phoneCountryLabel+' · '+wrap.firstChild.textContent);
 for(const [i,c] of phoneOrder.entries()){if(i===3)select.add(new Option(phoneUnknown,''));select.add(new Option(countryName(c)+' (+'+prefix(c)+')',c));}
 group.append(input);input.setAttribute('aria-label',wrap.firstChild.textContent);
 const old=String(original||'');let chosen=false;
 select.value=old?(international(old)?countryForInternational(international(old)):''):'TR';
 input.addEventListener('input',()=>{
  input.setCustomValidity('');
  const v=international(input.value);if(v&&!chosen)select.value=countryForInternational(v);
 });
 select.addEventListener('change',()=>{chosen=true;input.setCustomValidity('')});
 return {value:()=>{
  const raw=input.value.trim();
  if(input.value===old&&!chosen)return old; // Never rewrite an untouched existing number.
  if(!raw)return '';
  const intl=international(raw);
  const parsed=phoneLib.parsePhoneNumberFromString(intl||raw,{defaultCountry:select.value||undefined,extract:false});
  if(!parsed||parsed.ext||!parsed.isPossible()||(!intl&&!select.value)||(chosen&&select.value&&prefix(select.value)!==parsed.countryCallingCode)){
   input.setCustomValidity(phoneError);input.reportValidity();throw Error('phone');
  }
  return parsed.number;
 }};
}
const duplicateHint=tr('Matching directory entries','Rehberde eşleşen kayıtlar','Passende Kontakte im Verzeichnis','Contacts correspondants');
const duplicateExact=tr('Same person already exists; edit the existing record instead.','Aynı kişi zaten kayıtlı; mevcut kaydı düzenleyin.','Person bereits vorhanden; vorhandenen Eintrag bearbeiten.','Cette personne existe déjà ; modifier la fiche existante.');
const duplicateReview=tr('These details also occur on other records. Shared business contact details are possible. Continue with a separate person only after review?','Bu bilgiler başka kayıtlarda da var. Ortak kurumsal iletişim bilgileri olabilir. İnceleyip ayrı kişi olarak devam edilsin mi?','Kontaktdaten erscheinen in anderen Einträgen. Gemeinsame Firmendaten sind möglich. Nach Prüfung getrennt speichern?','Coordonnées présentes dans d’autres fiches. Elles peuvent être partagées par l’entreprise. Créer une personne distincte après vérification ?');
function contactMatches(data,existing,partial=false){
 const mobile=phoneDigits(data.mobile),office=phoneDigits(data.phone),email=norm(data.email),name=norm(displayPerson(data));
 const eq=(a,b)=>a.length>=7&&a===b;
 const hit=(a,b)=>partial?(a.length>=4&&b.includes(a))||(a.length>=7&&b.length>=7&&a.slice(-7)===b.slice(-7)):eq(a,b);
 return (existing||[]).filter(c=>c.id!==data.id).map(c=>{
  const cm=phoneDigits(c.mobile),cp=phoneDigits(c.phone),sameName=Boolean(name&&name===norm(displayPerson(c))),sameCompany=Boolean(data.company_id&&data.company_id===c.company_id);
  const sameEmail=Boolean(email&&email===norm(c.email));
  const matched=hit(mobile,cm)||hit(mobile,cp)||hit(office,cm)||hit(office,cp)||sameEmail;
  const exact=sameName&&(sameCompany||sameEmail||eq(mobile,cm));return {contact:c,matched,exact};
 }).filter(x=>x.matched||x.exact);
}
function candidateNames(matches,companies=state.companies){return matches.map(x=>displayPerson(x.contact)+' · '+(companies.find(c=>c.id===x.contact.company_id)?.name||'')).join('\n')}
const conflictText={
 person:tr('Another matching person already exists. This record was not saved. Review the existing record.','Eşleşen kişi zaten var. Bu kayıt kaydedilmedi. Mevcut kişiyi inceleyin.','Eine passende Person existiert bereits. Nicht gespeichert; bestehenden Eintrag prüfen.','Un contact correspondant existe. Fiche non enregistrée ; vérifier la fiche existante.'),
 company:tr('A company with this name already exists. This company was not created. Review the existing company before entering any contact.','Bu adlı firma zaten var. Yeni firma oluşturulmadı. Kişi eklemeden önce mevcut firmayı inceleyin.','Firma mit diesem Namen vorhanden. Keine neue Firma angelegt; vor Kontaktanlage prüfen.','Une entreprise de ce nom existe. Aucune nouvelle entreprise créée ; vérifier avant ajout du contact.'),
 revision:tr('The record has changed. Your edits were not saved. Review the latest record before editing again.','Kayıt değişmiş. Düzenlemeleriniz kaydedilmedi. Yeniden düzenlemeden önce güncel kaydı inceleyin.','Eintrag wurde geändert. Änderungen nicht gespeichert; aktuellen Eintrag prüfen.','Fiche modifiée. Vos modifications ne sont pas enregistrées ; vérifier la fiche actuelle.'),
 other:tr('Conflict; nothing overwritten. Reload and review.','Çakışma oluştu; mevcut kayıt değişmedi. Yenileyip inceleyin.','Konflikt; nichts überschrieben. Neu laden und prüfen.','Conflit ; rien écrasé. Recharger et vérifier.'),
 partial:tr('Company was created, but the person was not confirmed saved. Do not create the company again.','Firma oluşturuldu ancak kişi kaydı doğrulanamadı. Firmayı yeniden oluşturmayın.','Firma angelegt, Kontakt nicht bestätigt. Firma nicht erneut anlegen.','Entreprise créée, enregistrement du contact non confirmé. Ne pas recréer l’entreprise.'),
 unavailable:tr('Current record unavailable; refresh the directory.','Güncel kayıt alınamadı; rehberi yenileyin.','Aktueller Eintrag nicht verfügbar; Verzeichnis neu laden.','Fiche actuelle indisponible ; actualiser l’annuaire.'),
};
async function showConflict(error,target,context={}){
 const session=epoch;
 if(!target?.isConnected||!access().write)return false;
 const duplicate=error?.code==='directory-person-duplicate'||error?.code==='directory-company-duplicate';
 if(!duplicate&&error?.status!==409&&!error?.createdCompanyId)return false;
 const kind=error.code==='directory-person-duplicate'?'contact':error.code==='directory-company-duplicate'?'company':context.kind;
 const id=duplicate?error.existingId:error.code==='revision-conflict'?context.id:null;
 target.replaceChildren();target.classList.add('directory-conflict');
 n('p',duplicate?conflictText[kind==='contact'?'person':'company']:error.code==='revision-conflict'?conflictText.revision:conflictText.other,target);
 if(error.createdCompanyId)n('p',conflictText.partial,target);
 try{
  const fresh=await api();if(session!==epoch||!access().write||!target.isConnected)return true;
  const candidates=[];
  if(id&&kind){const row=(kind==='contact'?fresh.contacts:fresh.companies).find(r=>r.id===id);if(row)candidates.push({kind,row})}
  if(error.createdCompanyId){const row=fresh.companies.find(r=>r.id===error.createdCompanyId);if(row&&!candidates.some(x=>x.kind==='company'&&x.row.id===row.id))candidates.push({kind:'company',row})}
  if(!candidates.length){n('p',conflictText.unavailable,target);return true}
  for(const candidate of candidates){
   const label=candidate.kind==='contact'?displayPerson(candidate.row)+' · '+(fresh.companies.find(c=>c.id===candidate.row.company_id)?.name||''):candidate.row.name;
   const open=btn(target,L.edit+' · '+label,()=>{if(session!==epoch||!access().write||!target.isConnected)return;edit(candidate.kind,candidate.row)});open.className='directory-conflict-edit';
  }
 }catch{if(session===epoch&&access().write&&target.isConnected)n('p',conflictText.unavailable,target)}
 return true;
}
async function edit(kind,row={}){
 if(importBusy)return;
 if(!access().write)return;editor.replaceChildren();feedback.textContent='';
 const f=n('form',null,editor),keys=kind==='company'?['name','status','sector','email','phone','fax','website','notes']:['first_name','last_name','title','standard_title','status','email','mobile','phone','notes'];
 const phones={};f.className='directory-editor';n('h3',row.id?L.edit:(kind==='company'?L.newCompany:L.newContact),f);
 if(kind==='contact'){const linked=linkedFirmBlock(f,state.companies.find(c=>c.id===row.company_id));refreshLinkedFirm(linked,row.company_id,()=>editor.contains(f))}
 for(const k of keys){const wrap=n('label',k==='email'?(kind==='company'?L.companyEmail:L.personEmail):k==='phone'&&kind==='contact'?L.personPhone:label(k),f),el=n((k==='status'||k==='sector'||k==='standard_title')?'select':k==='notes'?'textarea':'input',null,wrap);el.name=k;el.required=['name','first_name','last_name','status'].includes(k);if(k==='standard_title'){el.add(new Option(L.standardUnknown,''));for(const [key,value] of Object.entries(titles))el.add(new Option(value,key))}else if(k==='sector'){el.add(new Option(L.standardUnknown,''));for(const [key,value] of Object.entries(sectorLabels))el.add(new Option(value,key))}else if(k==='status'){for(const status of kind==='company'?['prospect','active','passive']:['active','passive'])el.add(new Option(L[status],status));}else if(k==='email')el.type='email';else if(['mobile','phone','fax'].includes(k))el.type='tel';else if(k==='website')el.inputMode='url';wrap.dataset.field=k;el.value=row[k]??(k==='status'?'prospect':'');if(['mobile','phone','fax'].includes(k))phones[k]=telephone(wrap,el,row[k]);}
 if(kind==='contact'){const raw=f.elements.title,standard=f.elements.standard_title;raw.addEventListener('input',()=>{standard.value=window.werkarCardParser?.suggestTitle(raw.value)||''})}
 let duplicateNotice=null;
 if(kind==='contact'){
  duplicateNotice=n('p','',f);duplicateNotice.className='directory-duplicate';duplicateNotice.setAttribute('aria-live','polite');
  const update=()=>{const draft={...Object.fromEntries(new FormData(f)),id:row.id,company_id:row.company_id};for(const k of ['phone','mobile']){const input=f.elements[k],country=input?.parentElement.querySelector('select')?.value;try{const parsed=phoneLib?.parsePhoneNumberFromString(international(input.value)||input.value,{defaultCountry:country||undefined,extract:false});if(parsed?.isPossible())draft[k]=parsed.number}catch{}}const found=contactMatches(draft,state.contacts,true);duplicateNotice.textContent=found.length?duplicateHint+': '+candidateNames(found):''};
  f.addEventListener('input',update);f.addEventListener('change',update);update();
 }
 if(kind==='company'&&!row.id){const labelNode=n('label',L.link,f);labelNode.dataset.field='supplier_id';const select=n('select',null,labelNode);select.name='supplier_id';select.add(new Option('—',''));const current=epoch;try{const d=await api('GET',null,'suppliers');if(current!==epoch||!access().write||!f.isConnected)return;for(const supplier of d.items||[])if(!state.companies.some(c=>c.supplier_id===supplier.id))select.add(new Option(supplier.name,supplier.id));}catch{}}
 editor.scrollIntoView({block:'nearest'});f.querySelector('input')?.focus({preventScroll:true});
 const submit=n('button',L.save,f);submit.type='submit';btn(f,L.cancel,()=>editor.replaceChildren());
 f.onsubmit=async e=>{e.preventDefault();if(!access().write||submit.dataset.blocked==='true')return;submit.disabled=true;const current=epoch;try{const newRow={kind,...Object.fromEntries(new FormData(f)),...(row.id?{id:row.id,version:row.version}:{}),...(kind==='contact'?{company_id:row.company_id}:{})};for(const [key,control] of Object.entries(phones))newRow[key]=control.value();
 if(kind==='contact'){
  const fresh=await api();if(current!==epoch||!access().write||!f.isConnected)return;
  const found=contactMatches(newRow,fresh.contacts);
  if(found.some(x=>x.exact)){duplicateNotice.textContent=duplicateExact+' '+candidateNames(found,fresh.companies);for(const x of found.filter(x=>x.exact)){const b=btn(duplicateNotice,L.edit+' · '+displayPerson(x.contact),()=>edit('contact',x.contact));b.className='directory-match-edit'}return}
  if(found.length){duplicateNotice.textContent=duplicateHint+': '+candidateNames(found,fresh.companies);if(!window.confirm(duplicateReview+'\n'+candidateNames(found,fresh.companies)))return}
 }
 const r=await api('POST',newRow);if(current!==epoch||!access().read)return;if(kind==='company'){mode='companies';expanded.add('company:'+r.id)}else{expanded.add('person:'+r.id);expanded.add('company:'+row.company_id)}editor.replaceChildren();await load();}catch(error){if(current===epoch&&f.isConnected){const handled=await showConflict(error,feedback,{kind,id:row.id});if(!handled)feedback.textContent=L.fail;else submit.dataset.blocked='true'}}finally{submit.disabled=submit.dataset.blocked==='true'}};
}
async function load(){
 const current=++epoch;if(!access().read)return;
 feedback.textContent=L.loading;try{const d=await api();if(current!==epoch||!access().read)return;state=d;feedback.textContent='';render();}catch{if(current===epoch)feedback.textContent=L.fail;}
}
const qrResourceAccess=()=>Boolean(access().read&&access().write&&window.werkarSupplierResourceAccess?.().read&&window.werkarSupplierResourceAccess?.().write);
async function prepareQrResource(reference,target,onBusy){
 if(!qrResourceAccess()||!target?.isConnected)return;
 const current=epoch;const fresh=await api();
 if(current!==epoch||!qrResourceAccess()||!target.isConnected)return;
 window.werkarSupplierResources?.chooseQrCompany(target,fresh.companies||[],reference,async id=>{
  if(!qrResourceAccess()||!target.isConnected)throw Error('session');const revision=epoch;const data=await api();
  if(revision!==epoch||!qrResourceAccess()||!target.isConnected)throw Error('session');
  return (data.companies||[]).find(c=>c.id===id);
 },onBusy);
}
async function lookupScannedCards(cards,photoKeys=[]){
 if(!access().read||!access().write){reviewedPhotoIds.clear();verifiedScanIds.clear();throw Error('permission')}const current=epoch,fresh=await api();
 if(current!==epoch||!access().read||!access().write)throw Error('session');
 return cards.map((card,i)=>photoMatch(photoKeys[i],fresh)||window.werkarCardParser.inspectDuplicate(card,fresh.companies||[],fresh.contacts||[]));
}
async function openScannedMatch(id){
 if(!access().write)return;const current=epoch,fresh=await api();if(current!==epoch||!access().write)return;
 const contact=(fresh.contacts||[]).find(x=>x.id===id);if(contact)edit('contact',contact);
}
async function saveScannedCard(card,{batch=false,photoKey=null,evidence=null,scanner=false}={}){
 if(!access().write){reviewedPhotoIds.clear();verifiedScanIds.clear();throw Error('permission')}
 const current=epoch,context=photoContext;const fresh=await api();if(current!==epoch||context!==photoContext||!access().write)throw Error('session');
 if(!batch&&photoMatch(photoKey,fresh))return 'duplicate';
 const check=window.werkarCardParser.duplicate(card,fresh.companies||[],fresh.contacts||[]);
 const reviewed={...card,emailCandidates:Array.isArray(evidence?.emailCandidates)?evidence.emailCandidates.slice(0,30):[],phoneCandidates:Array.isArray(evidence?.phoneCandidates)?evidence.phoneCandidates.slice(0,30):[]};
 const match=window.werkarCardParser.inspectDuplicate(reviewed,fresh.companies||[],fresh.contacts||[]);
 if(!batch){if(match.status==='confirmed')return 'duplicate';if(check.ambiguous)return 'review-firm';if(check.duplicate||match.status==='possible')return 'review-person';}
 if(batch){
  if(check.ambiguous)return 'review';
  if(match.status==='confirmed')return 'duplicate';
  if(match.status==='possible'||check.duplicate||contactMatches({...card,company_id:check.companyId},fresh.contacts||[]).length)return 'review';
  const firm=(fresh.companies||[]).find(c=>c.id===check.companyId);
  if(firm&&[['fax','fax'],['website','website'],['company_email','email']].some(([k,field])=>card[k]&&norm(card[k])!==norm(firm[field])))return 'review';
 }
 let companyId=check.companyId,createdCompanyId=null;if(!companyId){const result=await api('POST',{kind:'company',name:card.company,status:'prospect',sector:card.sector||'',fax:card.fax||'',website:card.website||'',email:card.company_email||''});companyId=result.id;createdCompanyId=companyId;}
 if(current!==epoch||context!==photoContext||!access().write)throw Error('session');
 let saved;try{saved=await api('POST',{kind:'contact',company_id:companyId,first_name:card.first_name,last_name:card.last_name,title:card.title,standard_title:card.standard_title||'',email:card.email,mobile:card.mobile,phone:card.phone,notes:card.notes,status:'active'})}catch(error){if(createdCompanyId)error.createdCompanyId=createdCompanyId;throw error}
 if(current!==epoch||context!==photoContext||!access().read)throw Error('session');
 // A successful response alone is not proof of a new person. Verify a new, unique ID and exact reviewed identity in a fresh authorized read.
 if(typeof saved?.id!=='string'||!saved.id||saved.version!==1||(fresh.contacts||[]).some(x=>x.id===saved.id))return 'unconfirmed';
 let verified;try{verified=await api()}catch{return 'unconfirmed'}
 if(current!==epoch||context!==photoContext||!access().write)throw Error('session');
 const rows=(verified.contacts||[]).filter(x=>x.id===saved.id),person=rows[0];
 if(rows.length!==1||person.company_id!==companyId||norm(person.first_name)!==norm(card.first_name)||norm(person.last_name)!==norm(card.last_name)||norm(person.email)!==norm(card.email)||phoneDigits(person.mobile)!==phoneDigits(card.mobile))return 'unconfirmed';
 const remaining=(verified.contacts||[]).filter(x=>x.id!==saved.id),postMatch=window.werkarCardParser.inspectDuplicate(reviewed,verified.companies||[],remaining);
 if(postMatch.status==='confirmed'||window.werkarCardParser.duplicate(card,verified.companies||[],remaining).duplicate)return 'unconfirmed';
 if(scanner)verifiedScanIds.add(saved.id);
 if(!batch&&validPhotoKey(photoKey)){reviewedPhotoIds.set(photoKey,saved.id);if(reviewedPhotoIds.size>100)reviewedPhotoIds.delete(reviewedPhotoIds.keys().next().value)}
 state=verified;feedback.textContent='';mode='people';render();return 'saved';
}
const T={
 import:tr('Import contacts','Kişi aktar','Kontakte importieren','Importer des contacts'),export:tr('Export selected','Seçilenleri dışa aktar','Ausgewählte exportieren','Exporter la sélection'),
 choose:tr('Select CSV or VCF file','CSV veya VCF dosyası seçin','CSV- oder VCF-Datei wählen','Choisir un fichier CSV ou VCF'),
 review:tr('Preview only: review and select work contacts, then approve one bulk import or save a single row. Notes and unsupported fields are not imported. Company fax, website and optional sector apply only to new firms. Up to 500 contacts or 1 MB per file.','Önizleme: iş kişilerini inceleyip seçin; tek onayla toplu aktarın veya tek satırı kaydedin. Özel notlar ve desteklenmeyen alanlar aktarılmaz. Firma faksı, web sitesi ve isteğe bağlı sektör yalnız yeni firmalar için kullanılır. Dosya başına en çok 500 kişi veya 1 MB.','Nur Vorschau: Geschäftskontakte prüfen und auswählen, dann einmalig gesammelt oder einzeln speichern. Notizen und nicht unterstützte Felder werden nicht importiert. Fax, Website und optionaler Sektor nur für neue Firmen. Max. 500 Kontakte oder 1 MB je Datei.','Aperçu seulement : vérifier et choisir les contacts professionnels, puis confirmer un import groupé ou individuel. Notes et champs non pris en charge exclus. Fax, site et secteur facultatif uniquement pour nouvelles entreprises. Max. 500 contacts ou 1 Mo par fichier.'),
 omitted:tr('Optional fields not imported','Aktarılmayan isteğe bağlı alanlar','Nicht importierte optionale Felder','Champs facultatifs non importés'),already:tr('Previously saved','Önceden aktarıldı','Bereits importiert','Déjà importés'),
 total:tr('Detected','Okunan toplam','Erkannt','Détectés'),eligible:tr('Eligible','Uygun','Geeignet','Admissibles'),duplicate:tr('Confirmed duplicates','Doğrulanmış mükerrer','Bestätigte Dubletten','Doublons confirmés'),fileDuplicate:tr('Duplicate in this file; first eligible row retained','Dosyada mükerrer; ilk uygun satır korundu','Dublette in Datei; erster geeigneter Eintrag bleibt','Doublon dans le fichier ; première fiche admissible conservée'),existingDuplicate:tr('Existing person confirmed; not saved again','Mevcut kişi doğrulandı; tekrar kaydedilmedi','Vorhandener Kontakt bestätigt; nicht erneut gespeichert','Contact existant confirmé ; pas de nouvel enregistrement'),reviewCount:tr('Review required','İnceleme gerekli','Prüfung nötig','À vérifier'),selected:tr('Selected','Seçili','Ausgewählt','Sélectionnés'),
 selectAll:tr('Select all eligible','Tüm uygunları seç','Alle geeigneten auswählen','Choisir tous les admissibles'),clearSelection:tr('Clear selection','Seçimi kaldır','Auswahl aufheben','Effacer la sélection'),
 confirm:tr('I reviewed the selected entries and confirm these are work contacts to save.','Seçili kayıtları kontrol ettim ve iş iletişim kişileri olarak aktarılmasını onaylıyorum.','Ich habe die ausgewählten Einträge geprüft und bestätige die Speicherung als Geschäftskontakte.','J’ai vérifié les fiches choisies et confirme leur import comme contacts professionnels.'),bulk:tr('Import eligible contacts in bulk','Uygun kayıtları topluca aktar','Geeignete Kontakte gesammelt importieren','Importer en bloc les contacts admissibles'),
 progress:tr('Processing selected contacts','Seçili kişiler aktarılıyor','Ausgewählte Kontakte werden importiert','Import des contacts choisis'),result:tr('Import result','Aktarım sonucu','Importergebnis','Résultat de l’import'),report:tr('Skipped / pending report','Atlanan / bekleyen kayıt raporu','Bericht zu übersprungenen/offenen Einträgen','Rapport des fiches ignorées/en attente'),notSelected:tr('Not selected','Seçilmedi','Nicht ausgewählt','Non sélectionné'),errorCount:tr('Unverified','Doğrulanamadı','Nicht verifiziert','Non vérifiés'),notAttempted:tr('Not attempted after interruption','Kesinti sonrası denenmedi','Nach Unterbrechung nicht versucht','Non tenté après interruption'),unconfirmed:tr('Save result could not be verified; inspect the directory before retrying.','Kayıt sonucu doğrulanamadı; yeniden denemeden önce rehberi kontrol edin.','Speicherung nicht verifiziert; Verzeichnis vor Wiederholung prüfen.','Enregistrement non vérifié ; contrôler l’annuaire avant de réessayer.'),companyPartial:tr('Company may already exist; person save not confirmed. Review directory before retrying.','Firma kaydı oluşmuş olabilir; kişi kaydı doğrulanamadı. Yeniden denemeden önce rehberi kontrol edin.','Firma möglicherweise angelegt; Kontakt nicht bestätigt. Vor Wiederholung prüfen.','Entreprise peut-être créée ; contact non confirmé. Vérifier avant de réessayer.'),
 firmReview:tr('Company name or existing company details require review','Firma adı veya mevcut firma bilgileri kontrol edilmeli','Firmenname oder vorhandene Firmendaten prüfen','Vérifier le nom ou les données de l’entreprise existante'),personReview:tr('Possible matching person; review shared or conflicting contact details','Olası eşleşen kişi; ortak veya çelişkili iletişim bilgilerini kontrol edin','Möglicher Kontakt; gemeinsame oder widersprüchliche Daten prüfen','Contact possiblement existant ; vérifier les données partagées ou contradictoires'),sectorNew:tr('Optional sector for new company','Yeni firma için isteğe bağlı sektör','Optionaler Sektor für neue Firma','Secteur facultatif pour nouvelle entreprise'),sectorBlank:tr('Not specified','Belirtilmedi','Nicht angegeben','Non précisé'),row:tr('Row','Satır','Zeile','Ligne'),
 exportHint:tr('Select people in the list. Exports use the original title, contact details, company and its fax/website; notes and standard categories are excluded.','Listeden kişileri seçin. Özgün unvan, iletişim bilgileri, firma ve firma faksı/web sitesi aktarılır; notlar ve standart sınıflar hariç.','Personen auswählen. Originaltitel, Kontaktdaten, Firma, Fax/Website werden exportiert; Notizen und Standardkategorien ausgeschlossen.','Sélectionner les contacts. Fonction originale, coordonnées, entreprise, fax/site inclus ; notes et catégories standard exclues.'),
 blocked:tr('Review needed; correct source file or add manually','Kontrol gerekli; kaynak dosyayı düzeltin veya elle ekleyin','Prüfung nötig; Datei korrigieren oder manuell erfassen','Vérification requise ; corriger le fichier ou saisir manuellement'),
 saved:tr('Saved','Kaydedildi','Gespeichert','Enregistré'),none:tr('No people selected','Kişi seçilmedi','Keine Personen ausgewählt','Aucun contact sélectionné'),
 limit:tr('File exceeds the 500-contact or 1 MB limit. Split it into smaller files.','Dosya 500 kişi veya 1 MB sınırını aşıyor. Daha küçük dosyalara bölün.','Datei überschreitet 500 Kontakte oder 1 MB. In kleinere Dateien aufteilen.','Fichier au-delà de 500 contacts ou 1 Mo. Divisez-le en fichiers plus petits.'),
 bad:tr('File could not be processed','Dosya işlenemedi','Datei konnte nicht verarbeitet werden','Fichier non traité'),
};
function exportContacts(type){
 if(!access().read||!formats)return;
 const rows=state.contacts.filter(c=>exportIds.has(c.id)).map(c=>{const firm=state.companies.find(x=>x.id===c.company_id)||{};return {first_name:c.first_name,last_name:c.last_name,title:c.title,company:firm.name,phone:c.phone,mobile:c.mobile,email:c.email,fax:firm.fax,website:safeWebsite(firm.website)||''}});
 if(!rows.length){feedback.textContent=T.none;return}try{const csv=type==='csv',value=csv?formats.writeGoogleCsv(rows):formats.writeVCard(rows);const blob=new Blob([value],{type:csv?'text/csv;charset=utf-8':'text/vcard;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='WERKAR-contacts.'+type;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{feedback.textContent=T.bad}
}
function warningText(code){
 const fixed={
 'possible-existing-duplicate':tr('Possible existing contact; shared phone/email also requires manual review','Olası mevcut kişi; ortak telefon/e-posta da elle kontrol gerekir','Möglicher vorhandener Kontakt; gemeinsame Nummer/E-Mail prüfen','Contact existant possible ; coordonnées partagées à vérifier'),
 'possible-file-duplicate':tr('Possible duplicate in file','Dosyada olası tekrar','Mögliche Dublette in Datei','Doublon possible dans le fichier'),
 'review-name-components':tr('Name has additional components; review manually','Ad ek bileşenler içeriyor; elle kontrol edin','Namenszusätze prüfen','Vérifier les éléments supplémentaires du nom'),
 'csv-column-count':tr('CSV column mismatch','CSV sütun uyuşmazlığı','CSV-Spalten stimmen nicht überein','Colonnes CSV incohérentes'),
 };
 if(fixed[code])return fixed[code];
 const prefix=code.startsWith('missing-')?'missing':code.startsWith('multiple-')?'multiple':code.startsWith('too-long-')?'too-long':code.startsWith('unsupported-')?'unsupported':'review';
 const description={missing:tr('Missing field','Eksik alan','Fehlendes Feld','Champ manquant'),multiple:tr('Multiple values','Birden fazla değer','Mehrere Werte','Plusieurs valeurs'),'too-long':tr('Value too long','Değer fazla uzun','Wert zu lang','Valeur trop longue'),unsupported:tr('Unsupported field or format','Desteklenmeyen alan veya biçim','Nicht unterstütztes Feld/Format','Champ ou format non pris en charge'),review:tr('Review field or format','Alan veya biçimi kontrol edin','Feld/Format prüfen','Vérifier champ ou format')}[prefix];
 const field=code.slice(prefix.length+1);return description+' ('+(L[field]||field)+')';
}
function importComparison(row,fresh){
 const companies=fresh.companies||[],contacts=fresh.contacts||[],parser=window.werkarCardParser;
 const match=parser.inspectDuplicate(row,companies,contacts),old=parser.duplicate(row,companies,contacts);
 if(match.status==='confirmed')return {kind:'duplicate',reason:T.existingDuplicate,matches:match.matches};
 const warnings=[...(row.warnings||[])];if(row.website&&!safeWebsite(row.website))warnings.push('review-website');
 if(warnings.length)return {kind:'review',reason:warnings.map(warningText).join(' · ')+(row.review_columns?.length?' · '+[...new Set(row.review_columns)].join(', '):'')};
 if(old.ambiguous)return {kind:'review',reason:T.firmReview};
 if(match.status==='possible'||old.duplicate||contactMatches({...row,company_id:old.companyId},contacts).length)return {kind:'review',reason:T.personReview,matches:match.matches};
 const firm=companies.find(c=>c.id===old.companyId);
 if(firm&&[['fax','fax'],['website','website']].some(([k,f])=>row[k]&&norm(row[k])!==norm(firm[f])))return {kind:'review',reason:T.firmReview};
 return {kind:'eligible',firm};
}
function classifyImport(rows,fresh){
 const prior={companies:[],contacts:[]},companyIds=new Map();
 return rows.map(row=>{
  let result=importComparison(row,fresh);
  if(result.kind==='eligible'){
   const inFile=importComparison({...row,warnings:[]},prior);
   if(inFile.kind==='duplicate')result={kind:'duplicate',reason:T.fileDuplicate};
   else if(inFile.kind==='review')result={kind:'review',reason:T.personReview};
   else{const key=norm(row.company);let id=companyIds.get(key);if(!id){id='file-firm-'+companyIds.size;companyIds.set(key,id);prior.companies.push({id,name:row.company,fax:row.fax,website:row.website})}prior.contacts.push({...row,id:'file-person-'+prior.contacts.length,company_id:id})}
  }
  return {row,...result,selected:result.kind==='eligible',outcome:null,sector:row.sector||''};
 });
}
new MutationObserver(()=>{if(host.hidden){transferVersion++;transferOpen=false}}).observe(host,{attributes:true,attributeFilter:['hidden']});
function transfer(){
 if(!formats||!access().read||importBusy)return;transferOpen=true;mode='people';render();transferHost.replaceChildren();const version=++transferVersion;
 const close=btn(transferHost,tr('Close transfer','Aktarımı kapat','Übertragung schließen','Fermer le transfert'),()=>{if(importBusy)return;transferVersion++;transferOpen=false;exportIds.clear();transferHost.replaceChildren();render()});
 n('p',T.exportHint,transferHost);const exports=[btn(transferHost,'vCard (.vcf)',()=>exportContacts('vcf'),'export'),btn(transferHost,'Google CSV (.csv)',()=>exportContacts('csv'),'export')];
 if(!access().write)return;
 n('p',T.review,transferHost);
 const file=n('input',null,icon(n('label',T.choose,transferHost),'import'));file.type='file';file.accept='.csv,.vcf,text/csv,text/vcard';
 const entries=n('div',null,transferHost);entries.className='directory-import-preview';let selectionVersion=0;
 const active=()=>version===transferVersion&&transferOpen&&entries.isConnected&&!host.hidden&&access().write;
 file.onchange=async()=>{
  if(importBusy)return;const loadId=++selectionVersion,f=file.files[0];file.value='';entries.replaceChildren();if(!f)return;
  const valid=()=>active()&&loadId===selectionVersion;
  try{
   if(f.size>1024*1024)throw Error('size');const value=await f.text();if(!valid())return;
   const parsed=f.name.toLowerCase().endsWith('.vcf')?formats.parseVCard(value):formats.parseGoogleCsv(value);const fresh=await api();if(!valid())return;
   const rows=classifyImport(parsed,fresh);
   const header=n('div',null,entries);header.className='directory-import-controls';n('p',f.name,header).className='directory-import-filename';
   const counts=n('p',null,header);counts.className='directory-import-counts';counts.setAttribute('role','status');
   const selectAll=btn(header,T.selectAll,()=>{for(const x of rows)if(available(x))x.selected=true;approval.checked=false;update()});const clearAll=btn(header,T.clearSelection,()=>{for(const x of rows)x.selected=false;approval.checked=false;update()});
   const consent=n('label',null,header);consent.className='directory-import-consent';const approval=n('input',null,consent);approval.type='checkbox';n('span',T.confirm,consent);approval.onchange=update;
   const bulk=btn(header,T.bulk,()=>run(rows.filter(x=>available(x)&&x.selected),true));bulk.className='directory-import-bulk';
   const progress=n('p','',header);progress.className='directory-import-progress';progress.setAttribute('role','status');progress.setAttribute('aria-live','polite');
   const report=n('section',null,entries);report.className='directory-import-report';report.hidden=true;
   const available=x=>x.kind==='eligible'&&!['saved','duplicate','review','error'].includes(x.outcome);
   const display=x=>[T.row+' '+x.row.source_index,displayPerson(x.row),x.row.company].filter(Boolean).join(' · ');
   function update(){
    const eligible=rows.filter(available),selected=eligible.filter(x=>x.selected);counts.textContent=[T.total+': '+rows.length,T.eligible+': '+eligible.length,T.duplicate+': '+rows.filter(x=>x.kind==='duplicate'||x.outcome==='duplicate').length,T.reviewCount+': '+rows.filter(x=>x.kind==='review'||x.outcome==='review').length,T.selected+': '+selected.length,T.saved+': '+rows.filter(x=>x.outcome==='saved').length].join(' · ');
    for(const x of rows){if(x.check){x.check.checked=x.selected;x.check.disabled=importBusy||!available(x)}if(x.save)x.save.disabled=importBusy||!available(x);if(x.sectorNode)x.sectorNode.disabled=importBusy||!available(x);if(x.status)x.status.textContent=x.outcome==='saved'?T.saved:x.reason||'';if(x.item)x.item.dataset.importStatus=x.outcome||x.kind}
    bulk.disabled=importBusy||!selected.length||!approval.checked;selectAll.disabled=clearAll.disabled=approval.disabled=importBusy||!eligible.length;file.disabled=close.disabled=importBusy;for(const b of exports)b.disabled=importBusy;
   }
   function finishReport(entriesReport,selected){
    report.hidden=false;report.replaceChildren();n('h3',T.result,report);
    const count=status=>entriesReport.filter(e=>e.status===status).length;
    const text=[T.total+': '+entriesReport.length,T.selected+': '+selected,T.saved+': '+count('saved'),T.already+': '+count('already'),T.duplicate+': '+count('duplicate'),T.reviewCount+': '+count('review'),T.notSelected+': '+count('excluded'),T.errorCount+': '+count('error'),T.notAttempted+': '+count('pending')].join(' · ');
    const summary=n('p',text,report);summary.className='directory-import-result-counts';summary.setAttribute('role','status');
    const skip=entriesReport.filter(e=>e.status!=='saved');if(skip.length){const details=n('details',null,report);details.open=true;n('summary',T.report+' ('+skip.length+')',details);const list=n('ul',null,details);for(const e of skip)n('li',display(e.item)+' — '+e.reason,list)}
   }
   async function run(items,batch){
    if(importBusy||!valid()||!items.length||(batch&&!approval.checked))return;
    const chosen=new Set(items);const output=rows.map(item=>({item,status:item.outcome==='saved'?'already':item.kind==='duplicate'||item.outcome==='duplicate'?'duplicate':item.kind==='review'||item.outcome==='review'?'review':item.outcome==='error'?'error':chosen.has(item)?'pending':'excluded',reason:item.outcome==='saved'?T.already:item.reason||(!chosen.has(item)?T.notSelected:T.notAttempted)}));
    const byItem=new Map(output.map(e=>[e.item,e]));importBusy=true;approval.checked=false;update();let done=0;
    try{
     const batchFresh=await api();if(!valid())return;
     for(const x of items){
      if(!valid())break;const out=byItem.get(x);progress.textContent=T.progress+': '+(done+1)+' / '+items.length;
      const check=importComparison(x.row,batchFresh);if(check.kind!=='eligible'){x.outcome=check.kind;x.reason=check.reason;out.status=check.kind;out.reason=check.reason;x.selected=false;done++;update();continue}
      try{
       const result=await saveScannedCard({...x.row,sector:x.sector||'',notes:'',standard_title:''},{batch:true});
       if(result==='saved'){x.outcome='saved';x.reason=T.saved;out.status='saved';out.reason=T.saved}
       else if(result==='duplicate'){x.outcome='duplicate';x.reason=T.existingDuplicate;out.status='duplicate';out.reason=x.reason}
       else if(result==='review'||result==='review-firm'||result==='review-person'){x.outcome='review';x.reason=result==='review-firm'?T.firmReview:T.personReview;out.status='review';out.reason=x.reason}
       else{x.outcome='error';x.reason=T.unconfirmed;out.status='error';out.reason=x.reason;break}
      }catch(error){
       if(error?.code==='directory-person-duplicate'&&!error.createdCompanyId&&valid()){
        try{const latest=await api();if(valid()&&importComparison(x.row,latest).kind==='duplicate'){x.outcome='duplicate';x.reason=T.existingDuplicate;out.status='duplicate';out.reason=x.reason;done++;x.selected=false;update();continue}}catch{}
       }
       x.outcome='error';x.reason=error?.createdCompanyId?T.companyPartial:T.unconfirmed;out.status='error';out.reason=x.reason;break;
      }
      x.selected=false;done++;if(valid())update();
     }
    }catch{const out=output.find(e=>e.status==='pending');if(out){out.status='error';out.reason=T.unconfirmed;out.item.outcome='error';out.item.reason=T.unconfirmed}}
    finally{importBusy=false;if(entries.isConnected&&version===transferVersion&&access().write){for(const out of output)if(out.status==='pending')out.reason=T.notAttempted;progress.textContent='';finishReport(output,items.length);update()}else if(entries.isConnected&&access().write){progress.textContent=T.unconfirmed;close.disabled=false;file.disabled=true;bulk.disabled=true}}
   }
   for(const x of rows){
    const item=n('details',null,entries);item.className='directory-import-row';x.item=item;n('summary',display(x),item);
    if(x.kind==='eligible'){const label=n('label',null,item);label.className='directory-import-select';const check=n('input',null,label);check.type='checkbox';check.checked=true;x.check=check;n('span',T.selected,label);check.onchange=()=>{x.selected=check.checked;approval.checked=false;update()}}
    itemDetail(item,x.row,['first_name','last_name','company','title','email','mobile','phone','fax','website']);if(x.row.omitted?.length)n('p',T.omitted+': '+[...new Set(x.row.omitted)].join(', '),item);
    if(x.kind==='eligible'){if(x.firm?.sector)n('p',L.sector+': '+(sectorLabels[x.firm.sector]||x.firm.sector),item);else if(!x.firm){const sector=n('select',null,n('label',T.sectorNew,item));sector.add(new Option(T.sectorBlank,''));for(const [key,label] of Object.entries(sectorLabels))sector.add(new Option(label,key));sector.value=x.sector;sector.onchange=()=>{x.sector=sector.value;approval.checked=false;update()};x.sectorNode=sector}x.save=btn(item,L.save,()=>run([x],false))}
    x.status=n('p',x.reason||'',item);x.status.className='directory-import-row-status';if(x.kind==='review')n('p',T.blocked,item);
    if(x.matches?.length)for(const person of x.matches){const match=n('p',[person.first_name,person.last_name,person.company].filter(Boolean).join(' · '),item);match.className='directory-import-match'}
   }
   update();
  }catch(error){if(valid())n('p',['size','file-size','record-limit'].includes(error?.message)?T.limit:T.bad,entries)}
 };
}
function open(){
 if(!access().read||importBusy)return;transferVersion++;scanner?.dispose();scanner=null;host.replaceChildren();mode='people';expanded.clear();exportIds.clear();transferOpen=false;n('h2',L.title,host);
 const wrap=n('label',L.search,host);wrap.className='directory-search';icon(wrap,'search');search=n('input',null,wrap);search.type='search';search.placeholder=tr('Search…','Ara…','Suchen…','Rechercher…');search.oninput=()=>{editor.replaceChildren();render()};
 const order=n('small',orderLabel,host);order.className='directory-order-label';const view=n('div',null,host);view.className='directory-view-switch';view.setAttribute('role','group');view.setAttribute('aria-label',orderLabel);viewButtons={people:btn(view,peopleLabel,()=>switchView('people'),'person'),companies:btn(view,firmsLabel,()=>switchView('companies'),'building')};viewButtons.people.id='directory-view-people';viewButtons.companies.id='directory-view-companies';const format=n('div',null,host);format.className='directory-view-switch directory-presentation-switch';format.setAttribute('role','group');format.setAttribute('aria-label',tr('Directory layout','Rehber görünümü','Verzeichnisansicht','Présentation de l’annuaire'));layoutButtons={cards:btn(format,tr('Alphabetical cards','Alfabetik kartlar','Alphabetische Karten','Fiches alphabétiques'),()=>selectPresentation('cards')),columns:btn(format,tr('Excel-style columns','Excel tipi sütunlar','Excel-Spalten','Colonnes type Excel'),()=>selectPresentation('columns'))};layoutButtons.cards.id='directory-layout-cards';layoutButtons.columns.id='directory-layout-columns';const widths=n('details',null,host);columnControls=widths;widths.className='directory-column-controls';widths.hidden=presentation==='cards';n('summary',tr('Column widths · adjust','Sütun genişliği · ayarla','Spaltenbreite · ändern','Largeur des colonnes · régler'),widths);n('small',columnHelp,widths);const widthGrid=n('div',null,widths);widthGrid.className='directory-column-control-grid';columnInputs=[];for(const [index,label] of [tr('Name','Ad Soyad','Name','Nom'),L.company,L.titleField,tr('Phone','Telefon','Telefon','Téléphone')].entries()){const field=n('label',label,widthGrid);const input=n('input',null,field);input.type='number';input.min=String(columnMin[index]);input.max=String(columnMax[index]);input.step='1';input.value=String(effectiveColumns[index]);input.setAttribute('aria-label',resizeLabel+': '+label);input.addEventListener('change',()=>{const value=input.value.trim()?Number(input.value):NaN;resizeColumn(index,value,true);input.value=String(effectiveColumns[index])});columnInputs.push(input)}columnReset=btn(widthGrid,resetColumnsLabel,()=>{customColumns=null;saveColumnWidths();applyColumnWidths()});columnReset.className='directory-column-reset';columnReset.disabled=!customColumns;
 sectorFilter=n('select',null,n('label',L.sector,host));sectorFilter.add(new Option(L.allSectors,''));for(const [key,value] of Object.entries(sectorLabels))sectorFilter.add(new Option(value,key));sectorFilter.onchange=render;
 if(access().write){btn(host,L.newCompany,()=>edit('company'));if(window.werkarCardScan){btn(host,L.scanCard,()=>{if(importBusy)return;scanner?.dispose();scanner=window.werkarCardScan.mount(scanHost,saveScannedCard,showConflict,lookupScannedCards,openScannedMatch,qrResourceAccess,prepareQrResource,verifiedScanCount);scanHost.scrollIntoView({block:'nearest'})}).id='directory-scan-card'}}
 if(formats){btn(host,access().write?T.import:T.export,transfer,access().write?'import':'export')}
 transferHost=n('div',null,host);transferHost.className='directory-transfer';
 scanHost=n('div',null,host);
 const hint=n('small',L.hint+' '+L.sender,host);hint.className='directory-hint';
 feedback=n('p','',host);feedback.setAttribute('role','status');editor=n('div',null,host);
 const layout=n('div',null,host);layout.className='directory-layout';const swipe=n('p',tr('Swipe sideways to see every column','Tüm sütunlar için yana kaydırın','Seitlich wischen für alle Spalten','Balayer horizontalement pour toutes les colonnes'),layout);swipe.className='directory-swipe-hint';swipeHint=swipe;swipe.hidden=presentation==='cards';results=n('div',null,layout);results.id='directory-results';results.tabIndex=0;results.setAttribute('aria-label',L.title);detail=n('div',null,layout);detail.className='directory-person-detail';detail.id='directory-person-detail';detail.hidden=true;columnObserver?.disconnect();if(typeof ResizeObserver!=='undefined'){columnObserver=new ResizeObserver(applyColumnWidths);columnObserver.observe(results)}load();
}
document.addEventListener('werkar:supplier-directory-open',open);
document.addEventListener('werkar:active-project',()=>{photoContext++;reviewedPhotoIds.clear();verifiedScanIds.clear();scanner?.dispose();scanner=null});
document.getElementById('logout')?.addEventListener('click',()=>{epoch++;transferVersion++;photoContext++;reviewedPhotoIds.clear();verifiedScanIds.clear();scanner?.dispose();scanner=null;columnObserver?.disconnect();columnObserver=null;state={companies:[],contacts:[]};selected=null;expanded.clear();exportIds.clear();viewButtons={};host.replaceChildren()});
})();
