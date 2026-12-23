(()=> {
const core=window.werkarFieldSurvey, context=window.werkarFieldSurveyContext;
if(!core||!context)return;
const lang=window.werkarRequestedLanguage||'en';
function dictionary(language){const t=(en,tr,de,fr)=>({en,tr,de,fr}[language]||en);return {
 title:t('Site survey & RFQ','Saha ölçümü ve teklif talebi','Aufmaß und Angebotsanfrage','Relevé et demande de devis'),
 add:t('Add position','Poz ekle','Position hinzufügen','Ajouter une position'),edit:t('Edit','Düzenle','Bearbeiten','Modifier'),remove:t('Remove','Kaldır','Entfernen','Supprimer'),
 close:t('Close','Kapat','Schließen','Fermer'),save:t('Save position','Pozu kaydet','Position speichern','Enregistrer la position'),
 download:t('Export private draft','Özel taslağı indir','Privaten Entwurf exportieren','Exporter le brouillon privé'),
 upload:t('Import draft for this project','Bu projenin taslağını yükle','Entwurf für dieses Projekt importieren','Importer le brouillon de ce projet'),
 print:t('Print / PDF supplier RFQ','Üretici teklif talebi PDF / yazdır','Lieferantenanfrage als PDF / Drucken','Demande de devis PDF / Imprimer'),
 warning:t('Survey dimensions only. Manufacturer must confirm final fabrication dimensions, glass, hardware and suitability. Not a purchase order or production drawing.','Saha/öneri ölçüleridir. Nihai imalat ölçüsü, cam, donanım ve uygunluğu üretici teyit etmelidir. Sipariş veya imalat çizimi değildir.','Nur Aufmaß/Vorschlagsmaße. Fertigungsmaße, Glas, Beschläge und Eignung vom Hersteller bestätigen lassen. Keine Bestellung oder Fertigungszeichnung.','Mesures de relevé/proposées. Le fabricant doit confirmer les cotes de fabrication, le vitrage, la quincaillerie et l’aptitude. Ni commande ni plan de fabrication.'),
 local:t('Draft stays in this session; export before closing the page. No supplier message is sent.','Taslak bu oturumda kalır; sayfayı kapatmadan önce indirin. Tedarikçiye mesaj gönderilmez.','Entwurf bleibt in dieser Sitzung; vor dem Schließen exportieren. Keine Nachricht an Lieferanten.','Brouillon limité à cette session ; exporter avant de fermer la page. Aucun message envoyé.'),
 invalid:t('Check the required fields; position codes must be unique.','Zorunlu alanları kontrol edin; poz kodları benzersiz olmalı.','Pflichtfelder prüfen; Positionen müssen eindeutig sein.','Vérifier les champs requis ; les codes doivent être uniques.'),
 badImport:t('Invalid draft or different project. No data was changed.','Geçersiz taslak veya farklı proje. Veri değiştirilmedi.','Ungültiger Entwurf oder anderes Projekt. Keine Daten geändert.','Brouillon invalide ou autre projet. Aucune donnée modifiée.'),
 confirm:t('Replace this project’s unsaved draft?','Bu projenin kaydedilmemiş taslağı değiştirilsin mi?','Ungespeicherten Entwurf dieses Projekts ersetzen?','Remplacer le brouillon non enregistré de ce projet ?'),
 view:t('Schematic exterior view; opening arrows are indicative.','Şematik dış görünüş; açılım işaretleri temsilidir.','Schematische Außenansicht; Öffnungszeichen indikativ.','Vue extérieure schématique ; symboles indicatifs.'),
 missing:t('No positions yet.','Henüz poz yok.','Noch keine Positionen.','Aucune position.'),
 category:t('Product type','Ürün grubu','Produktgruppe','Type de produit'),
 measurementTitle:t('1. Dimensions and quantity','1. Ölçüler ve adet','1. Maße und Stückzahl','1. Dimensions et quantité'),
 systemTitle:t('2. Window / door system','2. Pencere / kapı sistemi','2. Fenster-/Türsystem','2. Système de fenêtre / porte'),
 positionTitle:t('3. Position and quotation details','3. Poz ve teklif bilgileri','3. Position und Angebotsangaben','3. Position et détails du devis'),
 widthHint:t('Left to right','Soldan sağa','Von links nach rechts','De gauche à droite'),
 heightHint:t('Bottom to top','Alttan üste','Von unten nach oben','De bas en haut'),
 quantityHint:t('Number of identical units, not a dimension.','Aynı ölçüdeki ürün sayısıdır; ölçü değildir.','Anzahl gleicher Elemente, kein Maß.','Nombre d’éléments identiques, pas une dimension.'),
 metricHint:t('Enter a number in the selected unit.','Seçilen birimde sayı girin.','Zahl in der gewählten Einheit eingeben.','Saisissez un nombre dans l’unité choisie.'),
 inchHint:t('Example: 60 1/8 or 60.125 (inches).','Örnek: 60 1/8 veya 60,125 (inç).','Beispiel: 60 1/8 oder 60,125 (Zoll).','Exemple : 60 1/8 ou 60,125 (pouces).'),
 previewTitle:t('Live schematic preview','Anlık şematik çizim','Live-Schema','Aperçu schématique en direct'),
 previewJump:t('View updated drawing','Güncel çizimi göster','Aktualisierte Zeichnung ansehen','Afficher le dessin actualisé'),
 systemJump:t('Choose system','Sistem seç','System wählen','Choisir un système'),
 previewEmpty:t('Enter width and height to see the drawing.','En ve boyu girin; çizim burada kendiliğinden oluşur.','Breite und Höhe eingeben, um die Zeichnung zu sehen.','Saisissez largeur et hauteur pour afficher le dessin.'),
 previewInvalid:t('Check dimensions: use 50–15,000 mm or the equivalent in the selected unit.','Ölçüleri kontrol edin: 50–15.000 mm veya seçili birimde karşılığı.','Maße prüfen: 50–15.000 mm oder das Äquivalent in der gewählten Einheit.','Vérifiez les mesures : 50–15 000 mm ou l’équivalent dans l’unité choisie.'),
 catalogueSystem:t('Manufacturer catalogue system (optional)','Üretici katalog sistemi (isteğe bağlı)','Herstellerkatalogsystem (optional)','Système du catalogue fabricant (facultatif)'),
 chooseSystem:t('Choose a catalogue system / enter manually','Katalogdan sistem seçin / elle girin','Katalogsystem wählen / manuell eingeben','Choisir un système catalogue / saisir manuellement'),
 systemNote:t('Catalogue candidates only; manufacturer must confirm opening, size and compatibility.','Katalogdaki aday sistemlerdir; açılım, ölçü ve uygunluk üretici tarafından teyit edilmelidir.','Katalogvorschläge; Öffnung, Maße und Eignung durch Hersteller bestätigen.','Systèmes candidats du catalogue ; ouverture, dimensions et compatibilité à confirmer par le fabricant.'),
 systemMismatch:t('The entered series is not in the current filtered list. Verify it or select another.','Girilen seri mevcut filtrede bulunmuyor. Teyit edin veya başka sistem seçin.','Die eingegebene Serie ist nicht in der aktuellen Liste. Prüfen oder andere wählen.','La série saisie ne figure pas dans la liste filtrée. Vérifiez-la ou choisissez-en une autre.'),
 noSystem:t('No matching catalogue system; enter a preference or leave blank.','Bu filtrede katalog sistemi yok; tercihinizi yazın veya boş bırakın.','Kein passendes Katalogsystem; Wunsch angeben oder freilassen.','Aucun système catalogue correspondant ; saisissez une préférence ou laissez vide.'),
 language:t('Output language','Çıktı dili','Ausgabesprache','Langue du document'),
 outputUnit:t('Output primary unit','Çıktının ana ölçü birimi','Hauptmaßeinheit','Unité principale du document'),
 sourceUnit:t('Original field unit','Sahada girilen birim','Originale Aufmaßeinheit','Unité originale du relevé'),
 alt:t('Equivalent','Karşılığı','Entspricht','Équivalent'),
 measureNote:t('Field dimensions were recorded as indicated. Final manufacturing dimensions must be verified by the supplier before order.','Ölçüler belirtildiği şekilde saha kaydına alınmıştır. Nihai imalat ölçüleri siparişten önce üretici tarafından doğrulanmalıdır.','Aufmaß wie angegeben erfasst. Endgültige Fertigungsmaße vor Bestellung durch den Lieferanten bestätigen lassen.','Les mesures ont été relevées comme indiqué. Le fabricant doit valider les cotes de fabrication avant commande.'),
 convertAsk:t('Convert current measurements to the selected unit? Cancel keeps the old unit.','Girilen ölçüler seçilen birime çevrilsin mi? İptal eski birimi korur.','Maße in die gewählte Einheit umrechnen? Abbrechen behält die alte Einheit.','Convertir les mesures dans cette unité ? Annuler conserve l’ancienne unité.'),
 originalNote:t('Free-text descriptions remain in their original language.','Serbest metin ve saha notları özgün dilinde kalır.','Freitext bleibt in der Originalsprache.','Les textes libres restent dans leur langue originale.'),
 rfqCreate:t('Create private RFQ snapshot','Özel RFQ kaydı oluştur','Private RFQ-Fassung erstellen','Créer un instantané RFQ privé'),
 rfqList:t('List saved RFQs','Kayıtlı RFQ belgeleri','Gespeicherte RFQs anzeigen','Lister les RFQ enregistrées'),
 rfqPrint:t('Print saved RFQ','Kayıtlı RFQ yazdır','Gespeicherte RFQ drucken','Imprimer la RFQ enregistrée'),
 rfqSource:t('Source survey revision','Kaynak saha revizyonu','Aufmaß-Quellrevision','Révision du relevé source'),
 rfqUnsaved:t('Load or save the survey revision before creating an RFQ; unsaved changes cannot be included.','RFQ oluşturmadan önce saha revizyonunu yükleyin veya kaydedin; kaydedilmemiş değişiklikler dahil edilmez.','Aufmaß vor RFQ-Erstellung laden oder speichern; ungespeicherte Änderungen ausgeschlossen.','Charger ou enregistrer le relevé avant la RFQ ; modifications non enregistrées exclues.'),
 rfqReady:t('Private RFQ saved, not sent','Özel RFQ kaydedildi, gönderilmedi','Private RFQ gespeichert, nicht gesendet','RFQ privée enregistrée, non envoyée'),
 rfqDraft:t('UNSAVED DRAFT / NOT AN ISSUED RFQ','KAYDEDİLMEMİŞ TASLAK / RESMİ RFQ DEĞİL','ENTWURF / KEINE FREIGEGEBENE RFQ','BROUILLON / RFQ NON ÉMISE'),
 serverTitle:t('Private project revisions','Özel proje revizyonları','Private Projektrevisionen','Révisions privées du projet'),
 serverLoad:t('Load latest revision','Son revizyonu yükle','Neueste Revision laden','Charger la dernière révision'),
 serverLoadHistorical:t('Load selected revision','Seçili revizyonu yükle','Gewählte Revision laden','Charger la révision sélectionnée'),
 serverSave:t('Save new revision','Yeni revizyon kaydet','Neue Revision speichern','Enregistrer une nouvelle révision'),
 serverRestore:t('Use historical revision as new draft','Eski revizyonu yeni taslak olarak kullan','Alte Revision als neuen Entwurf verwenden','Utiliser la révision ancienne comme nouveau brouillon'),
 serverIntro:t('Load the latest revision before saving. Export unsaved work before replacing it.','Kaydetmeden önce son revizyonu yükleyin. Değiştirmeden önce kaydedilmemiş çalışmayı dışa aktarın.','Vor dem Speichern neueste Revision laden. Ungespeicherte Arbeit vor dem Ersetzen exportieren.','Charger la dernière révision avant enregistrement. Exporter le travail non enregistré avant remplacement.'),
 serverBusy:t('Working…','İşleniyor…','Wird bearbeitet…','Traitement…'),
 serverReady:t('Loaded revision','Yüklenen revizyon','Geladene Revision','Révision chargée'),
 serverSaved:t('Saved revision','Kaydedilen revizyon','Gespeicherte Revision','Révision enregistrée'),
 serverHistory:t('Revision history','Revizyon geçmişi','Revisionsverlauf','Historique des révisions'),
 serverHistorical:t('Historical revision; saving requires an explicit restore as a new draft.','Eski revizyon; kaydetmek için açıkça yeni taslak olarak kullanın.','Historische Revision; zum Speichern ausdrücklich als neuen Entwurf übernehmen.','Révision ancienne ; pour enregistrer, utiliser explicitement comme nouveau brouillon.'),
 serverRestoreConfirm:t('Use these positions as a new revision? Existing revisions will remain unchanged.','Bu pozlar yeni revizyon olarak kullanılsın mı? Önceki revizyonlar değişmez.','Diese Positionen als neue Revision verwenden? Bestehende Revisionen bleiben unverändert.','Utiliser ces positions dans une nouvelle révision ? Les révisions existantes restent inchangées.'),
 serverConflict:t('Revision changed or project is not writable. Local draft is preserved. Export it, then load the latest revision before saving again.','Revizyon değişti veya proje yazmaya kapalı. Yerel taslak korundu. Dışa aktarın, tekrar kaydetmeden önce son revizyonu yükleyin.','Revision geändert oder Projekt nicht beschreibbar. Lokaler Entwurf bleibt erhalten. Exportieren, dann neueste Revision laden.','Révision modifiée ou projet non modifiable. Brouillon local conservé. Exporter, puis charger la dernière révision avant enregistrement.'),
 serverError:t('Request could not be verified. Local draft is preserved; reload the latest revision.','İstek doğrulanamadı. Yerel taslak korundu; son revizyonu yeniden yükleyin.','Anfrage nicht bestätigt. Lokaler Entwurf bleibt erhalten; neueste Revision erneut laden.','Requête non confirmée. Brouillon local conservé ; recharger la dernière révision.'),
 serverFinish:t('Save or discard the position being edited before saving a revision.','Revizyonu kaydetmeden önce düzenlenen pozu kaydedin veya iptal edin.','Bearbeitete Position vor dem Speichern einer Revision speichern oder verwerfen.','Enregistrer ou annuler la position en cours avant de sauvegarder une révision.'),
 revision:t('Draft revision','Taslak revizyonu','Entwurfsrevision','Révision du brouillon'),
 labels:[t('Position','Poz','Position','Position'),t('Location','Mahal','Ort','Emplacement'),t('Unit','Birim','Einheit','Unité'),t('Width','En (genişlik)','Breite','Largeur'),t('Height','Boy (yükseklik)','Höhe','Hauteur'),t('Quantity','Adet (ürün sayısı)','Stückzahl','Quantité (éléments)'),t('Measurement basis','Ölçü türü','Maßgrundlage','Type de mesure'),t('Opening type','Açılım','Öffnung','Ouverture'),t('Material','Malzeme','Material','Matériau'),t('Preferred brand / series','Tercih edilen marka / seri','Bevorzugte Marke / Serie','Marque / série souhaitée'),t('Requested glazing','İstenen cam','Gewünschte Verglasung','Vitrage souhaité'),t('Finish / colour','Yüzey / renk','Oberfläche / Farbe','Finition / couleur'),t('Hardware','Donanım','Beschläge','Quincaillerie'),t('Quotation scope','Teklif kapsamı','Angebotsumfang','Périmètre du devis'),t('Site notes','Saha notları','Baustellennotizen','Notes de chantier'),t('Glass material','Cam malzemesi','Glasmaterial','Fourniture du vitrage'),t('Factory glazing','Fabrikada cam takma','Werksverglasung','Vitrage en usine'),t('Site installation','Saha montajı','Montage vor Ort','Pose sur chantier'),t('Freight','Nakliye','Fracht','Transport')],
 values:{
  window:t('Window','Pencere','Fenster','Fenêtre'),door:t('Door','Kapı','Tür','Porte'),sliding:t('Sliding system','Sürme sistem','Schiebesystem','Système coulissant'),
  request:t('Ask supplier to state separately','Üretici ayrı belirtsin','Gesondert ausweisen','À préciser séparément'),include:t('Request included','Dahil istensin','Inklusive anfragen','Inclure'),exclude:t('Request excluded','Hariç istensin','Exklusive anfragen','Exclure'),
  fixed:t('Fixed','Sabit','Fest','Fixe'),
  'casement-left':t('Side hung – left','Yan açılır – sol','Drehflügel links','Battant gauche'),
  'casement-right':t('Side hung – right','Yan açılır – sağ','Drehflügel rechts','Battant droit'),
  'tilt-turn-left':t('Tilt & turn – left','Çift açılım – sol','Drehkipp links','Oscillo-battant gauche'),
  'tilt-turn-right':t('Tilt & turn – right','Çift açılım – sağ','Drehkipp rechts','Oscillo-battant droit'),
  awning:t('Top hung','Üstten açılır','Oben angeschlagen','À soufflet haut'),
  'sliding-left':t('Sliding – left panel','Sürme – sol kanat','Schieben – linker Flügel','Coulissant – vantail gauche'),
  'sliding-right':t('Sliding – right panel','Sürme – sağ kanat','Schieben – rechter Flügel','Coulissant – vantail droit'),
  opening:t('Measured opening','Sahada ölçülen açıklık','Gemessene Öffnung','Baie mesurée'),
  'proposed-frame':t('Proposed frame (not approved)','Önerilen kasa (onaysız)','Vorgeschlagener Rahmen (unbestätigt)','Cadre proposé (non validé)'),
  pvc:'PVC',aluminium:t('Aluminium','Alüminyum','Aluminium','Aluminium'),undecided:t('To be confirmed','Teyit edilecek','Zu bestätigen','À confirmer'),
  supply:t('Supply only','Sadece ürün','Nur Lieferung','Fourniture seule'),
  installed:t('Supply and installation','Ürün ve montaj','Lieferung und Montage','Fourniture et pose'),
  both:t('Quote both separately','İkisini ayrı fiyatlandır','Beide separat anbieten','Chiffrer séparément')
 }
};}
const L=dictionary(lang);
const keys=['pos','zone','unit','width','height','qty','basis','type','material','series','glass','finish','hardware','scope','notes','glassSupply','factoryGlazing','siteInstallation','freight'];
const opts={category:core.categories,unit:core.units,basis:core.bases,type:core.types,material:core.materials,scope:core.scopes,glassSupply:core.quoteFlags,factoryGlazing:core.quoteFlags,siteInstallation:core.quoteFlags,freight:core.quoteFlags};
const node=(tag,txt,host)=>{const e=document.createElement(tag);if(txt!==null)e.textContent=txt;if(host)host.append(e);return e};
const icon=(el,name)=>window.werkarIcon?.(el,name)||el;
const button=(txt,host,fn)=>{const b=node('button',txt,host);b.type='button';b.onclick=fn;return icon(b,txt===L.add?'plus':txt===L.edit?'edit':txt===L.serverSave?'save':[L.serverLoadHistorical,L.serverLoad,L.serverRestore,L.rfqList].includes(txt)?'history':[L.print,L.rfqPrint].includes(txt)?'print':txt===L.rfqCreate?'document':null)};
const host=document.getElementById('project-summary');if(!host)return;
const open=button(L.title,host,launch);open.id='field-survey-launch';open.hidden=true;
const dialog=node('dialog',null,document.body);dialog.id='field-survey-dialog';dialog.setAttribute('aria-label',L.title);
const printHost=node('article',null,document.body);printHost.id='field-survey-print';printHost.hidden=true;
const drafts=new Map();let generation=0,request=null,server=null,formDirty=false;let selected=null,editing=-1,form,feedback,list,stats,lastInputUnit,outputLanguage,outputUnit,altMeasure,measureDiagram,revision,systemPicker,systemHelp,dimensionLabels,unitHint;
const getRows=()=>drafts.get(selected)||[];
function active(){return context()||null}
function allowed(){const p=active();return p&&p.id===selected}
function cancelRequest(){generation++;request?.abort();request=null;server=null}
function serverAllowed(){return Boolean(allowed()&&dialog.open&&window.werkarFieldSurveyAccess?.())}
function sync(){open.hidden=!active();if(dialog.open&&!allowed()){cancelRequest();dialog.close()}else if(dialog.open&&server&&!serverAllowed()){cancelRequest();dialog.close()}}
document.addEventListener('werkar:active-project',sync);
document.getElementById('logout')?.addEventListener('click',()=>{cancelRequest();drafts.clear();selected=null;dialog.close();printHost.replaceChildren();sync()});
new MutationObserver(sync).observe(document.getElementById('panel'),{attributes:true,attributeFilter:['hidden']});
dialog.addEventListener('close',()=>{if(dialog.open)return;cancelRequest();selected=null;dialog.replaceChildren();printHost.replaceChildren()});
function svg(row,host,output=null,labels=L,outputLang=lang){
 const ns='http://www.w3.org/2000/svg',d=core.diagram(row,output,v=>new Intl.NumberFormat(outputLang,{maximumFractionDigits:4}).format(v)),e=document.createElementNS(ns,'svg');e.setAttribute('viewBox','0 0 250 180');e.setAttribute('role','img');e.setAttribute('aria-label',labels.view);host.append(e);
 function shape(name,attrs,txt){const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt)n.textContent=txt;e.append(n)}
 for(const [kind,a,b,c,end] of d.lines)shape(kind,kind==='rect'?{x:a,y:b,width:c,height:end,fill:'#d9e8f0',stroke:'#152b39','stroke-width':2}:{x1:a,y1:b,x2:c,y2:end,stroke:'#152b39','stroke-width':1.5});
 shape('text',{x:125,y:162,'text-anchor':'middle','font-size':12},d.width);
 shape('text',{x:d.x+d.w+12,y:d.y+d.h/2,'font-size':10,transform:'rotate(-90 '+(d.x+d.w+12)+' '+(d.y+d.h/2)+')','text-anchor':'middle'},d.height);
}
function launch(){
 const p=active();if(!p)return;cancelRequest();selected=p.id;editing=-1;dialog.replaceChildren();
 const header=node('div',null,dialog);header.className='survey-header';node('h2',L.title,header);button(L.close,header,()=>dialog.close());node('p',p.code+' · '+p.name,dialog);
 form=node('form',null,dialog);form.id='field-survey-form';
 // Keep every stored survey field and its schema; only the input layout changes.
 const measurements=node('fieldset',null,form);measurements.className='survey-measurement-fields';node('legend',L.measurementTitle,measurements);
 const system=node('fieldset',null,form);system.className='survey-system-fields';node('legend',L.systemTitle,system);
 const preview=node('div',null,form);form.insertBefore(preview,system);preview.className='survey-live-preview';const previewHead=node('div',null,preview);previewHead.className='survey-preview-head';node('h3',L.previewTitle,previewHead);button(L.systemJump,previewHead,()=>system.scrollIntoView({block:'start'})).className='survey-preview-jump';altMeasure=node('p','',preview);altMeasure.setAttribute('aria-live','polite');measureDiagram=node('div',null,preview);node('p',L.warning,preview).className='survey-note';
 const details=node('fieldset',null,form);details.className='survey-position-fields';node('legend',L.positionTitle,details);
 const category=node('select',null,node('label',L.category,system));category.name='category';for(const v of core.categories)category.add(new Option(L.values[v],v));
 const labelFor=key=>L.labels[keys.indexOf(key)];
 const order=['unit','width','height','qty','basis','material','type','series','pos','zone','glass','finish','hardware','scope','notes','glassSupply','factoryGlazing','siteInstallation','freight'];
 dimensionLabels={};
 for(const key of order){
  const region=['unit','width','height','qty','basis'].includes(key)?measurements:['material','type','series'].includes(key)?system:details;
  if(key==='series'){
   const wrap=node('label',L.catalogueSystem,region);wrap.className='survey-system-choice';systemPicker=node('select',null,wrap);systemPicker.id='field-survey-system-picker';
   systemHelp=node('small',L.systemNote,wrap);systemHelp.id='field-survey-system-hint';systemPicker.setAttribute('aria-describedby',systemHelp.id);
  }
  const label=node('label',null,region),caption=node('span',labelFor(key),label),el=node(opts[key]?'select':key==='notes'?'textarea':'input',null,label);label.dataset.surveyField=key;el.name=key;
  if(opts[key])for(const v of opts[key])el.add(new Option(L.values[v]||v,v));
  else if(['width','height','qty'].includes(key)){
   el.type=key==='qty'?'number':'text';if(key==='qty'){el.step='1';el.min='1';el.max='999';el.inputMode='numeric';node('small',L.quantityHint,label)}
   else{el.maxLength=40;el.autocomplete='off';label.classList.add('survey-dimension');dimensionLabels[key]=caption;node('small',key==='width'?L.widthHint:L.heightHint,label)}
   el.required=true;
  }else {el.maxLength=key==='pos'?30:key==='notes'?500:160;if(key==='pos')el.required=true;}
  if(key==='unit'){unitHint=node('small',L.metricHint,label);unitHint.id='field-survey-unit-hint'}
  if(key==='width'||key==='height')el.setAttribute('aria-describedby','field-survey-unit-hint');
 }
 function onSystemChange(){if(systemPicker.value){form.elements.series.value=systemPicker.value;const match=systemCandidates().find(item=>item.name===systemPicker.value);if(match&&form.elements.material.value==='undecided')form.elements.material.value=match.material;formDirty=true;refreshSystemPicker();updateMeasure()}}
 systemPicker.addEventListener('change',onSystemChange);
 const jump=button(L.previewJump,system,()=>preview.scrollIntoView({block:'nearest'}));jump.className='survey-preview-jump';
 form.addEventListener('input',e=>{if(e.target===systemPicker)return;formDirty=true;if(e.target.name==='unit')return;if(['category','material','type','series'].includes(e.target.name))refreshSystemPicker();updateMeasure()});
 for(const key of ['category','material','type'])form.elements[key].addEventListener('change',()=>{formDirty=true;refreshSystemPicker();updateMeasure()});
 form.elements.unit.addEventListener('change',()=>{const next=form.elements.unit.value;const fields=['width','height'].filter(k=>form.elements[k].value.trim());if(fields.length&&lastInputUnit!==next){if(!window.confirm(L.convertAsk)){form.elements.unit.value=lastInputUnit;updateMeasure();return}try{const values=fields.map(k=>[k,core.convert(form.elements[k].value,lastInputUnit,next)]);for(const [k,v] of values)form.elements[k].value=String(Number(v.toFixed(8)))}catch{form.elements.unit.value=lastInputUnit;feedback.textContent=L.invalid;updateMeasure();return}}lastInputUnit=next;updateMeasure()});
 const submit=node('button',L.save,form);submit.type='submit';icon(submit,'save');
 form.onsubmit=e=>{e.preventDefault();if(!allowed()||request)return;try{const rows=getRows().slice(),r=core.normalize(Object.fromEntries(new FormData(form)));if(editing<0)rows.push(r);else rows[editing]=r;drafts.set(selected,core.normalizeRows(rows));reset();render();feedback.textContent=''}catch{feedback.textContent=L.invalid}};
 feedback=node('p','',dialog);feedback.setAttribute('role','status');stats=node('p','',dialog);list=node('div',null,dialog);list.className='survey-list';
 node('p',L.local,dialog);const tools=node('div',null,dialog);tools.className='survey-actions';
 outputLanguage=node('select',null,node('label',L.language,tools));for(const [v,n] of [['tr','Türkçe'],['en','English'],['de','Deutsch'],['fr','Français']])outputLanguage.add(new Option(n,v));outputLanguage.value=lang;outputLanguage.id='field-survey-output-language';
 outputUnit=node('select',null,node('label',L.outputUnit,tools));for(const [v,n] of [['original',L.sourceUnit],['in','in'],['cm','cm'],['mm','mm']])outputUnit.add(new Option(n,v));
 outputUnit.id='field-survey-output-unit';revision=node('input',null,node('label',L.revision,tools));revision.value='R0';revision.maxLength=24;
 button(L.add,tools,reset);
 button(L.download,tools,()=>{if(!allowed())return;const url=URL.createObjectURL(new Blob([JSON.stringify(core.exportDraft(selected,getRows()),null,2)],{type:'application/json'}));const a=node('a',null,document.body);a.href=url;a.download='WERKAR-RFQ-draft.json';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 const file=node('input',null,node('label',L.upload,tools));file.type='file';file.accept='application/json,.json';file.onchange=async()=>{const id=selected,epoch=generation;try{const f=file.files[0];if(!f||f.size>300000)return;const data=JSON.parse(await f.text());if(!allowed()||!dialog.open||request||selected!==id||generation!==epoch)return;const rows=core.importDraft(data,id);if((drafts.has(id)||formDirty)&&!window.confirm(L.confirm))return;drafts.set(id,rows);reset();render();feedback.textContent=''}catch{if(dialog.open&&selected===id&&generation===epoch)feedback.textContent=L.badImport}finally{file.value=''}};
 button(L.print,tools,()=>print());reset();render();dialog.showModal();
 if(window.werkarFieldSurveyAccess?.())buildServer();

}
function buildServer(){
 const box=node('section',null,dialog);box.id='field-survey-server';node('h3',L.serverTitle,box);
 const actions=node('div',null,box);actions.className='survey-actions';
 const latest=button(L.serverLoad,actions,()=>loadRevision(null));latest.id='field-survey-load-latest';
 const history=node('select',null,icon(node('label',L.serverHistory,actions),'history'));history.id='field-survey-history';
 const load=button(L.serverLoadHistorical,actions,()=>loadRevision(Number(history.value)));load.id='field-survey-load-revision';
 const restore=button(L.serverRestore,actions,()=>{if(!serverAllowed()||request||!server.historical||!window.confirm(L.serverRestoreConfirm))return;server.historical=false;server.saved=null;server.status.textContent=L.serverReady+' '+server.head;refreshServer()});restore.id='field-survey-restore';
 const save=button(L.serverSave,actions,saveRevision);save.id='field-survey-save-revision';
 const status=node('p',L.serverIntro,box);status.id='field-survey-server-status';status.setAttribute('aria-live','polite');
 server={box,latest,history,load,restore,save,status,head:null,historical:false,saved:null};
 if(window.werkarFieldRfqAccess?.())buildRfq(actions);
 refreshServer();
}
function buildRfq(actions){
 const create=button(L.rfqCreate,actions,createRfq);create.id='field-rfq-create';
 const list=button(L.rfqList,actions,listRfq);list.id='field-rfq-list';
 const select=node('select',null,node('label',L.rfqList,actions));select.id='field-rfq-history';
 const printButton=button(L.rfqPrint,actions,readRfq);printButton.id='field-rfq-print';
 server.rfq={create,list,select,printButton};
}
function readyRfq(){return serverAllowed()&&window.werkarFieldRfqAccess?.()&&!request}
async function rfqRequest(ticket,method,data,id){
 const q=new URLSearchParams({project_id:ticket.id});if(id)q.set('snapshot_id',id);
 const r=await fetch('/api/admin/field_rfq?'+q,{method,credentials:'same-origin',cache:'no-store',signal:ticket.controller.signal,headers:{'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error('RFQ');return r.json();
}
function packet(data,ticket){const p=data.snapshot;if(!p||p.projectId!==ticket.id||p.schema!=='werkar-rfq-v1'||!p.id||!/^[a-f0-9]{64}$/.test(data.sha256)||!['tr','en','de','fr'].includes(p.language)||!['original','in','cm','mm'].includes(p.unit)||!Number.isSafeInteger(p.surveyRevision)||p.surveyRevision<1)throw Error('packet');core.normalizeRows(p.rows);return p}
async function createRfq(){
 if(!readyRfq())return;
 const saved=server.saved;
 if(!saved||saved.revision<1||formDirty||saved.rows!==JSON.stringify(core.exportDraft(selected,getRows()).rows)||!getRows().length){server.status.textContent=L.rfqUnsaved;return}
 const body={projectId:selected,surveyRevision:saved.revision,language:outputLanguage.value,unit:outputUnit.value};
 const ticket=beginRequest();if(!ticket)return;
 try{const data=await rfqRequest(ticket,'POST',body);if(!current(ticket)||!window.werkarFieldRfqAccess?.())return;const p=packet(data,ticket);if(p.surveyRevision!==body.surveyRevision||p.language!==body.language||p.unit!==body.unit)throw Error('packet');server.rfq.select.add(new Option('R'+p.surveyRevision+' · '+p.id,p.id));server.rfq.select.value=p.id;server.status.textContent=L.rfqReady+' · '+p.id;print(p)}catch{if(current(ticket))server.status.textContent=L.serverError}finally{finish(ticket)}
}
async function listRfq(){
 if(!readyRfq())return;const ticket=beginRequest();if(!ticket)return;
 try{const data=await rfqRequest(ticket,'GET');if(!current(ticket)||!window.werkarFieldRfqAccess?.())return;if(data.projectId!==ticket.id||!Array.isArray(data.items))throw Error('list');server.rfq.select.replaceChildren();for(const p of data.items)server.rfq.select.add(new Option('R'+p.survey_revision+' · '+p.created_at+' · '+p.id,p.id));server.status.textContent=L.rfqList}catch{if(current(ticket))server.status.textContent=L.serverError}finally{finish(ticket)}
}
async function readRfq(){
 if(!readyRfq()||!server.rfq.select.value)return;const id=server.rfq.select.value,ticket=beginRequest();if(!ticket)return;
 try{const data=await rfqRequest(ticket,'GET',null,id);if(!current(ticket)||!window.werkarFieldRfqAccess?.())return;const p=packet(data,ticket);if(p.id!==id)throw Error('packet');server.status.textContent=L.rfqReady+' · '+p.id;print(p)}catch{if(current(ticket))server.status.textContent=L.serverError}finally{finish(ticket)}
}
function refreshServer(){
 if(!server)return;
 const busy=Boolean(request);if(server.rfq){for(const el of Object.values(server.rfq))el.disabled=busy;server.rfq.printButton.disabled=busy||!server.rfq.select.options.length;server.rfq.select.disabled=server.rfq.printButton.disabled}server.latest.disabled=busy;server.history.disabled=busy||!server.history.options.length;server.load.disabled=server.history.disabled;
 server.restore.hidden=!server.historical;server.restore.disabled=busy;server.save.disabled=busy||server.head===null||server.historical;
 // Lock positions while a request is unresolved; close and private export remain usable.
 for(const el of form.elements)el.disabled=busy;
 for(const el of list.querySelectorAll('button'))el.disabled=busy;
 for(const el of dialog.querySelectorAll('.survey-actions input[type=file]'))el.disabled=busy;
 for(const el of dialog.querySelectorAll('.survey-actions > button'))if(el.textContent===L.add)el.disabled=busy;
}
function beginRequest(){
 if(!serverAllowed()||request)return null;
 const ticket={id:selected,epoch:++generation,controller:new AbortController()};
 request=ticket.controller;server.status.textContent=L.serverBusy;refreshServer();return ticket;
}
function current(ticket){return serverAllowed()&&selected===ticket.id&&generation===ticket.epoch&&request===ticket.controller}
function finish(ticket){if(current(ticket)){request=null;refreshServer()}}
function url(ticket,revision){const params=new URLSearchParams({project_id:ticket.id});if(revision!==null)params.set('revision',String(revision));return '/api/admin/field_survey?'+params}
async function requestData(ticket,method,revision,body){
 const response=await fetch(url(ticket,revision),{method,credentials:'same-origin',cache:'no-store',signal:ticket.controller.signal,headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 if(response.status===409)throw Object.assign(Error('conflict'),{conflict:true});
 if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('response');
 const data=await response.json();
 if(!data||data.projectId!==ticket.id||!Number.isSafeInteger(data.revision)||data.revision<0)throw Error('revision');
 return data;
}
function showHistory(history,chosen){
 if(!Array.isArray(history)||history.some(h=>!Number.isSafeInteger(h.revision)||h.revision<1))throw Error('history');
 server.history.replaceChildren();
 for(const h of history){const date=typeof h.created_at==='string'?h.created_at:'';server.history.add(new Option('R'+h.revision+(date?' · '+date:''),String(h.revision)))}
 server.history.value=String(chosen);
}
async function loadRevision(wanted){
 if(!serverAllowed()||request)return;
 if((drafts.has(selected)||formDirty)&&!window.confirm(L.confirm))return;
 const ticket=beginRequest();if(!ticket)return;
 try{
  const data=await requestData(ticket,'GET',wanted);
  if(!current(ticket))return;
  if(wanted!==null&&data.revision!==wanted)throw Error('revision');
  const rows=core.normalizeRows(data.rows);
  if(!Array.isArray(data.history)||data.history.some(h=>!Number.isSafeInteger(h.revision)||h.revision<1))throw Error('history');
  const head=Math.max(data.revision,...data.history.map(h=>h.revision));
  if(wanted===null&&data.revision!==head)throw Error('inconsistent snapshot');
  showHistory(data.history,data.revision);
  drafts.set(ticket.id,rows);server.head=head;server.saved={revision:data.revision,rows:JSON.stringify(core.exportDraft(ticket.id,rows).rows)};server.historical=data.revision!==head;reset();render();
  server.status.textContent=L.serverReady+' '+data.revision+(server.historical?' · '+L.serverHistorical:'');
  revision.value='R'+data.revision;
 }catch(err){if(current(ticket)){server.head=null;server.saved=null;server.historical=false;server.status.textContent=err.conflict?L.serverConflict:L.serverError}}
 finally{finish(ticket)}
}
async function saveRevision(){
 if(!serverAllowed()||request||server.head===null||server.historical)return;
 if(formDirty){server.status.textContent=L.serverFinish;return}
 const expected=server.head,rows=core.exportDraft(selected,getRows()).rows;
 const ticket=beginRequest();if(!ticket)return;
 try{
  const data=await requestData(ticket,'POST',null,{projectId:ticket.id,expectedRevision:expected,rows});
  if(!current(ticket))return;
  if(data.revision!==expected+1)throw Error('unexpected revision');
  const currentHistory=Array.from(server.history.options).map(o=>({revision:Number(o.value),created_at:o.textContent.split(' · ')[1]||''}));
  showHistory([{revision:data.revision},...currentHistory].slice(0,50),data.revision);
  server.head=data.revision;server.saved={revision:data.revision,rows:JSON.stringify(rows)};revision.value='R'+data.revision;server.status.textContent=L.serverSaved+' '+data.revision;
 }catch(err){if(current(ticket)){server.head=null;server.saved=null;server.history.replaceChildren();server.status.textContent=err.conflict?L.serverConflict:L.serverError}}
 finally{finish(ticket)}
}
// The available catalogue entries are source-backed candidates, not a compatibility claim.
function systemCandidates(){
 if(!form)return [];
 const {category,material,type}=form.elements,sliding=category.value==='sliding'||type.value.startsWith('sliding'),door=category.value==='door';
 return (window.werkarCatalog||[]).filter(p=>{
  if(p.brand==='Enderpen')return !sliding&&(material.value!=='aluminium')&&p.model==='PVC profil';
  if(p.brand!=='KLEIDCO'||material.value==='pvc')return false;
  if(sliding)return p.series==='Sürme';
  if(p.series!=='Doğrama')return false;
  return door?p.model==='Kapı'||p.model==='Katlanır kapı':p.model==='Alüminyum sistem';
 }).map(p=>({name:p.brand+' · '+p.code,material:p.brand==='Enderpen'?'pvc':'aluminium'}));
}
function refreshSystemPicker(){
 if(!systemPicker||!form)return;
 const current=form.elements.series.value,items=systemCandidates(),matched=items.some(x=>x.name===current);
 systemPicker.replaceChildren(new Option(L.chooseSystem,''));
 for(const item of items)systemPicker.add(new Option(item.name,item.name));systemPicker.value=matched?current:'';
 systemHelp.textContent=L.systemNote+(current&&!matched?' '+L.systemMismatch:!items.length?' '+L.noSystem:'');
}
function updateMeasure(){
 if(!form||!altMeasure)return;
 const {unit,width,height,type,material,category}=form.elements,chosen=unit.value,examples={mm:['1500','1200'],cm:['150','120'],in:['60 1/8','48']};
 for(const [index,el] of [width,height].entries()){dimensionLabels[el.name].textContent=L.labels[el.name==='width'?3:4]+' ('+chosen+')';el.placeholder=examples[chosen][index];el.inputMode=chosen==='in'?'text':'decimal'}
 unitHint.textContent=chosen==='in'?L.inchHint:L.metricHint;
 measureDiagram.replaceChildren();
 if(!width.value.trim()||!height.value.trim()){altMeasure.textContent=L.previewEmpty;return}
 try{
  // Preview depends only on measurements and opening, not an unfinished quantity/position.
  const row=core.normalize({pos:'—',unit:chosen,width:width.value,height:height.value,qty:1,basis:'opening',type:type.value,material:material.value,category:category.value,scope:'both'}),f=new Intl.NumberFormat(lang,{maximumFractionDigits:4});
  const other=row.unit==='in'?'cm':'in';
  const actual=L.labels[3]+': '+row.width+' '+row.unit+' · '+L.labels[4]+': '+row.height+' '+row.unit;
  altMeasure.textContent=actual+' · '+L.alt+': '+f.format(core.convert(row.width,row.unit,other))+' × '+f.format(core.convert(row.height,row.unit,other))+' '+other;
  svg(row,measureDiagram);node('small',L.values[row.category]+' · '+L.values[row.type]+(form.elements.series.value?' · '+form.elements.series.value:''),measureDiagram);
  node('small',L.view,measureDiagram);
 }catch{altMeasure.textContent=L.previewInvalid}
}
function reset(){editing=-1;formDirty=false;form.reset();form.elements.qty.value='1';lastInputUnit=form.elements.unit.value;form.elements.material.value='undecided';form.elements.scope.value='both';form.elements.pos.value=String(getRows().length+1).padStart(3,'0');feedback&&(feedback.textContent='');refreshSystemPicker();updateMeasure()}
function render(){
 const rows=getRows(),sum=core.totals(rows);stats.textContent=sum.positions+' '+L.labels[0]+' · '+sum.qty+' '+L.labels[5]+' · '+new Intl.NumberFormat(lang,{maximumFractionDigits:3}).format(sum.area)+' m²';
 list.replaceChildren();if(!rows.length)node('p',L.missing,list);
 rows.forEach((r,i)=>{const card=node('div',null,list);card.className='survey-card';node('strong',r.pos+' · '+L.values[r.category]+' · '+(r.zone||L.values[r.type]),card);svg(r,card);node('p',r.width+' × '+r.height+' '+r.unit+' · '+r.qty+' × · '+L.values[r.basis],card);
 const actions=node('div',null,card);actions.className='survey-actions';
 button(L.edit,actions,()=>{if(request)return;editing=i;formDirty=true;for(const k of ['category',...keys])form.elements[k].value=r[k];lastInputUnit=form.elements.unit.value;refreshSystemPicker();updateMeasure();form.elements.width.focus()});
 button(L.remove,actions,()=>{if(request)return;drafts.set(selected,rows.filter((_,index)=>index!==i));reset();render()});
 });
}
function print(snapshot=null){
 const rows=snapshot?core.normalizeRows(snapshot.rows):getRows();
 if(!allowed()||!rows.length){feedback.textContent=L.missing;return}
 const p=snapshot?{code:snapshot.projectCode,name:snapshot.projectName}:active(),language=snapshot?snapshot.language:outputLanguage.value,P=dictionary(language),unit=snapshot?snapshot.unit:outputUnit.value,format=new Intl.NumberFormat(language,{maximumFractionDigits:4});printHost.replaceChildren();
 printHost.lang=language;const head=node('div',null,printHost);head.className='survey-letterhead';const logo=node('img',null,head);logo.src='images/brand/werkar-logo-acik-yatay.svg';logo.alt='WERKAR';node('h1',P.title,head);const ref=snapshot?P.rfqSource+' R'+snapshot.surveyRevision+' · '+snapshot.id:P.revision+' '+revision.value;node('p',p.code+' · '+p.name+' · '+ref+' · '+new Date(snapshot?.createdAt||Date.now()).toLocaleDateString(language),printHost);if(!snapshot)node('p',P.rfqDraft,printHost);node('p',P.warning,printHost);node('p',P.originalNote,printHost);
 for(const [index,row] of rows.entries()){
  const card=node('div',null,printHost);card.className='survey-print-card';if(index){const repeat=node('div',null,card);repeat.className='survey-letterhead';const brand=node('img',null,repeat);brand.src='images/brand/werkar-logo-acik-yatay.svg';brand.alt='WERKAR';node('strong',p.code+' · '+ref,repeat)}node('small',(index+1)+' / '+rows.length,card);node('h2',P.labels[0]+' '+row.pos+' · '+P.values[row.category],card);const primary=unit==='original'?row.unit:unit;const layout=node('div',null,card);layout.className='survey-print-layout';const figure=node('div',null,layout);svg(row,figure,primary,P,language);node('small',P.view,figure);
  const dl=node('dl',null,layout);for(const [i,k] of keys.entries()){node('dt',P.labels[i],dl);node('dd',P.values[row[k]]||String(row[k]||'—'),dl)}
  const equivalent=primary==='in'?'cm':'in';
  node('p',P.outputUnit+': '+format.format(core.convert(row.width,row.unit,primary))+' × '+format.format(core.convert(row.height,row.unit,primary))+' '+primary+' · '+P.alt+': '+format.format(core.convert(row.width,row.unit,equivalent))+' × '+format.format(core.convert(row.height,row.unit,equivalent))+' '+equivalent,card);
  node('p',P.measureNote,card);
 }
 printHost.hidden=false;document.body.classList.add('survey-printing');window.print();
}
window.addEventListener('afterprint',()=>{document.body.classList.remove('survey-printing');printHost.hidden=true;printHost.replaceChildren()});
sync();
})();
