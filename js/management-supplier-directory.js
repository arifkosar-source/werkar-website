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
  const a=n('a',label(key)+': '+row[key],actions);icon(a,'phone');a.href='tel:'+row[key].replace(/[^+0-9]/g,'');
 }
 const mobile=String(row.mobile||'').trim().replace(/[ ().-]/g,'');
 if(/^\+[1-9]\d{7,14}$/.test(mobile)){const a=n('a','WhatsApp',actions);icon(a,'chat');a.href='https://wa.me/'+mobile.slice(1);a.target='_blank';a.rel='noopener noreferrer';}
 if(row.fax){const text=n('span',L.fax+': '+row.fax,actions);text.className='directory-fax'}
 const website=safeWebsite(row.website);if(website){const a=n('a',row.website,actions);a.href=website;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',L.website+': '+row.website)}
 if(!actions.children.length)actions.remove();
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
const peopleLabel=tr('People','Kişiler','Personen','Contacts');
const firmsLabel=tr('Companies','Firmalar','Firmen','Entreprises');
const displayPerson=c=>[c.first_name,c.last_name].filter(Boolean).join(' ');
let mode='people',viewButtons={},expanded=new Set(),exportIds=new Set(),transferHost=null,transferOpen=false;
const formats=window.werkarContactFormats;
function switchView(next){mode=next;editor.replaceChildren();render()}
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
 const back=btn(detail,backList,()=>{row.append(body);detail.replaceChildren();detail.hidden=true;results.hidden=false;summary.setAttribute('aria-expanded','false');results.scrollLeft=scrollX;summary.focus({preventScroll:true});window.scrollTo(0,scrollY)});back.className='directory-back';icon(back,'back');
 n('h3',displayPerson(contact),detail).className='directory-detail-name';
 n('p',[c.name,contact.title||titles[contact.standard_title]].filter(Boolean).join(' · '),detail).className='directory-detail-subtitle';
 detail.append(body);summary.setAttribute('aria-expanded','true');back.focus({preventScroll:true});detail.scrollIntoView({block:'nearest'});
}
function contactRow(contact,c,container){
 const body=rowSection(displayPerson(contact),c.name,contact.title||titles[contact.standard_title]||'', 'person:'+contact.id,container);
 body.classList.add('directory-contact');body.parentElement.parentElement.classList.add('directory-person-line');
 const row=body.parentElement,summary=row.querySelector('summary');row.open=false;summary.setAttribute('aria-expanded','false');summary.setAttribute('aria-controls','directory-person-detail');summary.addEventListener('click',e=>{e.preventDefault();showPersonDetail(body,contact,c,summary)});
 const primary=contact.mobile||contact.phone;if(primary&&/^\+?[0-9 ().-]{3,60}$/.test(primary)){const a=n('a',primary,body.parentElement.parentElement);a.className='directory-list-phone';icon(a,'phone');a.href='tel:'+primary.replace(/[^+0-9]/g,'');a.setAttribute('aria-label',(contact.mobile?L.mobile:L.phone)+': '+primary)}
 const standard=titles[contact.standard_title];if(standard&&norm(standard)!==norm(contact.title))n('p',tr('Standard title','Standart unvan','Standardfunktion','Fonction standard')+': '+standard,body).className='directory-meta';
 if(contact.status==='passive')n('p',L.passive,body).className='directory-meta';
 contactLinks(body,contact);if(contact.notes)itemDetail(body,contact,['notes']);
 if(access().write)btn(body,L.edit,()=>edit('contact',contact));
 if(formats&&transferOpen&&mode==='people'){const label=n('label',null,body.parentElement.parentElement);label.className='directory-export-check';const check=n('input',null,label);check.type='checkbox';check.checked=exportIds.has(contact.id);check.setAttribute('aria-label',tr('Select for export','Dışa aktarım için seç','Für Export auswählen','Sélectionner pour export')+' '+displayPerson(contact));check.onchange=()=>check.checked?exportIds.add(contact.id):exportIds.delete(contact.id);n('span',tr('Select','Seç','Auswählen','Sélectionner'),label)}
}
function render(){
 if(!access().read)return;
 const q=norm(search.value);
 for(const [k,button] of Object.entries(viewButtons))button.setAttribute('aria-pressed',String(k===mode));
 const matching=state.companies.filter(company=>!sectorFilter?.value||company.sector===sectorFilter.value).map(company=>{
  const contacts=state.contacts.filter(c=>c.company_id===company.id),hit=contacts.filter(c=>matches({...c,company:company.name,sector:company.sector},q,['company','sector','first_name','last_name','title','standard_title','email','mobile','phone']));
  const own=matches(company,q,['name','sector','phone','fax','website','email']);
  return {company,contacts:own?contacts:hit,own};
 }).filter(x=>x.own||x.contacts.length);
 results.hidden=false;detail.hidden=true;results.replaceChildren();detail.replaceChildren();results.classList.toggle('directory-people-list',mode==='people');
 const entries=mode==='people'?matching.flatMap(x=>x.contacts.map(contact=>({company:x.company,contact,name:displayPerson(contact)}))):matching.map(x=>({...x,name:x.company.name}));
 entries.sort((a,b)=>collator.compare(a.name,b.name)||collator.compare(a.company.name,b.company.name));
 if(!entries.length){n('p',L.empty,results);return}
 if(mode==='people'){
  const headings=n('div',null,results);headings.className='directory-column-head';
  for(const label of [tr('Name','Ad Soyad','Name','Nom'),L.company,L.titleField,tr('Phone','Telefon','Telefon','Téléphone')])n('span',label,headings);
 }
 let letter='';
 for(const entry of entries){
  const head=Array.from(entry.name.trim())[0]?.toLocaleUpperCase(listLang)||'#';
  if(head!==letter){letter=head;const h=n('h3',letter,results);h.className='directory-letter'}
  if(mode==='people'){contactRow(entry.contact,entry.company,results);continue}
  const c=entry.company,body=rowSection(c.name,[L[c.status],sectorLabels[c.sector]||c.sector].filter(Boolean).join(' · '),'','company:'+c.id,results);
  body.classList.add('directory-company');
  window.werkarSupplierResources?.mount(body,c);
  contactLinks(body,c);if(c.notes)itemDetail(body,c,['notes']);
  if(access().write){btn(body,L.edit,()=>edit('company',c));btn(body,L.newContact,()=>edit('contact',{company_id:c.id,status:'active'}));}
  for(const contact of entry.contacts.sort((a,b)=>collator.compare(displayPerson(a),displayPerson(b))))contactRow(contact,c,body);
 }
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
 if(!access().write)return;editor.replaceChildren();feedback.textContent='';
 const f=n('form',null,editor),keys=kind==='company'?['name','status','sector','email','phone','fax','website','notes']:['first_name','last_name','title','standard_title','status','email','mobile','phone','notes'];
 const phones={};f.className='directory-editor';n('h3',row.id?L.edit:(kind==='company'?L.newCompany:L.newContact),f);
 for(const k of keys){const wrap=n('label',k==='email'?(kind==='company'?L.companyEmail:L.personEmail):label(k),f),el=n((k==='status'||k==='sector'||k==='standard_title')?'select':k==='notes'?'textarea':'input',null,wrap);el.name=k;el.required=['name','first_name','last_name','status'].includes(k);if(k==='standard_title'){el.add(new Option(L.standardUnknown,''));for(const [key,value] of Object.entries(titles))el.add(new Option(value,key))}else if(k==='sector'){el.add(new Option('—',''));for(const [key,value] of Object.entries(sectorLabels))el.add(new Option(value,key))}else if(k==='status'){for(const status of kind==='company'?['prospect','active','passive']:['active','passive'])el.add(new Option(L[status],status));}else if(k==='email')el.type='email';else if(['mobile','phone','fax'].includes(k))el.type='tel';else if(k==='website')el.inputMode='url';wrap.dataset.field=k;el.value=row[k]??(k==='status'?'prospect':'');if(['mobile','phone','fax'].includes(k))phones[k]=telephone(wrap,el,row[k]);}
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
 review:tr('Review each row; only clear entries can be saved individually. No automatic writes. Notes are not imported. Company fax and website apply only to a newly created company.','Her satırı kontrol edin; yalnızca sorunsuz kayıtlar tek tek kaydedilebilir. Otomatik kayıt yok. Özel notlar aktarılmaz. Firma faksı ve sitesi yalnızca yeni firmaya eklenir.','Jeden Eintrag prüfen; nur eindeutige Einträge einzeln speichern. Kein automatisches Speichern. Notizen werden nicht importiert. Fax/Website nur für neue Firmen.','Vérifier chaque fiche ; seules les fiches sans ambiguïté sont enregistrables individuellement. Aucun enregistrement automatique. Notes non importées. Fax/site uniquement aux nouvelles entreprises.'),
 exportHint:tr('Select people in the list. Exports use the original title, contact details, company and its fax/website; notes and standard categories are excluded.','Listeden kişileri seçin. Özgün unvan, iletişim bilgileri, firma ve firma faksı/web sitesi aktarılır; notlar ve standart sınıflar hariç.','Personen auswählen. Originaltitel, Kontaktdaten, Firma, Fax/Website werden exportiert; Notizen und Standardkategorien ausgeschlossen.','Sélectionner les contacts. Fonction originale, coordonnées, entreprise, fax/site inclus ; notes et catégories standard exclues.'),
 blocked:tr('Review needed; correct source file or add manually','Kontrol gerekli; kaynak dosyayı düzeltin veya elle ekleyin','Prüfung nötig; Datei korrigieren oder manuell erfassen','Vérification requise ; corriger le fichier ou saisir manuellement'),
 saved:tr('Saved','Kaydedildi','Gespeichert','Enregistré'),none:tr('No people selected','Kişi seçilmedi','Keine Personen ausgewählt','Aucun contact sélectionné'),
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
function transfer(){
 if(!formats||!access().read)return;transferOpen=true;mode='people';render();transferHost.replaceChildren();
 btn(transferHost,tr('Close transfer','Aktarımı kapat','Übertragung schließen','Fermer le transfert'),()=>{transferOpen=false;exportIds.clear();transferHost.replaceChildren();render()});
 n('p',T.exportHint,transferHost);btn(transferHost,'vCard (.vcf)',()=>exportContacts('vcf'),'export');btn(transferHost,'Google CSV (.csv)',()=>exportContacts('csv'),'export');
 if(!access().write)return;
 n('p',T.review,transferHost);
 const file=n('input',null,icon(n('label',T.choose,transferHost),'import'));file.type='file';file.accept='.csv,.vcf,text/csv,text/vcard';
 const entries=n('div',null,transferHost);file.onchange=async()=>{
  const token=epoch,f=file.files[0];entries.replaceChildren();if(!f)return;
  try{if(f.size>1024*1024)throw Error('size');const value=await f.text();if(token!==epoch||!access().write||!entries.isConnected)return;
   const rows=formats.precheckContacts(f.name.toLowerCase().endsWith('.vcf')?formats.parseVCard(value):formats.parseGoogleCsv(value),state);
   for(const row of rows){const item=n('details',null,entries);item.className='directory-import-row';n('summary',[displayPerson(row),row.company].filter(Boolean).join(' · ')||T.blocked,item);
    itemDetail(item,row,['first_name','last_name','company','title','email','mobile','phone','fax','website']);
    const warnings=row.warnings||[];if(warnings.length){n('p',T.blocked+' · '+warnings.map(warningText).join(' · '),item);if(warnings.includes('possible-existing-duplicate')){const company=state.companies.find(c=>norm(c.name)===norm(row.company));const candidates=contactMatches({...row,company_id:company?.id},state.contacts);if(candidates.length)n('p',duplicateHint+': '+candidateNames(candidates),item)}continue}
    const save=btn(item,L.save,async()=>{if(!access().write||!item.isConnected)return;save.disabled=true;try{const result=await saveScannedCard({...row,notes:'',standard_title:''});if(result!=='saved'){n('p',T.blocked,item);return}n('p',T.saved,item)}catch(error){const notice=n('div',null,item);if(!await showConflict(error,notice)){n('p',L.fail,notice);save.disabled=false}}});
   }
  }catch{n('p',T.bad,entries)}
 };
}
function open(){
 if(!access().read)return;scanner?.dispose();scanner=null;host.replaceChildren();mode='people';expanded.clear();exportIds.clear();transferOpen=false;n('h2',L.title,host);
 const wrap=n('label',L.search,host);wrap.className='directory-search';icon(wrap,'search');search=n('input',null,wrap);search.type='search';search.placeholder=tr('Search…','Ara…','Suchen…','Rechercher…');search.oninput=()=>{editor.replaceChildren();render()};
 const view=n('div',null,host);view.className='directory-view-switch';viewButtons={people:btn(view,peopleLabel,()=>switchView('people'),'person'),companies:btn(view,firmsLabel,()=>switchView('companies'),'building')};viewButtons.people.id='directory-view-people';viewButtons.companies.id='directory-view-companies';
 sectorFilter=n('select',null,n('label',L.sector,host));sectorFilter.add(new Option(L.allSectors,''));for(const [key,value] of Object.entries(sectorLabels))sectorFilter.add(new Option(value,key));sectorFilter.onchange=render;
 if(access().write){btn(host,L.newCompany,()=>edit('company'));if(window.werkarCardScan){btn(host,L.scanCard,()=>{scanner?.dispose();scanner=window.werkarCardScan.mount(scanHost,saveScannedCard,showConflict,lookupScannedCards,openScannedMatch,qrResourceAccess,prepareQrResource,verifiedScanCount);scanHost.scrollIntoView({block:'nearest'})}).id='directory-scan-card'}}
 if(formats){btn(host,access().write?T.import:T.export,transfer,access().write?'import':'export')}
 transferHost=n('div',null,host);transferHost.className='directory-transfer';
 scanHost=n('div',null,host);
 const hint=n('small',L.hint+' '+L.sender,host);hint.className='directory-hint';
 feedback=n('p','',host);feedback.setAttribute('role','status');editor=n('div',null,host);
 const layout=n('div',null,host);layout.className='directory-layout';const swipe=n('p',tr('Swipe sideways to see every column','Tüm sütunlar için yana kaydırın','Seitlich wischen für alle Spalten','Balayer horizontalement pour toutes les colonnes'),layout);swipe.className='directory-swipe-hint';results=n('div',null,layout);results.tabIndex=0;results.setAttribute('aria-label',L.title);detail=n('div',null,layout);detail.className='directory-person-detail';detail.id='directory-person-detail';detail.hidden=true;load();
}
document.addEventListener('werkar:supplier-directory-open',open);
document.addEventListener('werkar:active-project',()=>{photoContext++;reviewedPhotoIds.clear();verifiedScanIds.clear();scanner?.dispose();scanner=null});
document.getElementById('logout')?.addEventListener('click',()=>{epoch++;photoContext++;reviewedPhotoIds.clear();verifiedScanIds.clear();scanner?.dispose();scanner=null;state={companies:[],contacts:[]};selected=null;expanded.clear();exportIds.clear();viewButtons={};host.replaceChildren()});
})();
