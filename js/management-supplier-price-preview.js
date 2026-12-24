/* Review-only price intake UI; no commit action, no data retention, no external requests. */
(()=>{
'use strict';
const lang=window.werkarRequestedLanguage||'en',t=(en,tr,de,fr)=>({en,tr,de,fr}[lang]||en);
const L={
 templateTitle:t('1. Download a blank manufacturer template','1. Boş üretici şablonunu indir','1. Leere Herstellervorlage laden','1. Télécharger le modèle fabricant vierge'),
 templateHint:t('Select a catalogue brand. This contains its catalogue codes only; supplier relationships are reviewed separately.','Katalog markasını seçin. Şablonda yalnız o markanın katalog kodları bulunur; tedarikçi ilişkisi ayrıca incelenir.','Katalogmarke wählen. Die Vorlage enthält nur deren Katalogcodes; Lieferantenzuordnungen werden separat geprüft.','Sélectionnez une marque catalogue. Seuls ses codes sont inclus ; les liens fournisseurs sont examinés séparément.'),
 brand:t('Manufacturer catalogue','Üretici kataloğu','Herstellerkatalog','Catalogue fabricant'),
 chooseBrand:t('Choose manufacturer','Üretici seçin','Hersteller wählen','Choisir le fabricant'),
 download:t('Download Excel (.xlsx)','Excel (.xlsx) indir','Excel (.xlsx) herunterladen','Télécharger Excel (.xlsx)'),
 importTitle:t('2. Review a completed price list','2. Doldurulan fiyat listesini incele','2. Ausgefüllte Preisliste prüfen','2. Examiner le tarif complété'),
 title:t('Excel supplier price preview','Excel tedarikçi fiyat önizlemesi','Excel-Lieferantenpreisvorschau','Aperçu des prix fournisseurs Excel'),
 intro:t('Choose the supplier and its completed WERKAR .xlsx template. The server checks the original file. Nothing is saved.','Tedarikçiyi ve doldurulan WERKAR .xlsx şablonunu seçin. Sunucu özgün dosyayı kontrol eder. Hiçbir kayıt yapılmaz.','Lieferanten und ausgefüllte WERKAR-.xlsx-Vorlage wählen. Der Server prüft die Originaldatei. Nichts wird gespeichert.','Choisissez le fournisseur et son modèle WERKAR .xlsx complété. Le serveur contrôle le fichier original. Rien n’est enregistré.'),
 supplier:t('Selected supplier','Seçilen tedarikçi','Gewählter Lieferant','Fournisseur sélectionné'),
 choose:t('Choose a supplier','Tedarikçi seçin','Lieferant wählen','Choisir un fournisseur'),
 file:t('Excel price list (.xlsx)','Excel fiyat listesi (.xlsx)','Excel-Preisliste (.xlsx)','Liste de prix Excel (.xlsx)'),
 chooseFile:t('Choose Excel file','Excel dosyası seç','Excel-Datei wählen','Choisir le fichier Excel'),
 noFile:t('No file chosen','Dosya seçilmedi','Keine Datei ausgewählt','Aucun fichier choisi'),
 preview:t('Preview without saving','Kaydetmeden incele','Vorschau ohne Speichern','Aperçu sans enregistrer'),
 close:t('Close','Kapat','Schließen','Fermer'),loading:t('Checking file…','Dosya kontrol ediliyor…','Datei wird geprüft…','Contrôle du fichier…'),
 listLoading:t('Loading suppliers…','Tedarikçiler yükleniyor…','Lieferanten werden geladen…','Chargement des fournisseurs…'),
 invalid:t('Select a supplier and a WERKAR .xlsx file (maximum 5 MB).','Tedarikçi ve WERKAR .xlsx dosyasını seçin (en fazla 5 MB).','Lieferant und WERKAR-.xlsx-Datei wählen (maximal 5 MB).','Sélectionnez un fournisseur et un fichier WERKAR .xlsx (5 Mo maximum).'),
 error:t('The preview could not be verified. Select the file again. No prices saved.','Önizleme doğrulanamadı. Dosyayı yeniden seçin. Fiyat kaydedilmedi.','Vorschau nicht bestätigt. Datei erneut wählen. Keine Preise gespeichert.','Aperçu non confirmé. Sélectionnez de nouveau le fichier. Aucun prix enregistré.'),
 workbookRejected:t('Workbook rejected. Use the original template; remove formulas, macros, external links or changed column headers.','Dosya reddedildi. Orijinal şablonu kullanın; formül, makro, dış bağlantı veya değiştirilmiş başlıkları kaldırın.','Arbeitsmappe abgelehnt. Originalvorlage verwenden; Formeln, Makros, externe Verknüpfungen oder geänderte Spalten entfernen.','Classeur refusé. Utilisez le modèle d’origine ; retirez formules, macros, liens externes ou colonnes modifiées.'),
 noSuppliers:t('No eligible supplier. Add or activate a supplier first.','Uygun tedarikçi yok. Önce bir tedarikçi ekleyin veya aktife alın.','Kein geeigneter Lieferant. Zuerst einen Lieferanten hinzufügen oder aktivieren.','Aucun fournisseur éligible. Ajoutez ou activez d’abord un fournisseur.'),
 scope:t('Catalogue SKU and supplier relationship must agree. The current database has no reviewed variant/size binding, so supplied prices require review.','Katalog SKU ve tedarikçi bağlantısı eşleşmelidir. Mevcut veritabanında onaylı varyant/ölçü bağı yok; girilen fiyatlar inceleme gerektirir.','Katalog-SKU und Lieferantenbeziehung müssen übereinstimmen. Eine geprüfte Varianten-/Maßzuordnung fehlt; Preise müssen geprüft werden.','La référence catalogue et le lien fournisseur doivent correspondre. Aucun lien variante/dimension vérifié ; les prix nécessitent un examen.'),
 noPrice:t('No price','Fiyat yok','Kein Preis','Sans prix'),review:t('Review required','İnceleme gerekli','Prüfung nötig','Examen requis'),matched:t('Matched preview','Eşleşme önizlemesi','Zuordnungsvorschau','Aperçu associé'),all:t('All','Tümü','Alle','Tous'),
 total:t('Rows','Satır','Zeilen','Lignes'),date:t('Validity date checked (UTC)','Geçerlilik kontrol tarihi (UTC)','Gültigkeit geprüft (UTC)','Date de validité contrôlée (UTC)'),hash:t('File fingerprint','Dosya parmak izi','Dateiprüfsumme','Empreinte du fichier'),
 row:t('Excel row','Excel satırı','Excel-Zeile','Ligne Excel'),code:t('Product / SKU','Ürün / SKU','Produkt / SKU','Produit / SKU'),price:t('Submitted price','Bildirilen fiyat','Angegebener Preis','Prix soumis'),state:t('Status and reasons','Durum ve nedenler','Status und Gründe','État et motifs'),details:t('Submitted details','Bildirilen ayrıntılar','Übermittelte Details','Détails soumis'),manufacturer:t('Manufacturer','Üretici','Hersteller','Fabricant'),manufacturerCode:t('Manufacturer code','Üretici kodu','Herstellercode','Code fabricant'),series:t('Series / finish','Seri / yüzey','Serie / Oberfläche','Série / finition'),
 supplierRef:t('Supplier reference','Tedarikçi kodu','Lieferantenreferenz','Référence fournisseur'),variant:t('Exact variant / size','Kesin varyant / ölçü','Variante / Maß','Variante / dimensions'),unit:t('Unit','Birim','Einheit','Unité'),currency:t('Currency','Para birimi','Währung','Devise'),
 fields:{
 minimum_quantity:t('Minimum quantity','Asgari miktar','Mindestmenge','Quantité minimale'),lead_time_days:t('Lead time (days)','Termin (gün)','Lieferzeit (Tage)','Délai (jours)'),valid_from:t('Valid from','Başlangıç','Gültig ab','Valable du'),valid_until:t('Valid until','Bitiş','Gültig bis','Valable jusqu’au'),incoterm:t('Incoterm','Teslim şekli','Incoterm','Incoterm'),named_place:t('Named place','Teslim yeri','Benannter Ort','Lieu désigné'),glass_included:t('Glass included','Cam dahil','Glas enthalten','Vitrage inclus'),installation_included:t('Installation included','Montaj dahil','Montage enthalten','Pose incluse'),freight_included:t('Freight included','Nakliye dahil','Fracht enthalten','Transport inclus'),tax_included:t('Tax included','Vergi dahil','Steuer enthalten','Taxe incluse'),price_list_reference:t('Source reference','Belge referansı','Quellreferenz','Référence source'),remarks:t('Remarks','Açıklama','Bemerkungen','Remarques')
 },
 reasons:{
 PRICE_NOT_PROVIDED:t('No price entered','Fiyat girilmedi','Kein Preis eingegeben','Prix non renseigné'),
 INVALID_ROW:t('Invalid row','Geçersiz satır','Ungültige Zeile','Ligne invalide'),
 TEXT_CELL_FORMAT_REQUIRED:t('Text cell type required','Metin hücre türü gerekli','Textformat erforderlich','Format texte requis'),
 UNKNOWN_SKU:t('Unknown catalogue SKU','Bilinmeyen katalog SKU','Unbekannte Katalog-SKU','Référence catalogue inconnue'),
 CATALOGUE_IDENTITY_MISMATCH:t('Catalogue identity differs','Katalog kimliği uyuşmuyor','Katalogidentität weicht ab','Identité catalogue différente'),
 AMBIGUOUS_SUPPLIER_LINK:t('Ambiguous supplier-product link','Belirsiz tedarikçi–ürün bağı','Mehrdeutige Lieferantenzuordnung','Lien fournisseur-produit ambigu'),
 UNLINKED_SUPPLIER_PRODUCT:t('Supplier-product link missing','Tedarikçi–ürün bağı yok','Lieferanten-Produkt-Verknüpfung fehlt','Lien fournisseur-produit manquant'),
 SUPPLIER_REFERENCE_UNCONFIRMED:t('Supplier reference unconfirmed','Tedarikçi kodu doğrulanmadı','Lieferantenreferenz unbestätigt','Référence fournisseur non confirmée'),
 DUPLICATE_PRICE_ROW:t('Duplicate price row','Mükerrer fiyat satırı','Doppelte Preiszeile','Ligne de prix en double'),
 AMBIGUOUS_SUPPLIER_REFERENCE:t('Ambiguous supplier reference','Belirsiz tedarikçi kodu','Mehrdeutige Lieferantenreferenz','Référence fournisseur ambiguë'),
 VARIANT_SCOPE_UNCONFIRMED:t('Exact variant / size requires review','Kesin varyant / ölçü teyit edilmeli','Variante / Maß prüfen','Variante / dimensions à vérifier'),
 INVALID_UNIT:t('Invalid price unit','Geçersiz fiyat birimi','Ungültige Preiseinheit','Unité de prix invalide'),
 INVALID_CURRENCY:t('Invalid ISO currency','Geçersiz ISO para birimi','Ungültiger ISO-Währungscode','Devise ISO invalide'),
 INVALID_PRICE:t('Invalid or zero price','Geçersiz veya sıfır fiyat','Ungültiger oder Nullpreis','Prix invalide ou nul'),
 INVALID_MINIMUM_OR_LEAD_TIME:t('Check minimum quantity / lead time','Asgari miktar / termini kontrol edin','Mindestmenge / Lieferzeit prüfen','Vérifier quantité minimale / délai'),
 INVALID_OR_INACTIVE_VALIDITY:t('Validity absent or inactive','Geçerlilik eksik veya aktif değil','Gültigkeit fehlt oder abgelaufen','Validité manquante ou inactive'),
 DELIVERY_BASIS_REQUIRED:t('Delivery term / place missing','Teslim şekli / yeri eksik','Lieferbedingung / Ort fehlt','Incoterm / lieu manquant'),
 INCLUSION_SCOPE_REQUIRED:t('Inclusion scope missing','Dahil/hariç kapsamı eksik','Leistungsumfang fehlt','Périmètre inclus/exclus manquant'),
 SOURCE_REFERENCE_REQUIRED:t('Price list reference missing','Fiyat belgesi referansı eksik','Preislistenreferenz fehlt','Référence tarif manquante'),
 CELL_TOO_LONG:t('Cell exceeds limit','Hücre çok uzun','Zelle zu lang','Cellule trop longue'),
 WORKBOOK_CELL_REVIEW:t('Workbook cell type requires review','Excel hücresi inceleme gerektiriyor','Excel-Zelltyp prüfen','Type de cellule Excel à vérifier')
 },
 cellReasons:{
 TEXT_IDENTITY_REQUIRED:t('Text identity required (leading zeros may be lost)','Kimlik metin olmalı (baştaki sıfırlar kaybolabilir)','Textkennung erforderlich (führende Nullen können fehlen)','Identifiant texte requis (zéros initiaux possibles)'),
 AMBIGUOUS_NUMERIC_TEXT:t('Ambiguous numeric text','Belirsiz sayısal metin','Mehrdeutiger Zahlentext','Texte numérique ambigu'),
 INVALID_DATE_STORAGE:t('Invalid date','Geçersiz tarih','Ungültiges Datum','Date invalide'),
 EXCEL_PHANTOM_DAY:t('Invalid Excel date','Geçersiz Excel tarihi','Ungültiges Excel-Datum','Date Excel invalide'),
 UNSUPPORTED_CELL_TYPE:t('Unsupported cell type','Desteklenmeyen hücre türü','Nicht unterstützter Zelltyp','Type de cellule non pris en charge'),
 INVALID_NUMERIC_STORAGE:t('Invalid number','Geçersiz sayı','Ungültige Zahl','Nombre invalide'),
 NUMERIC_STORAGE_OUT_OF_RANGE:t('Number out of range','Sayı aralık dışında','Zahl außerhalb des Bereichs','Nombre hors limites')
 }
};
const n=(tag,value,parent)=>{const e=document.createElement(tag);if(value!==null)e.textContent=value;parent?.append(e);return e};
const button=(parent,txt,fn)=>{const b=n('button',txt,parent);b.type='button';b.onclick=fn;return b};
const access=()=>Boolean(window.werkarSupplierPriceAccess?.());
const host=document.querySelector('[data-operational-page="products"]'),panel=document.getElementById('panel');
if(!host||!panel)return;
const launch=button(host,L.title,open);launch.id='supplier-price-preview-launch';launch.hidden=true;
const heading=host.querySelector('h2');if(heading)heading.after(launch);
const dialog=n('dialog',null,document.body);dialog.id='supplier-price-preview-dialog';dialog.setAttribute('aria-label',L.title);
let epoch=0,controller=null,supplier,file,fileButton,fileName,status,go,filter,results,summary,cache=null;
function cancel(){epoch++;controller?.abort();controller=null;cache=null;results?.replaceChildren();summary?.replaceChildren()}
function allowed(id){return id===epoch&&dialog.open&&access()}
function sync(){launch.hidden=!access();if(!access()&&dialog.open)dialog.close()}
function clear(){cancel();dialog.replaceChildren();supplier=file=fileButton=fileName=status=go=results=summary=filter=null}
dialog.addEventListener('close',()=>{if(!dialog.open)clear()});
document.getElementById('logout')?.addEventListener('click',()=>{if(dialog.open)dialog.close();clear();sync()});
new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('werkar:price-preview-access',sync);
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=80;
function enable(){if(go)go.disabled=!(supplier?.value&&file?.files?.length===1&&file.files[0].size>0&&file.files[0].size<=5*1024*1024&&/\.xlsx$/i.test(file.files[0].name)&&access()&&!controller)}
function resetPreview(){cancel();if(status)status.textContent='';enable()}
async function open(){
 if(!access()||dialog.open)return;
 clear();const header=n('header',null,dialog);header.className='price-preview-header';n('h2',L.title,header);button(header,L.close,()=>dialog.close());
 const template=n('section',null,dialog);template.className='price-template-block';n('h3',L.templateTitle,template);n('p',L.templateHint,template);
 const templateControls=n('div',null,template);templateControls.className='price-template-controls';const brand=n('select',null,n('label',L.brand,templateControls));brand.id='supplier-price-template-brand';brand.add(new Option(L.chooseBrand,''));brand.disabled=true;
 const download=n('a',L.download,templateControls);download.id='supplier-price-template-download';download.setAttribute('aria-disabled','true');download.addEventListener('click',e=>{if(!access()||!brand.value||download.getAttribute('aria-disabled')==='true')e.preventDefault()});
 brand.onchange=()=>{if(brand.value&&access()){download.href='/api/admin/supplier_price_preview?brand='+encodeURIComponent(brand.value);download.setAttribute('aria-disabled','false')}else{download.removeAttribute('href');download.setAttribute('aria-disabled','true')}};
 n('h3',L.importTitle,dialog).className='price-import-heading';n('p',L.intro,dialog);n('p',L.scope,dialog).className='price-preview-note';
 const controls=n('div',null,dialog);controls.className='price-preview-controls';
 const sLabel=n('label',L.supplier,controls);supplier=n('select',null,sLabel);supplier.add(new Option(L.choose,''));supplier.disabled=true;
 const fileWrap=n('div',null,controls);fileWrap.className='price-file-wrap';n('label',L.file,fileWrap).htmlFor='supplier-price-input';file=n('input',null,fileWrap);file.id='supplier-price-input';file.className='price-native-file';file.type='file';file.accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';file.disabled=true;file.setAttribute('aria-label',L.file);fileButton=button(fileWrap,L.chooseFile,()=>file.click());fileButton.disabled=true;fileName=n('small',L.noFile,fileWrap);fileName.setAttribute('aria-live','polite');
 go=button(controls,L.preview,run);go.disabled=true;status=n('p',L.listLoading,dialog);status.setAttribute('role','status');
 summary=n('section',null,dialog);summary.className='price-preview-summary';const filterLabel=n('label',L.state,dialog);filterLabel.className='price-preview-filter';filter=n('select',null,filterLabel);
 for(const [key,label] of [['all',L.all],['review',L.review],['no_price',L.noPrice],['matched_preview',L.matched]])filter.add(new Option(label,key));filterLabel.hidden=true;
 results=n('div',null,dialog);results.className='price-preview-results';
 filter.onchange=renderRows;supplier.onchange=()=>{filterLabel.hidden=true;resetPreview()};file.onchange=()=>{filterLabel.hidden=true;resetPreview();fileName.textContent=file.files[0]?.name||L.noFile;if(file.files.length&&!(file.files[0].size>0&&file.files[0].size<=5*1024*1024&&/\.xlsx$/i.test(file.files[0].name)))status.textContent=L.invalid};
 dialog.showModal();const id=epoch;const own=new AbortController();controller=own;
 try{const r=await iconFetch('/api/admin/supplier_price_preview',{signal:own.signal});if(!r.ok)throw Error();const a=await r.json();if(!allowed(id))return;
  const eligible=Array.isArray(a.suppliers)?a.suppliers.filter(x=>validId(x.id)&&typeof x.name==='string'):[];for(const s of eligible)supplier.add(new Option(s.name,s.id));
  const catalogueBrands=Array.isArray(a.brands)?[...new Set(a.brands.filter(b=>typeof b==='string'&&b.length>0&&b.length<=100))]:[];
  for(const b of catalogueBrands){const count=Object.hasOwn(a.brand_counts||{},b)?a.brand_counts[b]:null;brand.add(new Option(b+(Number.isSafeInteger(count)&&count>0?' ('+count+')':''),b))}
  brand.disabled=!catalogueBrands.length;
  supplier.disabled=file.disabled=fileButton.disabled=!eligible.length;status.textContent=eligible.length?'':L.noSuppliers;
 }catch{if(allowed(id))status.textContent=L.error}finally{if(controller===own){controller=null;enable()}}
}
const iconFetch=(path,options={})=>fetch(path,{cache:'no-store',credentials:'same-origin',...options});
async function run(){
 if(!access()||go.disabled||!dialog.open)return;
 const picked=file.files[0],id=epoch,chosen=supplier.value;
 if(!picked||!validId(chosen)||picked.size>5*1024*1024||!(/\.xlsx$/i).test(picked.name)){status.textContent=L.invalid;return}
 if(controller)controller.abort();cache=null;summary.replaceChildren();results.replaceChildren();filter.parentElement.hidden=true;
 const own=new AbortController();controller=own;go.disabled=true;status.textContent=L.loading;
 try{
  const response=await iconFetch('/api/admin/supplier_price_preview?supplier_id='+encodeURIComponent(chosen),{method:'POST',body:picked,headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},signal:own.signal});
  if(!allowed(id)||controller!==own||supplier.value!==chosen)return;
  if(!response.ok){status.textContent=response.status===422?L.workbookRejected:L.error;return}
  const data=await response.json();
  if(!allowed(id)||controller!==own||supplier.value!==chosen)return;
  if(data.persisted!==false||data.supplier_id!==chosen||typeof data.source_sha256!=='string'||!(/^[a-f0-9]{64}$/).test(data.source_sha256)||!Array.isArray(data.rows)||data.rows.length>2000||!data.summary||data.summary.total!==data.rows.length)throw Error();
  if(data.rows.some(r=>!r||!Number.isSafeInteger(r.sheet_row)||!['review','no_price','matched_preview'].includes(r.status)||!r.submitted||!Array.isArray(r.reasons)||!Array.isArray(r.cell_issues)))throw Error();
  cache=data;status.textContent='';filter.parentElement.hidden=false;filter.value=data.summary.review?'review':'all';renderSummary();renderRows();
 }catch{if(allowed(id)&&controller===own)status.textContent=L.error}finally{if(controller===own){controller=null;enable()}}
}
function text(v){return typeof v==='string'?v:''}
function renderSummary(){
 summary.replaceChildren();if(!cache)return;const s=cache.summary;
 const counters=n('div',null,summary);counters.className='price-preview-counters';
 for(const [label,count] of [[L.total,s.total],[L.review,s.review],[L.noPrice,s.no_price],[L.matched,s.matched_preview]]){const item=n('div',null,counters);n('strong',String(count),item);n('span',label,item)}
 n('small',L.date+': '+text(cache.as_of),summary);n('small',L.hash+': '+cache.source_sha256,summary).className='price-preview-hash';
}
function renderRows(){
 results.replaceChildren();if(!cache)return;
 const rows=cache.rows.filter(r=>filter.value==='all'||r.status===filter.value);
 const statuses={review:L.review,no_price:L.noPrice,matched_preview:L.matched};
 for(const r of rows){
  const x=r.submitted,card=n('article',null,results);card.className='price-preview-card';card.dataset.status=r.status;
  const head=n('div',null,card);head.className='price-preview-card-head';
  n('strong',L.row+' '+r.sheet_row+' | '+text(x.werkar_sku),head);n('span',statuses[r.status],head);
  n('p',[text(x.manufacturer),text(x.manufacturer_code),text(x.series_finish)].filter(Boolean).join(' / '),card);
  n('p',L.price+': '+(text(x.net_unit_price)?text(x.net_unit_price)+' '+text(x.currency)+' / '+text(x.unit):'—'),card).className='price-preview-price';
  const reasons=n('ul',null,card);for(const code of r.reasons)n('li',L.reasons[code]||L.error,reasons);
  for(const issue of r.cell_issues)n('li',(L.fields[issue.field]||{supplier_reference:L.supplierRef,variant_size:L.variant,net_unit_price:L.price,werkar_sku:L.code,manufacturer_code:L.manufacturerCode,series_finish:L.series,manufacturer:L.manufacturer,currency:L.currency,unit:L.unit}[issue.field]||L.details)+': '+(L.cellReasons[issue.reason]||L.error),reasons);
  const more=n('details',null,card);n('summary',L.details,more);const dl=n('dl',null,more);
  for(const [key,label] of Object.entries({supplier_reference:L.supplierRef,variant_size:L.variant,unit:L.unit,currency:L.currency,...L.fields})){n('dt',label,dl);n('dd',text(x[key])||'—',dl)}
 }
}
sync();
})();
