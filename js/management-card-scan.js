(()=> {
const core=window.werkarCardParser;if(!core)return;
const lang=window.werkarRequestedLanguage||'en',t=(en,tr,de,fr)=>({en,tr,de,fr}[lang]||en);
const L={
 soundToggle:t('Alert sound','Uyarı sesi','Hinweiston','Son d’alerte'),
 closeNotice:t('OK / close','Tamam / kapat','OK / schließen','OK / fermer'),
 noticeDuplicate:t('Duplicate record — not saved','Mükerrer kayıt, kaydedilmedi','Doppelter Eintrag – nicht gespeichert','Doublon — non enregistré'),
 noticeDuplicateBody:t('This person already exists. No new contact was created. Optionally view the existing record or scan the next card.','Bu kişi zaten rehberde bulunuyor. Yeni kişi kaydı oluşturulmadı. İsterseniz mevcut kişiyi görüntüleyin veya sonraki kartı tarayın.','Dieser Kontakt existiert bereits. Kein neuer Kontakt angelegt. Optional vorhandenen Kontakt ansehen oder nächste Karte scannen.','Ce contact existe déjà. Aucun nouveau contact créé. Consulter la fiche existante si souhaité ou scanner la carte suivante.'),
 noticeReview:t('Review required — not saved','İnceleme gerekli, kaydedilmedi','Prüfung erforderlich – nicht gespeichert','Vérification requise — non enregistré'),
 noticeExactPhoto:t('This exact single-card file was previously reviewed and saved in this session; its existing directory record was verified. No new contact was created.','Bu aynı tek kartvizit dosyası bu oturumda daha önce kontrol edilip kaydedilmiş; mevcut rehber kaydı doğrulandı. Yeni kişi kaydı oluşturulmadı.','Diese identische Einzelkarten-Datei wurde in dieser Sitzung bereits geprüft und gespeichert; der bestehende Eintrag wurde bestätigt. Kein neuer Kontakt angelegt.','Ce même fichier de carte unique a déjà été vérifié et enregistré dans cette session ; la fiche existante a été confirmée. Aucun nouveau contact créé.'),
 noticeNext:t('Ready for the next card. Open the camera or choose a file.','Sonraki kart için hazır. Kamerayı açın veya dosyadan seçin.','Bereit für die nächste Karte. Kamera öffnen oder Datei wählen.','Prêt pour la carte suivante. Ouvrir la caméra ou choisir un fichier.'),
 noticeUnreadable:t('Card not readable — not saved','Kart okunamadı, kaydedilmedi','Karte nicht lesbar – nicht gespeichert','Carte illisible — non enregistrée'),
 noticeUnreadableBody:t('The image reading quality is too low. Retake or select the card area.','Görüntünün okuma kalitesi düşük. Yeniden çekin veya kartı kadrajlayın.','Die Lesefähigkeit des Bildes ist zu gering. Neu aufnehmen oder Kartenausschnitt wählen.','La qualité de lecture est trop faible. Reprendre ou recadrer la carte.'),
 noticeMissing:t('Missing required fields','Zorunlu bilgiler eksik','Pflichtangaben fehlen','Champs obligatoires manquants'),
 noticeDirectory:t('Directory check could not be completed — not saved','Rehber kontrolü tamamlanamadı, kaydedilmedi','Verzeichnisprüfung nicht abgeschlossen – nicht gespeichert','Vérification non terminée — non enregistré'),
 noticeSaveBlocked:t('The current directory check blocked this save. Check the directory before retrying.','Güncel rehber kontrolü bu kaydı engelledi. Yeniden denemeden önce rehberi kontrol edin.','Die aktuelle Verzeichnisprüfung hat die Speicherung verhindert. Vor erneutem Versuch das Verzeichnis prüfen.','Le contrôle actuel de l’annuaire a bloqué cet enregistrement. Vérifier avant de réessayer.'),
 noticeFirmMatch:t('Multiple companies match this name. Select the correct company before saving.','Bu adla birden fazla firma eşleşiyor. Kaydetmeden önce doğru firmayı belirleyin.','Mehrere Firmen passen zu diesem Namen. Vor Speicherung die richtige Firma bestimmen.','Plusieurs entreprises correspondent à ce nom. Identifier la bonne avant enregistrement.'),
 noticeSaved:t('Contact saved','Kayıt başarılıdır','Kontakt gespeichert','Contact enregistré'),
 noticeSessionCount:t('Verified new contacts in this session','Bu oturumda doğrulanan yeni kişi kaydı','Bestätigte neue Kontakte in dieser Sitzung','Nouveaux contacts confirmés dans cette session'),
 noticeSavedBody:t('The directory confirmed that the reviewed contact was saved.','Rehber, kontrol edilen kişinin kaydedildiğini doğruladı.','Das Verzeichnis hat die Speicherung des geprüften Kontakts bestätigt.','L’annuaire confirme l’enregistrement du contact vérifié.'),
 noticeError:t('Save not confirmed','Kayıt doğrulanamadı','Speicherung nicht bestätigt','Enregistrement non confirmé'),
 noticeErrorBody:t('Review the directory before retrying. Do not repeat an unconfirmed request.','Yeniden denemeden önce rehberi kontrol edin. Doğrulanmamış isteği tekrarlamayın.','Vor Wiederholung Verzeichnis prüfen. Unbestätigte Anfrage nicht wiederholen.','Vérifier l’annuaire avant toute nouvelle tentative. Ne pas répéter une demande non confirmée.'),
 noticeCompanyPartial:t('The person was not confirmed saved; the company may already have been created. Check the existing company.','Kişi kaydı doğrulanamadı; firma kaydı oluşmuş olabilir. Mevcut firmayı kontrol edin.','Kontakt nicht bestätigt; Firma wurde möglicherweise bereits erstellt. Bestehende Firma prüfen.','Contact non confirmé ; l’entreprise a peut-être été créée. Vérifier la fiche société.'),
 noticeBatch:t('Batch review result','Toplu kart işlem sonucu','Ergebnis der Stapelprüfung','Résultat du traitement groupé'),
 noticeBatchBody:t('The skipped-card report lists each reason below.','Atlanan kartların gerekçeleri aşağıdaki raporda yer alır.','Der Bericht unten nennt die Gründe der übersprungenen Karten.','Le rapport ci-dessous indique les raisons pour chaque carte ignorée.'),
 preflightConfirmed:t('Existing person confirmed by matching available details. Do not create a duplicate.','Mevcut kişi eşleşen bilgilerle doğrulandı. Mükerrer kayıt oluşturulmaz.','Vorhandener Kontakt anhand passender Angaben bestätigt. Keine Dublette anlegen.','Contact existant confirmé par les données concordantes. Ne pas créer de doublon.'),
 preflightPossible:t('Possible existing person. Review the matching record before saving; a shared number or name alone is not confirmation.','Olası mevcut kişi. Kaydetmeden önce eşleşen kaydı inceleyin; ortak numara veya yalnız isim doğrulama değildir.','Möglicher bestehender Kontakt. Vor dem Speichern prüfen; gemeinsame Nummer oder Name allein reicht nicht.','Contact existant possible. Vérifier avant enregistrement ; numéro partagé ou nom seul ne confirme pas.'),
 preflightWaiting:t('Checking the current directory…','Güncel rehber kontrol ediliyor…','Aktuelles Verzeichnis wird geprüft…','Vérification de l’annuaire actuel…'),
 preflightUnavailable:t('Directory check unavailable. Reload or retry before saving.','Rehber kontrolü yapılamadı. Kaydetmeden önce yeniden deneyin.','Verzeichnisprüfung nicht verfügbar. Vor Speichern erneut versuchen.','Vérification de l’annuaire indisponible. Réessayer avant enregistrement.'),
 preflightRetry:t('Check directory again','Rehberi tekrar kontrol et','Verzeichnis erneut prüfen','Revérifier l’annuaire'),
 preflightOpen:t('Review existing contact','Mevcut kişiyi incele','Bestehenden Kontakt prüfen','Vérifier le contact existant'),
 batchHeading:t('Review and save multiple cards','Birden fazla kartı kontrol et ve kaydet','Mehrere Karten prüfen und speichern','Vérifier et enregistrer plusieurs cartes'),
 batchReview:t('I checked all selected eligible cards against their photos, including every field.','Seçili uygun kartların tamamını fotoğrafları ve tüm alanlarıyla kontrol ettim.','Alle ausgewählten geeigneten Karten mit Foto und allen Feldern geprüft.','J’ai vérifié toutes les cartes sélectionnées et tous les champs avec les photos.'),
 batchSave:t('Accept and save selected cards','Seçili kartları topluca kabul et ve kaydet','Ausgewählte Karten bestätigen und speichern','Accepter et enregistrer les cartes choisies'),
 batchEligible:t('Eligible','Uygun','Geeignet','Admissible'),
 batchSkipped:t('Individual review needed','Tek tek kontrol gerekli','Einzelprüfung nötig','Vérification individuelle nécessaire'),
 batchLow:t('Uncertain reading/crop','Belirsiz okuma veya kadraj','Unsichere Lesung/Ausschnitt','Lecture ou recadrage incertain'),
 batchFields:t('Required data missing or invalid','Zorunlu alan eksik veya geçersiz','Pflichtfeld fehlt oder ist ungültig','Champ obligatoire manquant ou invalide'),
 batchUnresolved:t('Unassigned or conflicting suggestions','Atanmamış veya çelişkili öneriler','Nicht zugeordnete oder widersprüchliche Vorschläge','Suggestions non attribuées ou contradictoires'),
 batchQR:t('QR review required','QR incelemesi gerekli','QR-Prüfung nötig','Vérification QR nécessaire'),
 batchFirmConflict:t('Company already exists with different or missing company details; check manually.','Firma mevcut ancak şirket bilgileri farklı veya eksik; tek tek kontrol edin.','Firma existiert mit abweichenden oder fehlenden Firmendaten; einzeln prüfen.','Entreprise existante avec données différentes ou manquantes ; vérifier manuellement.'),
 batchDuplicate:t('Possible duplicate within these cards','Kartlar arasında olası tekrar','Mögliche Dublette in diesem Stapel','Doublon possible dans ces cartes'),
 batchAlready:t('Already saved or previously attempted','Kaydedildi veya daha önce denendi','Bereits gespeichert oder versucht','Déjà enregistré ou tenté'),
 batchCheck:t('Directory duplicates are checked again before every record; unclear records are not included.','Her kayıt öncesinde rehberde tekrar kontrol edilir; belirsiz kartlar toplu işleme alınmaz.','Vor jedem Eintrag erneute Dublettenprüfung; unklare Karten ausgeschlossen.','Doublons revérifiés avant chaque fiche ; cartes incertaines exclues.'),
 batchStopped:t('Stopped after an error; check the affected record before retrying individually.','Hata sonrası durduruldu; tek tek yeniden denemeden önce ilgili kaydı kontrol edin.','Nach Fehler gestoppt; betroffenen Eintrag vor Einzelversuch prüfen.','Arrêt après erreur ; vérifier la fiche avant nouvelle tentative individuelle.'),
 batchWorking:t('Saving selected cards one at a time…','Seçili kartlar sırayla kaydediliyor…','Ausgewählte Karten werden nacheinander gespeichert…','Enregistrement des cartes sélectionnées une par une…'),
 batchSaved:t('Saved','Kaydedilen','Gespeichert','Enregistrées'),
 reportTitle:t('Skipped cards report','Atlanan kartların raporu','Bericht übersprungener Karten','Rapport des cartes ignorées'),
 reportSelected:t('Selected valid candidates','Seçili uygun kart','Ausgewählte geeignete Karten','Cartes admissibles sélectionnées'),
 reportCumulative:t('Totals for the current photo selection, including earlier confirmed saves.','Toplamlar, önceki doğrulanmış kayıtlar dahil mevcut fotoğraf seçimine aittir.','Gesamtergebnis der aktuellen Fotoauswahl einschließlich früherer bestätigter Speicherungen.','Totaux de la sélection de photos actuelle, en incluant les enregistrements confirmés précédents.'),
 reportThisOperation:t('Selected in this operation','Bu işlemde seçilen','In diesem Vorgang ausgewählt','Sélectionnées pour cette opération'),
 reportUnreadable:t('Unreadable / blurry','Okunamayan / bulanık','Unlesbar / unscharf','Illisible / floue'),
 reportExcluded:t('Not selected','Seçilmedi','Nicht ausgewählt','Non sélectionnée'),
 reportError:t('Write error / result unknown','Kayıt hatası / sonuç belirsiz','Schreibfehler / Ergebnis unklar','Erreur d’enregistrement / résultat incertain'),
 reportNotAttempted:t('Not attempted after error','Hata sonrası denenmedi','Nach Fehler nicht versucht','Non tentée après erreur'),
 reportAlready:t('Previously processed','Önceden işlendi','Bereits verarbeitet','Déjà traitée'),
 batchConfirmed:t('Confirmed duplicates','Doğrulanmış mükerrer','Bestätigte Dubletten','Doublons confirmés'),
 batchManual:t('Separate review','Ayrı inceleme','Einzelprüfung','Vérification séparée'),
 batchPending:t('Error / not attempted','Hata / denenmeyen','Fehler / nicht versucht','Erreur / non tenté'),
 batchExistingReview:t('Shared contact details or differing firm details; individual review needed.','Ortak iletişim bilgileri veya farklı firma bilgileri var; tek tek inceleyin.','Gemeinsame Kontaktdaten oder abweichende Firmendaten; einzeln prüfen.','Coordonnées partagées ou données d’entreprise différentes ; vérifier individuellement.'),
 batchNotSaved:t('Not saved','Kaydedilmeyen','Nicht gespeichert','Non enregistrées'),
 qrResource:t('Review QR as a company resource','QR kaynağını firmaya eklemek için incele','QR als Firmenressource prüfen','Vérifier le QR comme ressource entreprise'),
 qrResourceClose:t('Close resource review','Kaynak incelemesini kapat','Ressourcenprüfung schließen','Fermer la vérification ressource'),
 qrResourceFailed:t('Company list unavailable. Try again.','Firma listesi alınamadı. Yeniden deneyin.','Firmenliste nicht verfügbar. Erneut versuchen.','Liste d’entreprises indisponible. Réessayer.'),
 qrHeading:t('QR code · local reading','QR kod · yerel okuma','QR-Code · lokal gelesen','Code QR · lecture locale'),
 qrSource:t('From this card crop only. No links are opened or fetched.','Yalnız bu kartın kadrajından. Bağlantı açılmaz veya internete gönderilmez.','Nur aus diesem Kartenausschnitt. Keine Links werden geöffnet oder abgerufen.','Uniquement depuis ce recadrage. Aucun lien ouvert ni récupéré.'),
 qrTypes:{vcard:t('vCard contact','vCard kişi kaydı','vCard-Kontakt','Contact vCard'),mecard:t('MECARD contact','MECARD kişi kaydı','MECARD-Kontakt','Contact MECARD'),https:t('HTTPS link (review only)','HTTPS bağlantısı (yalnız inceleme)','HTTPS-Link (nur prüfen)','Lien HTTPS (vérification seule)'),catalog:t('Catalog reference (review only)','Katalog referansı (yalnız inceleme)','Katalogreferenz (nur prüfen)','Référence catalogue (vérification seule)'),unsupported:t('Unsupported or unsafe QR format','Desteklenmeyen veya güvensiz QR biçimi','Nicht unterstütztes oder unsicheres QR-Format','Format QR non pris en charge ou non sûr')},
 qrApply:t('Apply selected QR fields to empty inputs','Seçilen QR alanlarını boş kutulara aktar','Ausgewählte QR-Felder in leere Felder übernehmen','Appliquer les champs QR choisis aux champs vides'),
 qrConfirm:t('Apply selected QR suggestions only to blank fields? Nothing is saved.','Seçilen QR önerileri yalnız boş alanlara aktarılsın mı? Kayıt yapılmaz.','Ausgewählte QR-Vorschläge nur in leere Felder übernehmen? Nichts wird gespeichert.','Appliquer seulement aux champs vides ? Rien ne sera enregistré.'),
 qrRepeated:t('The same QR payload appeared in more than one crop from this photo. Automatic transfer is blocked.','Aynı QR verisi bu fotoğrafın birden fazla kadrajında görüldü. Alan aktarımı engellendi.','Derselbe QR-Inhalt erschien in mehreren Ausschnitten dieses Fotos. Übernahme gesperrt.','Le même contenu QR apparaît dans plusieurs recadrages. Transfert bloqué.'),
 qrConflict:t('QR and OCR identity differ; do not combine them. Review the photograph and both sources manually.','QR ile OCR kimlik bilgileri farklı; birleştirilmez. Fotoğraf ve iki kaynağı elle inceleyin.','QR- und OCR-Identität unterscheiden sich; nicht zusammenführen. Foto und beide Quellen manuell prüfen.','Les identités QR et OCR diffèrent ; ne pas les fusionner. Vérifier manuellement les deux sources.'),
 qrExisting:t('Current value kept; QR differs.','Mevcut değer korunuyor; QR farklı.','Aktueller Wert bleibt; QR weicht ab.','Valeur actuelle conservée ; QR différent.'),
 qrWarnings:t('Some QR fields are ambiguous or unsupported; check the raw data.','Bazı QR alanları belirsiz veya desteklenmiyor; ham veriyi kontrol edin.','Einige QR-Felder sind mehrdeutig oder nicht unterstützt; Rohdaten prüfen.','Certains champs QR sont ambigus ou non pris en charge ; vérifier les données brutes.'),
 qrRaw:t('Show QR text (not a link)','QR metnini göster (bağlantı değil)','QR-Text anzeigen (kein Link)','Afficher le texte QR (pas un lien)'),
 qrSkipped:t('QR reading requires a separate card crop. Select one card area if needed.','QR okumak için ayrı kart kadrajı gerekir. Gerekirse tek kart alanını seçin.','QR-Lesung benötigt einen separaten Kartenausschnitt. Bei Bedarf eine Karte markieren.','La lecture QR nécessite un recadrage distinct. Sélectionner une carte si nécessaire.'),
 qrReadFail:t('Local QR reading unavailable; OCR review remains available.','Yerel QR okuma kullanılamadı; OCR incelemesi devam ediyor.','Lokale QR-Lesung nicht verfügbar; OCR-Prüfung bleibt möglich.','Lecture QR locale indisponible ; vérification OCR toujours possible.'),
 title:t('Scan business cards','Kartvizitleri tara','Visitenkarten scannen','Scanner les cartes de visite'),
 subtitle:t('Processed on this device. Review each card before saving.','Fotoğraf bu cihazda okunur. Her kartı kaydetmeden önce kontrol edin.','Lokal verarbeitet. Jede Karte vor dem Speichern prüfen.','Traitement local. Vérifiez chaque carte avant enregistrement.'),
 camera:t('Open camera','Kamerayı aç','Kamera öffnen','Ouvrir la caméra'),choose:t('Choose file','Dosyadan seç','Datei wählen','Choisir un fichier'),
 pickerHint:t('On iPhone, the system may offer its own camera or file menu.','iPhone’da sistem kendi kamera veya dosya menüsünü gösterebilir.','Auf dem iPhone kann das System ein eigenes Kamera- oder Dateimenü anzeigen.','Sur iPhone, le système peut proposer son menu caméra ou fichiers.'),
 selectedFiles:t('Selected files','Seçilen dosyalar','Ausgewählte Dateien','Fichiers sélectionnés'),noFiles:t('No file selected','Dosya seçilmedi','Keine Datei ausgewählt','Aucun fichier sélectionné'),
 low:t('Reading quality is low or identity fields are unclear. Blank fields must be filled manually; rotate or photograph again.','Okuma kalitesi düşük veya kimlik alanları belirsiz. Boş alanları elle doldurun; döndürün veya yeniden fotoğraf çekin.','Geringe Lesequalität oder unklare Identität. Leere Felder manuell ausfüllen; drehen oder erneut fotografieren.','Qualité faible ou identité incertaine. Compléter les champs vides manuellement ; tourner ou reprendre la photo.'),
 confidence:t('OCR confidence (estimate, not accuracy)','OCR güven puanı (tahmin, doğruluk garantisi değil)','OCR-Konfidenz (Schätzung, keine Genauigkeit)','Confiance OCR (estimation, pas garantie)'),
 rotate:t('Rotate 90° and read again','90° döndür ve yeniden oku','90° drehen und erneut lesen','Tourner de 90° et relire'),
 autoCrop:t('Card located and framed locally','Kart yerelde algılandı ve kadrajlandı','Karte lokal erkannt und zugeschnitten','Carte repérée et cadrée localement'),
 autoDirection:t('Orientation corrected locally','Yön yerelde düzeltildi','Ausrichtung lokal korrigiert','Orientation corrigée localement'),
 splitHint:t('Separate cards detected; review each crop individually.','Ayrı kartlar algılandı; her kırpımı ayrı inceleyin.','Einzelne Karten erkannt; jeden Ausschnitt prüfen.','Cartes distinctes détectées ; vérifier chaque recadrage.'),
 cropUncertain:t('Card borders uncertain; full image used. Check that only one card is visible.','Kart sınırları belirsiz; tam görüntü kullanıldı. Tek kart bulunduğunu kontrol edin.','Kartenrand unklar; Vollbild verwendet. Prüfen, ob nur eine Karte sichtbar ist.','Bords incertains ; image entière utilisée. Vérifier qu’une seule carte est visible.'),
 assisted:t('Select card area and read again','Kartı kadrajla ve yeniden oku','Karte markieren und erneut lesen','Cadrer la carte et relire'),
 cropGuide:t('Tap a detected card to select it. Drag the four corner handles to resize, drag inside to move, or draw a new rectangle outside. Only the selected area is read.','Algılanan kartın üzerine dokunun. Dört köşe tutamacını sürükleyerek büyütün, içinden sürükleyerek taşıyın veya dışından yeni bir dikdörtgen çizin. Yalnız seçili alan okunur.','Erkannte Karte antippen. Vier Eckgriffe zum Vergrößern, innen zum Verschieben ziehen oder außerhalb neu markieren. Nur der gewählte Bereich wird gelesen.','Touchez une carte détectée. Glissez les quatre poignées pour agrandir, l’intérieur pour déplacer, ou dessinez un nouveau cadre à l’extérieur. Seule la zone choisie est lue.'),
 cropPreview:t('Selected area — enlarged preview','Seçili alan — büyütülmüş önizleme','Gewählter Bereich — vergrößerte Vorschau','Zone choisie — aperçu agrandi'),cropFine:t('Fine adjustment (%)','Hassas ayar (%)','Feineinstellung (%)','Réglage fin (%)'),cropManual:t('Card outline not confirmed. Adjust the corners before reading.','Kart sınırı doğrulanamadı. Okumadan önce köşeleri ayarlayın.','Kartenrand nicht bestätigt. Ecken vor dem Lesen anpassen.','Contour non confirmé. Ajustez les coins avant la lecture.'),cropFound:t('Detected card selected; review the enlarged area.','Algılanan kart seçildi; büyütülmüş alanı kontrol edin.','Erkannte Karte gewählt; vergrößerten Bereich prüfen.','Carte détectée choisie ; vérifier la zone agrandie.'),
 applyCrop:t('Read selected area','Seçili kadrajı oku','Gewählten Bereich lesen','Lire la zone choisie'),
 addCrop:t('Add another card from this photo','Bu fotoğraftan ayrı kart ekle','Weitere Karte aus diesem Foto','Ajouter une autre carte de cette photo'),
 cropOverlap:t('This selected area overlaps another detected card. Adjust the corners or use that card’s own review.','Seçili alan başka algılanan kartla çakışıyor. Köşeleri düzeltin veya o kartın kendi incelemesini kullanın.','Der gewählte Bereich überschneidet eine andere Karte. Ecken anpassen oder deren eigene Prüfung verwenden.','La zone choisie chevauche une autre carte. Ajustez les coins ou utilisez sa propre vérification.'),
 cropBad:t('Select a larger valid rectangle around one card.','Tek kartın çevresinde daha büyük ve geçerli bir dikdörtgen seçin.','Größeren gültigen Rahmen um eine Karte auswählen.','Sélectionner un rectangle valable plus grand autour d’une carte.'),
 cropMode:t('Manually selected crop','Elle seçilen kadraj','Manuell gewählter Ausschnitt','Recadrage manuel'),
 processed:t('Actual image sent to local OCR','Yerel OCR motoruna verilen gerçek görüntü','Tatsächlich lokal gelesenes Bild','Image réellement lue localement'),
 enlarge:t('Enlarge preview','Görüntüyü büyüt','Vorschau vergrößern','Agrandir l’aperçu'),
 reduce:t('Reduce preview','Görüntüyü küçült','Vorschau verkleinern','Réduire l’aperçu'),
 closeCrop:t('Cancel selection','Seçimi iptal et','Auswahl abbrechen','Annuler la sélection'),
 processing:t('Locating cards and preparing image…','Kartlar aranıyor, görüntü hazırlanıyor…','Karten werden gesucht, Bild wird vorbereitet…','Recherche des cartes, préparation de l’image…'),
 noText:t('No readable text detected. Select the card area or retake the photo.','Okunabilir metin bulunamadı. Kart alanını seçin veya yeniden çekin.','Kein lesbarer Text. Kartenbereich wählen oder neu fotografieren.','Aucun texte lisible. Cadrer la carte ou reprendre la photo.'),
 decodeError:t('This image could not be decoded on this device. Choose a new photo or a JPEG/PNG copy.','Görüntü bu cihazda açılamadı. Yeni fotoğraf veya JPEG/PNG kopyası seçin.','Bild konnte auf diesem Gerät nicht geöffnet werden. Neues Foto oder JPEG/PNG wählen.','Image illisible sur cet appareil. Choisir une nouvelle photo ou copie JPEG/PNG.'),
 engineError:t('The reading engine could not complete. Retry locally; no data was saved.','Okuma motoru işlemi tamamlayamadı. Yerelde yeniden deneyin; veri kaydedilmedi.','Lesemotor konnte nicht abschließen. Lokal erneut versuchen; nichts gespeichert.','Le moteur de lecture n’a pas terminé. Réessayer localement ; rien enregistré.'),
 detected:t('Confident card crops:','Algılanan güvenli kart kırpımları:','Sichere Kartenausschnitte:','Recadrages fiables détectés :'),
 possibleMiss:t('Some shapes are uncertain; compare the original and photograph any missed/overlapping cards separately.','Bazı şekiller belirsiz; asıl fotoğrafla karşılaştırın, eksik veya örtüşen kartları ayrı fotoğraflayın.','Einige Formen sind unklar; Original vergleichen und fehlende/überlappende Karten einzeln fotografieren.','Formes incertaines ; comparer l’original et photographier séparément les cartes manquantes ou superposées.'),
 skippedMulti:t('Several card-like shapes overlap or cannot be separated. Full-image OCR was skipped to avoid mixing contacts; photograph separately.','Birden fazla kart benzeri şekil örtüşüyor veya ayrılamıyor. Kişileri karıştırmamak için tam fotoğraf okunmadı; ayrı fotoğraflayın.','Mehrere mögliche Karten überlappen oder sind nicht trennbar. Vollbild-OCR ausgelassen; einzeln fotografieren.','Plusieurs cartes possibles se chevauchent ou sont inséparables. OCR intégrale ignorée ; photographier séparément.'),
 original:t('Original photo (local only)','Asıl fotoğraf (yalnız yerel)','Originalfoto (nur lokal)','Photo originale (locale uniquement)'),
 tooMany:t('Too many detected cards; choose fewer pictures.','Çok fazla kart algılandı; daha az fotoğraf seçin.','Zu viele Karten erkannt; weniger Bilder wählen.','Trop de cartes détectées ; choisir moins de photos.'),
 photoHint:t('Fill the frame with the card, focus, avoid glare and keep it straight.','Kartı kadraja sığdırın, netleyin, yansımadan kaçının ve düz tutun.','Karte bildfüllend, scharf, ohne Reflexe und gerade aufnehmen.','Cadrer la carte, faire la mise au point, éviter les reflets et garder la carte droite.'),
 verified:t('I checked the photo and every field before saving.','Kaydetmeden önce fotoğrafı ve her alanı kontrol ettim.','Foto und alle Felder vor dem Speichern geprüft.','J’ai vérifié la photo et chaque champ avant enregistrement.'),
 rotateConfirm:t('Read again? Current field edits will be replaced by new suggestions.','Yeniden okunsun mu? Mevcut alan düzeltmeleri yeni önerilerle değişir.','Erneut lesen? Änderungen werden durch neue Vorschläge ersetzt.','Relire ? Les modifications seront remplacées par de nouvelles suggestions.'),
 text:t('Read text / manual correction','Okunan metin / elle düzeltme','Erkannter Text / Korrektur','Texte reconnu / correction'),scan:t('Read selected cards','Seçilen kartları oku','Ausgewählte Karten lesen','Lire les cartes choisies'),
 language:t('Card reading language','Kartvizit okuma dili','Lesesprache','Langue de lecture'),waiting:t('Ready to read','Okumaya hazır','Bereit','Prêt'),
 busy:t('Reading cards on this device…','Kartvizitler cihazda okunuyor…','Karten werden lokal gelesen…','Lecture locale…'),
 error:t('Image could not be read. Try a clear JPG or PNG, or enter the details manually.','Görüntü okunamadı. Net bir JPG/PNG deneyin veya bilgileri elle girin.','Bild nicht lesbar. JPG/PNG versuchen oder manuell eingeben.','Image illisible. Essayer JPG/PNG ou saisir manuellement.'),
 empty:t('No photos selected.','Fotoğraf seçilmedi.','Keine Fotos ausgewählt.','Aucune photo sélectionnée.'),
 limit:t('Up to 10 detected cards total across up to 10 image files, 12 MB each. Keep cards separate in the photo.','Her biri en fazla 12 MB olan en çok 10 görselde, toplam 10 kart algılanabilir. Fotoğrafta kartları ayrı tutun.','In bis zu 10 Bildern (je 12 MB) insgesamt bis zu 10 erkannte Karten. Karten im Bild getrennt halten.','Jusqu’à 10 cartes détectées au total sur 10 images maximum (12 Mo chacune). Séparer les cartes sur la photo.'),
 uncertain:t('Suggestions only. Check every field; blanks were not guessed.','Bunlar öneridir. Her alanı kontrol edin; boş alanlar tahmin edilmedi.','Vorschläge, alle Felder prüfen. Fehlendes wurde nicht geraten.','Suggestions : vérifier chaque champ. Aucun champ vide inventé.'),
 use:t('Save this reviewed card','Kontrol edilen kartı kaydet','Geprüfte Karte speichern','Enregistrer la carte vérifiée'),
 rescan:t('Apply corrected text','Düzeltilmiş metni uygula','Korrigierten Text anwenden','Appliquer le texte corrigé'),
 cancel:t('Close / discard this batch','Kapat / bu grubu temizle','Schließen / Stapel verwerfen','Fermer / effacer le lot'),
 saved:t('Saved in the directory','Rehbere kaydedildi','Im Verzeichnis gespeichert','Enregistré dans l’annuaire'),
 failed:t('Not saved or only the company was saved. Check existing entries; retry only after review.','Kaydedilemedi veya sadece firma kaydedildi. Mevcut kayıtları kontrol edin; inceleyerek tekrar deneyin.','Nicht oder nur Firma gespeichert. Vor Wiederholung prüfen.','Échec ou entreprise seule enregistrée. Vérifier avant de réessayer.'),
 duplicate:t('A matching person or ambiguous company exists. No duplicate saved. Review the directory.','Eşleşen kişi veya birden fazla aynı adlı firma var. Tekrar kayıt yapılmadı. Rehberi inceleyin.','Möglicher Doppelkontakt oder uneindeutige Firma. Keine Dublette gespeichert.','Contact similaire ou entreprise ambiguë. Aucun doublon enregistré.'),
 sector:t('Sector suggestion','Sektör önerisi','Branchenvorschlag','Secteur suggéré'),unknown:t('Unknown / choose manually','Belirsiz / elle seçin','Unbekannt / manuell wählen','Inconnu / choix manuel'),multiple:t('Multiple sector clues; please choose.','Birden fazla sektör işareti var; lütfen seçin.','Mehrere Branchenhinweise; bitte wählen.','Plusieurs indices ; veuillez choisir.'),
 recovered:t('Local Turkish + English recovery read used','Yerel Türkçe + İngilizce kurtarma okuması kullanıldı','Lokale türkisch-englische Wiederherstellung verwendet','Lecture de récupération turc + anglais locale utilisée'),
 unreadField:t('Not recognized; leave blank if not printed on the card.','Okunamadı; kartta yoksa boş bırakın.','Nicht erkannt; leer lassen, falls nicht auf der Karte.','Non reconnu ; laisser vide si absent de la carte.'),
 phoneChoices:t('Detected number fragments: assign only after comparing the photo.','Algılanan numaralar: fotoğrafla karşılaştırıp yalnız doğru alana seçin.','Erkannte Nummern: erst nach Fotovergleich zuordnen.','Numéros détectés : attribuer uniquement après comparaison avec la photo.'),
 extensionLabel:t('Possible extension (review, add to notes only if correct)','Olası dahili numara (kontrol edin, doğruysa notlara ekleyin)','Mögliche Durchwahl (prüfen, nur korrekt in Notizen übernehmen)','Poste possible (vérifier, ajouter aux notes uniquement si correct)'),
 emailChoices:t('Detected emails — check the photo. Tap an address to assign it.','Okunan e-postalar — fotoğrafla kontrol edin. Adresi ilgili alana seçin.','Erkannte E-Mails — Foto prüfen und Adresse zuordnen.','E-mails lus — vérifier la photo et attribuer les adresses.'),
 emailAssigned:t('Suggested from matching evidence; review.','Eşleşen bilgiyle önerildi; kontrol edin.','Aus passenden Angaben vorgeschlagen; prüfen.','Suggestion fondée sur des indices concordants ; vérifier.'),
 emailToPerson:t('Use for person','Kişiye ata','Person zuordnen','Attribuer au contact'),
 emailToFirm:t('Use for company','Firmaya ata','Firma zuordnen','Attribuer à l’entreprise'),
 noEmail:t('No email address recognized. Enter it from the photo; nothing was guessed.','E-posta adresi okunamadı. Fotoğraftan elle girin; tahmin yapılmadı.','Keine E-Mail erkannt. Vom Foto eingeben; nichts geraten.','Aucun e-mail reconnu. Saisir depuis la photo ; rien deviné.'),
 fields:{company_email:t('Company email (new company only)','Firma e-postası (yalnız yeni firma)','Firmen-E-Mail (nur neue Firma)','E-mail société (nouvelle société uniquement)'),fax:t('Company fax','Firma faksı','Firmenfax','Fax entreprise'),website:t('Company website','Firma web sitesi','Firmenwebsite','Site entreprise'),company:t('Company','Firma','Firma','Entreprise'),first_name:t('First name','Ad','Vorname','Prénom'),last_name:t('Last name','Soyad','Nachname','Nom'),title:t('Job title','Unvan','Funktion','Fonction'),email:t('Contact email','Kişinin e-postası','Kontakt-E-Mail','E-mail du contact'),phone:t('Office telephone','İş telefonu','Bürotelefon','Téléphone'),mobile:t('Mobile','Cep telefonu','Mobiltelefon','Portable'),notes:t('Notes','Notlar','Notizen','Notes')}
};
const sectorLabels={windows_doors:t('Window and door systems','Kapı ve pencere sistemleri','Fenster- und Türsysteme','Systèmes de portes et fenêtres'),glass:t('Glass & glazing','Cam ve cam sistemleri','Glas und Verglasung','Verre et vitrage'),hardware:t('Hardware','Donanım ve aksesuar','Beschläge','Quincaillerie'),construction:t('Construction / building materials','Yapı ve inşaat','Bau und Baustoffe','Construction et matériaux'),logistics:t('Logistics','Lojistik','Logistik','Logistique'),food:t('Food','Gıda','Lebensmittel','Alimentation'),retail:t('Retail / wholesale','Perakende ve toptan','Einzel- und Großhandel','Commerce de détail et de gros'),services:t('Professional services','Profesyonel hizmetler','Dienstleistungen','Services professionnels'),other:t('Other','Diğer','Sonstige','Autre')};
function element(tag,text,host){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(host)host.append(e);return e}
function button(host,text,fn){const b=element('button',text,host);b.type='button';b.onclick=fn;return b}
const libUrl=new URL('ocr-runtime/tesseract.min.js',document.currentScript.src);
let loadLib,loadQrLib;
function loadQR(){
 if(window.jsQR)return Promise.resolve(window.jsQR);
 if(!loadQrLib)loadQrLib=new Promise((resolve,reject)=>{const script=element('script',null,document.head);script.src=new URL('../qr-runtime/jsQR.js',libUrl).href;script.onload=()=>window.jsQR?resolve(window.jsQR):reject(Error('QR'));script.onerror=()=>reject(Error('QR'))}).catch(e=>{loadQrLib=null;throw e});
 return loadQrLib;
}
async function decodeQR(item){
 // Never scan a whole multi-card image or ambiguous frame; explicit crop isolates one card.
 if(!item.crop||!window.werkarCardQr)return null;
 const qr=await loadQR(),canvas=await pixels(item.file,0,false,item.crop,false);
 try{const img=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height);const result=qr(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});return result?.data?window.werkarCardQr.parse(result.data):null}finally{canvas.width=canvas.height=1}
}

function loadOCR(){
 if(!loadLib)loadLib=new Promise((resolve,reject)=>{const script=element('script',null,document.head);script.src=libUrl.href;script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR'));script.onerror=()=>reject(Error('OCR'))}).catch(e=>{loadLib=null;throw e});
 return loadLib;
}
async function decode(file){
 try{return await createImageBitmap(file)}catch{
  const url=URL.createObjectURL(file);try{return await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}finally{URL.revokeObjectURL(url)}
 }
}
// Detect isolated rectangular, contrasting surfaces. Geometry is deliberately conservative:
// no detection is preferred to an invented crop. Components must not touch the frame.
async function locateCards(file){
 const bitmap=await decode(file),w0=bitmap.width||bitmap.naturalWidth,h0=bitmap.height||bitmap.naturalHeight;
 const scale=Math.min(1,720/Math.max(w0,h0)),w=Math.max(1,Math.round(w0*scale)),h=Math.max(1,Math.round(h0*scale));
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(bitmap,0,0,w,h);bitmap.close?.();
 const pixels=ctx.getImageData(0,0,w,h).data,preview=thumbnail(c,900);c.width=c.height=1;
 const border=[];for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3)if(x<3||y<3||x>=w-3||y>=h-3){const i=(y*w+x)*4;border.push([pixels[i],pixels[i+1],pixels[i+2]])}
 const median=k=>border.map(p=>p[k]).sort((a,b)=>a-b)[Math.floor(border.length/2)],bg=[median(0),median(1),median(2)];
 const distance=(r,g,b)=>Math.max(Math.abs(r-bg[0]),Math.abs(g-bg[1]),Math.abs(b-bg[2]));
 const deviations=border.map(p=>distance(...p)).sort((a,b)=>a-b),variation=deviations[Math.floor(deviations.length*.8)];
 const threshold=Math.max(23,variation+15);
 const luma=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let p=0;p<luma.length;p++){const i=p*4,v=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);luma[p]=v;hist[v]++}
 const quantile=q=>{let n=0;for(let i=0;i<256;i++){n+=hist[i];if(n>=q*luma.length)return i}return 255};
 const edgeStrength=(cx,cy,co,si,u0,u1,v0,v1)=>{
  const step=Math.max(2,Math.min(5,(v1-v0)*.07)),sample=(u,v)=>{const x=Math.round(cx+u*co-v*si),y=Math.round(cy+u*si+v*co);return x<0||x>=w||y<0||y>=h?null:luma[y*w+x]};
  const sides=[];for(let edge=0;edge<4;edge++){let total=0,count=0;for(let j=1;j<=9;j++){const f=j/10,u=u0+(u1-u0)*f,v=v0+(v1-v0)*f;const a=edge===0?sample(u0+step,v):edge===1?sample(u1-step,v):edge===2?sample(u,v0+step):sample(u,v1-step),b=edge===0?sample(u0-step,v):edge===1?sample(u1+step,v):edge===2?sample(u,v0-step):sample(u,v1+step);if(a!==null&&b!==null){total+=Math.abs(a-b);count++}}sides.push(count?total/count:0)}
  return sides.filter(x=>x>=18).length>=3;
 };
 function components(mask,strong=false){
 const queue=new Int32Array(mask.length),found=[];let potential=0,joined=false;
 for(let p=0;p<mask.length;p++){
  if(!mask[p])continue;let head=0,tail=1,sx=0,sy=0,sxx=0,syy=0,sxy=0,touch=false;queue[0]=p;mask[p]=0;
  while(head<tail){const q=queue[head++],x=q%w,y=(q/w)|0;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;if(x<2||y<2||x>=w-2||y>=h-2)touch=true;
   const neighbors=[x>0?q-1:-1,x<w-1?q+1:-1,y>0?q-w:-1,y<h-1?q+w:-1];for(const n of neighbors)if(n>=0&&mask[n]){mask[n]=0;queue[tail++]=n}
  }
  if(touch||tail<w*h*(strong?.0035:.017)||tail>w*h*.9)continue;
  const cx=sx/tail,cy=sy/tail,angle=.5*Math.atan2(2*(sxy/tail-cx*cy),(sxx-syy)/tail-cx*cx+cy*cy),co=Math.cos(angle),si=Math.sin(angle);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for(let i=0;i<tail;i++){const q=queue[i],x=q%w-cx,y=((q/w)|0)-cy,u=x*co+y*si,v=-x*si+y*co;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  const rw=u1-u0+1,rh=v1-v0+1,ratio=rw/rh,density=tail/(rw*rh);
  if(rw>=36&&rh>=22&&density>=.45){if(ratio>3.05&&density>.8&&tail>w*h*.06)joined=true;if(ratio>3.05||density<.68)potential+=2;else if(ratio>=.85)potential++;}
  if(ratio<1.23||ratio>3||density<(strong?.76:.68)||rw<36||rh<22)continue;
  if(strong&&!edgeStrength(cx,cy,co,si,u0,u1,v0,v1))continue;
  const uc=(u0+u1)/2,vc=(v0+v1)/2;
  found.push({cx:(cx+uc*co-vc*si)/w,cy:(cy+uc*si+vc*co)/h,w:rw*1.09/w,h:rh*1.12/h,angle:angle*180/Math.PI});
 }
 return {found,potential,joined};
 }
 const mask=new Uint8Array(w*h);for(let p=0;p<mask.length;p++){const i=p*4;if(distance(pixels[i],pixels[i+1],pixels[i+2])>=threshold)mask[p]=1}
 let {found,potential,joined}=variation<=30?components(mask):{found:[],potential:0,joined:false};
 // Run strong-edge luminance alternatives for partial multi-card detections too. Dark
 // cards may be below the background threshold even when several bright cards were found.
 if(!joined&&(!found.length||found.length>1||potential>found.length)){
  const alternate=[];for(const [cut,bright] of [[quantile(.70),true],[quantile(.86),true],[quantile(.30),false],[quantile(.14),false]]){
   if(cut<8||cut>247)continue;const m=new Uint8Array(w*h);for(let i=0;i<m.length;i++)if(bright?luma[i]>=cut:luma[i]<=cut)m[i]=1;
   for(const x of components(m,true).found){const same=alternate.find(y=>Math.abs(x.cx-y.cx)<Math.min(x.w,y.w)*.28&&Math.abs(x.cy-y.cy)<Math.min(x.h,y.h)*.28);if(same)same.votes++;else alternate.push({...x,votes:1})}
  }
  const overlap=(a,b)=>Math.abs(a.cx-b.cx)<(a.w+b.w)*.35&&Math.abs(a.cy-b.cy)<(a.h+b.h)*.35;
  if(!found.length){if(!alternate.some((a,i)=>alternate.slice(i+1).some(b=>overlap(a,b)))){found=alternate;potential=Math.max(potential,found.length)}else potential=2}
  else{
   const areas=found.map(c=>c.w*c.h).sort((a,b)=>a-b),median=areas[Math.floor(areas.length/2)];
   const extra=alternate.filter(x=>x.w*x.h>=median*.38&&x.w*x.h<=median*2.6&&!found.some(y=>overlap(x,y)));
   // Any competing extra boxes remain manual. Accept only isolated strong-edge candidates
   // with a card-sized footprint; existing crops are never replaced by weaker alternatives.
   for(const x of extra){if(extra.some(y=>y!==x&&overlap(x,y)))continue;found.push(x)}potential=Math.max(potential,found.length);
  }
 }

 // Textured wood and similar backgrounds can merge the global mask. Independently
 // detect bright card surfaces using intermediate luminance thresholds and closing
 // small text/texture gaps. Multiple isolated card-shaped components are stronger
 // evidence than a single scene-wide alternative. No brand-specific coordinates.
 if(!joined&&found.length<2){
  const bright=[];const low=quantile(.70),high=quantile(.86);
  if(high-low>=28){for(const cut of [Math.round(low+(high-low)*.70),Math.round(low+(high-low)*.88)]){
   let m=new Uint8Array(w*h);for(let i=0;i<m.length;i++)if(luma[i]>=cut)m[i]=1;
   // Separable 5px morphological closing bridges tiny typography gaps without joining spaced cards.
   for(const dilate of [true,false]){for(const stride of [1,w]){const pass=new Uint8Array(w*h);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const p=y*w+x;let value=dilate?0:1;for(let j=-2;j<=2;j++)value=dilate?value|m[p+j*stride]:value&m[p+j*stride];pass[p]=value}m=pass}}
   for(const x of components(m,true).found){const same=bright.find(y=>Math.abs(x.cx-y.cx)<Math.min(x.w,y.w)*.25&&Math.abs(x.cy-y.cy)<Math.min(x.h,y.h)*.25);if(same){same.votes++;if(x.w*x.h>same.w*same.h)Object.assign(same,x,{votes:same.votes})}else bright.push({...x,votes:1})}
  }}
  const repeated=bright.filter(x=>x.votes>=2),separate=repeated.length>=2&&repeated.every((a,i)=>repeated.slice(i+1).every(b=>Math.abs(a.cx-b.cx)>(a.w+b.w)*.43||Math.abs(a.cy-b.cy)>(a.h+b.h)*.43));
  if(separate){found=repeated.map(x=>({...x,h:Math.min(x.h*1.16,1),brightCore:true}));potential=Math.max(potential,found.length)}
 }

 // Edge-profile fallback for a shadowed, nearly axis-aligned card on a similar-colour textured surface.
 // Use long continuous adjacent edges, weak opposing edges and normal card geometry, not a single luminance cut.
 if(!found.length&&!joined){
  const smooth=new Float32Array(w*h),gx=new Float32Array(w*h),gy=new Float32Array(w*h),xs=new Float64Array(w),ys=new Float64Array(h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let sum=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)sum+=luma[(y+dy)*w+x+dx];smooth[y*w+x]=sum/9}
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){const p=y*w+x;gx[p]=Math.abs(smooth[p+2]-smooth[p-2]);gy[p]=Math.abs(smooth[p+2*w]-smooth[p-2*w]);xs[x]+=gx[p]/h;ys[y]+=gy[p]/w}
  function peaks(values){const out=[];for(const i of Array.from(values.keys()).sort((a,b)=>values[b]-values[a])){if(i<8||i>values.length-9||out.some(j=>Math.abs(j-i)<Math.max(8,values.length*.017)))continue;out.push(i);if(out.length===25)break}return out.sort((a,b)=>a-b)}
  function edge(axis,at,from,to){let sum=0,covered=0,n=0;for(let i=from+5;i<to-5;i+=3){let v=0;for(let offset=-2;offset<=2;offset++)v+=(axis==='x'?gx[i*w+at+offset]:gy[(at+offset)*w+i])/5;sum+=v;covered+=v>10?1:0;n++}return {mean:n?sum/n:0,cover:n?covered/n:0,len:to-from}}
  const xp=peaks(xs),yp=peaks(ys);let best=null;
  for(let xi=0;xi<xp.length;xi++)for(let xj=xi+1;xj<xp.length;xj++)for(let yi=0;yi<yp.length;yi++)for(let yj=yi+1;yj<yp.length;yj++){
   const x0=xp[xi],x1=xp[xj],y0=yp[yi],y1=yp[yj],rw=x1-x0,rh=y1-y0,ratio=rw/rh,area=rw*rh/(w*h);
   if(area<.065||area>.65||ratio<1.35||ratio>2.15)continue;
   const sides=[edge('x',x0,y0,y1),edge('x',x1,y0,y1),edge('y',y0,x0,x1),edge('y',y1,x0,x1)],strong=sides.map(e=>e.mean>=18&&e.cover>=.70);
   if(!(strong[0]||strong[1])||!(strong[2]||strong[3])||sides.some(e=>e.mean<3))continue;
   const score=sides.reduce((sum,e)=>sum+e.mean*e.cover*e.len/100,0)+Math.min(...sides.map(e=>e.mean))*2+35*(1-Math.abs(ratio-1.65));
   if(!best||score>best.score)best={score,cx:(x0+x1)/2/w,cy:(y0+y1)/2/h,w:rw*1.12/w,h:rh*1.18/h,angle:0};
  }
  if(best){delete best.score;found=[best];potential=Math.max(2,potential)}
 }
 return {boxes:found.sort((a,b)=>a.cy-b.cy||a.cx-b.cx),preview,joined,uncertain:potential>found.length||!found.length||variation>30,potential,sourceWidth:w0,sourceHeight:h0};
}
async function pixels(file,rotation=0,enhance=false,crop=null,high=false){
 const bitmap=await decode(file);
 const w=bitmap.width||bitmap.naturalWidth,h=bitmap.height||bitmap.naturalHeight;
 const cw=crop?crop.w*w:w,ch=crop?crop.h*h:h;
 const scale=Math.min(high==='tight'?3:crop?4:2,3000/Math.max(cw,ch),Math.max(1,(high?2600:1800)/Math.max(cw,ch)));
 const sw=Math.round(cw*scale),sh=Math.round(ch*scale),quarter=rotation%180!==0;
 const canvas=document.createElement('canvas');canvas.width=quarter?sh:sw;canvas.height=quarter?sw:sh;
 const ctx=canvas.getContext('2d',{willReadFrequently:enhance});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate((rotation-(crop?.angle||0))*Math.PI/180);
 ctx.drawImage(bitmap,-(crop?.cx??.5)*w*scale,-(crop?.cy??.5)*h*scale,w*scale,h*scale);bitmap.close?.();
 if(enhance){const data=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=data.data,hist=new Uint32Array(256);for(let i=0;i<pixels.length;i+=4){const v=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);hist[v]++}
  let lo=0,hi=255,acc=0;const tail=canvas.width*canvas.height*(high==='tight'?.0001:.02);
  while(lo<255&&(acc+=hist[lo])<tail)lo++;acc=0;while(hi>0&&(acc+=hist[hi])<tail)hi--;
  if(hi-lo>20){for(let i=0;i<pixels.length;i+=4){const v=Math.max(0,Math.min(255,Math.round((.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]-lo)*255/(hi-lo))));pixels[i]=pixels[i+1]=pixels[i+2]=v}ctx.putImageData(data,0,0)}
 }
 return canvas;
}
function thumbnail(canvas,max=420){const c=document.createElement('canvas'),s=Math.min(1,max/Math.max(canvas.width,canvas.height));c.width=Math.round(canvas.width*s);c.height=Math.round(canvas.height*s);c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}
function candidate(result){const confidence=Number(result?.data?.confidence),raw=result?.data?.text||'',data=core.scan(raw,{confidence}),identity=Boolean(data.company&&data.first_name&&data.last_name);return {raw,data,confidence:Number.isFinite(confidence)?confidence:0,identity,score:(Number.isFinite(confidence)?confidence:0)+(identity?8:0)}}

window.werkarCardScan={
 sectors:sectorLabels,
 mount(host,saveCard,showConflict,lookupCards,openMatch,canQrResource,prepareQrResource,confirmedScanCount){
  let queue=[],stopped=false,worker=null,running=false,batchSaving=false,epoch=0,batchResult='',batchReport=null,matchGeneration=0,matchTimer=null,audioContext=null,soundEnabled=true,notice=null,noticeFocus=null,noticeDoneCallback=null;
  try{soundEnabled=localStorage.getItem('werkar.scan.sound')!=='off'}catch{}
  host.replaceChildren();host.className='card-scan';
  element('h3',L.title,host);const build=element('small','Kartvizit / Card scan · R35',host);build.className='scan-build';build.dataset.scanBuild='R35';element('p',L.subtitle,host);element('p',L.limit,host);element('small',L.photoHint,host);
  const inputs=element('div',null,host);inputs.className='scan-inputs scan-picker-inputs';
  const cameraLabel=element('label',null,inputs);cameraLabel.className='scan-camera-label';
  const cameraCaption=element('span',null,cameraLabel);cameraCaption.className='scan-camera-caption';
  const cameraIcon=document.createElementNS('http://www.w3.org/2000/svg','svg');cameraIcon.setAttribute('viewBox','0 0 24 24');cameraIcon.setAttribute('width','32');cameraIcon.setAttribute('height','32');cameraIcon.setAttribute('aria-hidden','true');cameraIcon.setAttribute('data-icon','camera');cameraIcon.setAttribute('focusable','false');cameraIcon.setAttribute('fill','none');cameraIcon.setAttribute('stroke','currentColor');cameraIcon.setAttribute('stroke-width','1.8');cameraIcon.setAttribute('stroke-linecap','round');cameraIcon.setAttribute('stroke-linejoin','round');
  for(const [tag,attrs] of [['path',{d:'M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z'}],['circle',{cx:'12',cy:'13',r:'4'}]]){const shape=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))shape.setAttribute(k,v);cameraIcon.append(shape)}
  cameraCaption.append(cameraIcon);element('span',L.camera,cameraCaption);const camera=element('input',null,cameraLabel);camera.type='file';camera.accept='image/*';camera.setAttribute('capture','environment');camera.className='scan-native-picker';camera.setAttribute('aria-label',L.camera);
  const galleryLabel=element('label',null,inputs);galleryLabel.className='scan-file-label';const galleryCaption=element('span',L.choose,galleryLabel);galleryCaption.className='scan-camera-caption';window.werkarIcon?.(galleryCaption,'folder');const gallery=element('input',null,galleryLabel);gallery.type='file';gallery.accept='image/*';gallery.multiple=true;gallery.className='scan-native-picker';gallery.setAttribute('aria-label',L.choose);
  const pickerInfo=element('small',L.pickerHint,host);pickerInfo.className='scan-picker-hint';
  const selectionInfo=element('div',null,host);selectionInfo.className='scan-selection-info';selectionInfo.setAttribute('aria-live','polite');selectionInfo.setAttribute('aria-atomic','true');selectionInfo.textContent=L.noFiles;
  const language=element('select',null,element('label',L.language,inputs));for(const [id,name] of [['tur','Türkçe'],['eng','English'],['tur+eng','Türkçe + English'],['deu','Deutsch'],['deu+eng','Deutsch + English'],['fra','Français'],['fra+eng','Français + English']])language.add(new Option(name,id));language.value=({tr:"tur",en:"eng",de:"deu",fr:"fra"}[lang]||"eng");
  const status=element('p',L.waiting,host);status.setAttribute('role','status');
  const batchHost=element('section',null,host);batchHost.className='scan-batch';batchHost.hidden=true;
  const rowHost=element('div',null,host);rowHost.className='scan-queue';
  const controls=element('div',null,host);controls.className='scan-inputs';
  const run=button(controls,L.scan,()=>{armSound();start()});
  const soundLabel=element('label',null,controls);soundLabel.className='scan-sound-toggle';const sound=element('input',null,soundLabel);sound.type='checkbox';sound.checked=soundEnabled;sound.setAttribute('aria-label',L.soundToggle);element('span',L.soundToggle,soundLabel);sound.onchange=()=>{soundEnabled=sound.checked;try{localStorage.setItem('werkar.scan.sound',soundEnabled?'on':'off')}catch{}if(soundEnabled)armSound()};
  function armSound(){
   if(!soundEnabled)return;
   try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!audioContext||audioContext.state==='closed')audioContext=new C();if(audioContext.state==='suspended')Promise.resolve(audioContext.resume()).catch(()=>{})}catch{/* Visual notice never depends on audio. */}
  }
  function evidence(item){return {emailCandidates:item.data?.emailCandidates||[],phoneCandidates:item.data?.phoneCandidates||[]}}
  function countBody(body){const count=confirmedScanCount?.();return Number.isSafeInteger(count)?body+'\n'+L.noticeSessionCount+': '+count:body}
  function playNotice(kind){
   if(!soundEnabled||audioContext?.state!=='running')return;
   try{const notes=kind==='success'?[523,659]:kind==='duplicate'?[660,440]:kind==='error'?[392,330]:kind==='mixed'?[500,500]:[500];let start=audioContext.currentTime;
    for(const frequency of notes){const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(.055,start+.012);gain.gain.exponentialRampToValueAtTime(.001,start+.12);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(start);oscillator.stop(start+.13);oscillator.onended=()=>{try{oscillator.disconnect();gain.disconnect()}catch{}};start+=.16}
   }catch{/* Audio unavailable or blocked; visual notice stays visible. */}
  }
  function dismissNotice(restore=true){
   if(!notice)return;const dialog=notice,previous=noticeFocus,done=noticeDoneCallback;notice=null;noticeFocus=null;noticeDoneCallback=null;
   try{if(dialog.open&&typeof dialog.close==='function')dialog.close()}catch{}dialog.remove();
   if(restore&&done&&!stopped)try{done()}catch{}
   if(restore)try{const focus=previous?.isConnected&&!previous.disabled?previous:run?.isConnected&&!run.disabled?run:camera?.isConnected&&!camera.disabled?camera:null;focus?.focus({preventScroll:true})}catch{}
  }
  function announce(kind,title,body,onDismiss=null){
   if(stopped||!host.isConnected)return;
   if(notice?.dataset.noticeKind==='duplicate'&&kind!=='duplicate')return;
   dismissNotice(false);noticeFocus=document.activeElement;noticeDoneCallback=onDismiss;
   const dialog=element('dialog',null,host);notice=dialog;dialog.className='scan-result-dialog scan-notice-'+kind;dialog.dataset.noticeKind=kind;dialog.dataset.scanBuild='R35';dialog.setAttribute('role','alertdialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','scan-result-title');dialog.setAttribute('aria-describedby','scan-result-description');
   const heading=element('h3',null,dialog);heading.id='scan-result-title';
   const symbol=document.createElementNS('http://www.w3.org/2000/svg','svg');symbol.setAttribute('viewBox','0 0 24 24');symbol.setAttribute('aria-hidden','true');symbol.setAttribute('focusable','false');symbol.setAttribute('class','scan-result-icon');symbol.setAttribute('fill','none');symbol.setAttribute('stroke','currentColor');symbol.setAttribute('stroke-width','2.5');symbol.setAttribute('stroke-linecap','round');symbol.setAttribute('stroke-linejoin','round');
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',kind==='success'?'M5 12l5 5L20 7':kind==='mixed'?'M4 7h16M4 12h16M4 17h16':'M6 6l12 12M18 6L6 18');symbol.append(path);heading.append(symbol,document.createTextNode(title));const text=element('p',body,dialog);text.id='scan-result-description';element('small','R35',dialog).className='scan-build';const done=button(dialog,L.closeNotice,()=>dismissNotice());done.className='scan-notice-dismiss';
   dialog.addEventListener('cancel',e=>{e.preventDefault();dismissNotice()});
   try{if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.classList.add('scan-notice-fallback');dialog.setAttribute('open','')}}catch{dialog.classList.add('scan-notice-fallback');dialog.setAttribute('open','')}
   try{done.focus({preventScroll:true})}catch{}playNotice(kind);
  }
  function announceSingleMatch(item,explicitScan=false){
   if(queue.length!==1||['saved','duplicate-confirmed'].includes(item?.state))return;
   const result=item?.preflight?.status;
   if(result==='confirmed'&&item.noticeKind!=='duplicate'){item.noticeKind='duplicate';announce('duplicate',L.noticeDuplicate,countBody(item.preflight?.exactPhoto?L.noticeExactPhoto:L.noticeDuplicateBody),()=>finishDuplicate(item,true));return}
   if(!explicitScan||item.noticeKind==='duplicate')return;
   // Nonterminal review stays inline. Only a wholly unreadable image needs an initial dialog.
   const noText=!item?.raw?.trim();
   if(noText&&!item.qr&&!Object.values(item?.data||{}).some(v=>typeof v==='string'&&v.trim())){item.noticeKind='review';announce('review',L.noticeUnreadable,item.engineFailed?L.engineError:item.multiple&&!item.crop?L.skippedMulti:L.noticeUnreadableBody);return}
   reviewHint(item);
  }
  function reviewHint(item){
   const node=item.reviewHintNode;if(!node?.isConnected)return;
   const missing=['company','first_name','last_name'].filter(k=>!String(item.data?.[k]||'').trim());
   const detail=missing.length?L.noticeMissing+': '+missing.map(k=>L.fields[k]).join(', '):item.low?L.low:item.uncertain?L.possibleMiss:'';
   node.textContent=detail;node.hidden=!detail;
  }
  function announceBatch(){
   if(!batchReport||batchReport.noticeDone)return;batchReport.noticeDone=true;
   const counts={};for(const entry of batchReport.entries)counts[entry.status]=(counts[entry.status]||0)+1;
   const values=[[L.batchConfirmed,counts.duplicate],[L.reportUnreadable,counts.unreadable],[L.batchManual,counts.review],[L.reportExcluded,counts.excluded],[L.reportError,counts.error],[L.reportNotAttempted,counts.notAttempted],[L.reportAlready,counts.already]];
   const text=[t('Total cards','Toplam kart','Karten gesamt','Total cartes')+': '+batchReport.entries.length,L.reportSelected+': '+batchReport.selected,L.batchSaved+': '+(counts.saved||0),...values.filter(([,count])=>count>0).map(([label,count])=>label+': '+count)].join(' · ');
   const scope=reportScope(batchReport);
   const mixed=counts.saved>0&&counts.saved<batchReport.entries.length;announce(mixed?'mixed':counts.error||counts.notAttempted?'error':counts.saved?'success':counts.duplicate?'duplicate':'review',batchReport.single?t('Individual card result — photo summary','Tek kart işlem sonucu — fotoğraf özeti','Einzelkartenergebnis — Fotoübersicht','Résultat individuel — aperçu photo'):L.noticeBatch,text+'\n'+scope+'\n'+L.noticeBatchBody);
   if(mixed&&notice){const description=notice.querySelector('#scan-result-description');description.replaceChildren();element('span',t('Total cards','Toplam kart','Karten gesamt','Total cartes')+': '+batchReport.entries.length+' · '+L.reportSelected+': '+batchReport.selected+' · ',description);element('strong',L.batchSaved+': '+counts.saved,description).className='scan-count-saved';for(const [label,count] of values.filter(([,count])=>count>0)){element('span',' · ',description);element('strong',label+': '+count,description).className='scan-count-skipped'}element('span','\n'+scope+'\n'+L.noticeBatchBody,description)}
  }

  const close=button(controls,L.cancel,dispose);
  function dispose(){dismissNotice(false);try{audioContext?.close()?.catch(()=>{})}catch{}audioContext=null;stopped=true;epoch++;matchGeneration++;clearTimeout(matchTimer);queue=[];worker?.terminate().catch(()=>{});worker=null;host.replaceChildren()}
  function select(files){
   if(running||batchSaving||queue.some(x=>x.resourceReviewActive))return;stopped=false;dismissNotice(false);batchResult='';batchReport=null;matchGeneration++;clearTimeout(matchTimer);
   const valid=[...files].filter(x=>x.type.startsWith('image/')&&x.size<=12*1024*1024);
   if(valid.length!==files.length||valid.length>10){queue=[];selectionInfo.textContent=L.noFiles;status.textContent=valid.length>10?L.tooMany:L.error;render();return}
   queue=valid.map(f=>({file:f,name:f.name,raw:'',data:{},state:'pending',rotation:0}));selectionInfo.replaceChildren();if(valid.length){element('strong',L.selectedFiles+': '+valid.length,selectionInfo);if(valid.length===1)element('span',valid[0].name,selectionInfo);else{const chosen=element('details',null,selectionInfo);element('summary',valid[0].name+' +'+(valid.length-1),chosen);const list=element('ul',null,chosen);for(const f of valid)element('li',f.name,list)}}else selectionInfo.textContent=L.noFiles;status.textContent=valid.length?L.waiting:L.empty;render();
  }
  camera.onchange=()=>{select(camera.files);camera.value=''};gallery.onchange=()=>{select(gallery.files);gallery.value=''};
  async function start(){
   if(running||batchSaving||queue.some(x=>x.resourceReviewActive)||queue.length&&queue.every(x=>['saved','duplicate-confirmed'].includes(x.state)))return;if(!queue.length){status.textContent=L.empty;return;}
   running=true;status.textContent=L.processing;run.disabled=camera.disabled=gallery.disabled=language.disabled=true;const id=++epoch;
   try{
     const located=[];
     for(const item of queue){
      if(stopped||id!==epoch)return;
      if(item.state!=='pending'||item.located){located.push(item);continue}
      let detection={boxes:[],uncertain:true,potential:0};try{detection=await locateCards(item.file)}catch{}
      const {boxes,preview,uncertain,potential,joined,sourceWidth,sourceHeight}=detection;
      // The digest is eligible only for one confidently separated, unmodified original photo.
      let photoKey=null;if(queue.length===1&&boxes.length===1&&!uncertain&&potential<=1&&globalThis.crypto?.subtle){try{const digest=await crypto.subtle.digest('SHA-256',await item.file.arrayBuffer());photoKey=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')}catch{}}if(stopped||id!==epoch)return;
      if(boxes.length>1){for(const [i,crop] of boxes.entries())located.push({...item,name:item.name+' ('+(i+1)+'/'+boxes.length+')',crop,sourceWidth,sourceHeight,located:true,multiple:true,detectedCount:boxes.length,photoUncertain:uncertain,uncertain:Boolean(joined||boxes.some(other=>other!==crop&&Math.abs(other.cx-crop.cx)<Math.min(other.w,crop.w)*.5&&Math.abs(other.cy-crop.cy)<Math.min(other.h,crop.h)*.5)),original:preview})}
      else if(!boxes.length&&potential>1){located.push({...item,state:'error',sourceWidth,sourceHeight,low:true,located:true,uncertain:true,multiple:true,original:preview,detectedCount:0})}
      else located.push({...item,photoKey,crop:boxes[0]||null,sourceWidth,sourceHeight,located:true,detectedCount:boxes.length,uncertain,original:preview,multiple:potential>1});
     }
     if(located.length>10){status.textContent=L.tooMany;return}
     queue=located;render();if(!queue.some(item=>item.state==='pending')){status.textContent=L.possibleMiss;return}
     for(const item of queue){if(stopped||id!==epoch)return;if(item.state==='pending'&&!item.qrChecked){item.qrChecked=true;try{const qr=await decodeQR(item);if(stopped||id!==epoch)return;item.qr=qr}catch{item.qrFailed=true}}}
     for(const item of queue)item.qrRepeated=Boolean(item.qr?.raw&&queue.some(other=>item!==other&&item.file===other.file&&other.qr?.raw===item.qr.raw));
     const T=await loadOCR();if(stopped||id!==epoch)return;
     const base=new URL('.',libUrl).href;
     worker=await T.createWorker(language.value,1,{workerPath:base+'worker.min.js',corePath:base,langPath:base+'lang',workerBlobURL:false,cacheMethod:'none',logger:m=>{if(!stopped&&id===epoch)status.textContent=L.busy+' '+Math.round((m.progress||0)*100)+'%'}});
     if(stopped||id!==epoch){await worker.terminate();return}
     for(const item of queue){if(stopped||id!==epoch)break;if(item.state!=='pending')continue;
       try{
        const nameReads=[],corroboratedReads=[],emailReads=[],companyReads=[];
        async function pass(rotation,crop,enhance,psm,high=false){
         const img=await pixels(item.file,rotation,enhance,crop,high);
         try{await worker.setParameters({tessedit_pageseg_mode:String(psm),user_defined_dpi:'300'});const result=candidate(await worker.recognize(img));companyReads.push(result.data);nameReads.push(result.data.nameCandidates||[]);emailReads.push(...(result.data.emailCandidates||[]));if(result.data.corroboratedName)corroboratedReads.push(result.data.corroboratedName);return {...result,thumbnail:thumbnail(img,760),processedWidth:img.width,processedHeight:img.height,rotation,crop}}finally{img.width=img.height=1}
        }
        const base=item.rotation||0;
        let best=await pass(base,item.crop,false,11);
        const weak=()=>best.confidence<75||!best.identity;
        if(stopped||id!==epoch)break;
        if(weak()){const other=await pass((base+180)%360,item.crop,false,11);if(other.score>best.score)best=other}
        if(stopped||id!==epoch)break;
        if(weak()){for(const turn of [90,270]){const other=await pass((base+turn)%360,item.crop||null,false,11);if(other.score>best.score)best=other;if(!weak()||stopped||id!==epoch)break}}
        if(stopped||id!==epoch)break;
        if(weak()){const other=await pass(best.rotation,item.crop,false,6);if(other.score>best.score)best=other}
        if(stopped||id!==epoch)break;
        if(weak()){const other=await pass(best.rotation,item.crop,true,6);if(other.score>best.score)best=other}
        if(stopped||id!==epoch)break;
        if(language.value==='tur'&&(weak()||(!best.data.emailCandidates?.length&&(!best.data.phone&&!best.data.mobile||/\b[\w.-]+\.(?:com|net|org|tr)\b/i.test(best.raw)))||(!best.data.email&&/@|e[- ]?mail|e[- ]?posta/i.test(best.raw))||(!best.data.fax&&best.data.phoneCandidates?.length>1))){
         try{
          await worker.reinitialize('tur+eng',1);
          let recovered=await pass(best.rotation,item.crop,true,6,true),alternate=null;
          const sparse=weak()?await pass(best.rotation,item.crop,true,11,true):null;
          const sparseOriginal=weak()?await pass(best.rotation,item.crop,false,11,true):null;
          const tight=item.crop?.brightCore&&!item.manualCrop&&weak()&&Math.abs(item.crop.angle||0)<12?await pass(0,{...item.crop,angle:0,w:item.crop.w*.93,h:item.crop.h*.82},true,11,'tight'):null;
          const digits=v=>String(v||'').replace(/\D/g,'');
          const conflict=best.data.fax&&recovered.data.fax&&digits(best.data.fax)!==digits(recovered.data.fax);
          if(!recovered.data.emailCandidates?.length||conflict||(!best.data.fax&&!recovered.data.fax&&recovered.data.phoneCandidates?.length>1)){
           alternate=await pass(best.rotation,item.crop,false,3,true);
          }
          const reads=[best,recovered,...(sparse?[sparse]:[]),...(sparseOriginal?[sparseOriginal]:[]),...(tight?[tight]:[]),...(alternate?[alternate]:[])];
          for(const s of [sparse,sparseOriginal,tight].filter(Boolean))if(s.score>recovered.score||(!recovered.identity&&s.identity))recovered=s;
          const exactFax=reads.map(x=>x.data.fax).filter(Boolean);
          const faxCounts=new Map();for(const value of exactFax){const d=digits(value);faxCounts.set(d,(faxCounts.get(d)||0)+1)}
          const acceptedFax=exactFax.find(value=>faxCounts.get(digits(value))>=2);
          const finalFax=acceptedFax||(faxCounts.size===1?exactFax[0]:'')||'';
          if(alternate&&(alternate.score>recovered.score||(!recovered.data.emailCandidates?.length&&alternate.data.emailCandidates?.length)))recovered=alternate;
          if(!best.identity&&(recovered.score>best.score||recovered.identity)){best=recovered;item.recovered=true}
          if(best.identity){
           const extra={fax:finalFax};
           for(const key of ['emailCandidates','phoneCandidates','extensionCandidates'])extra[key]=[...new Set(reads.flatMap(x=>x.data[key]||[]))];
           if(!best.data.phone&&recovered.data.phone&&/\b(?:tel|telefon|phone|t)\s*[:.]/i.test(recovered.raw))extra.phone=recovered.data.phone;
           if(!best.data.mobile&&recovered.data.mobile)extra.mobile=recovered.data.mobile;
           const merged={...best.data,...extra};best={...best,data:{...merged,...core.assignEmails(merged,{confidence:best.confidence})}};item.recovered=true;item.recoveredRaw=[...new Set(reads.filter(x=>x!==reads[0]).map(x=>x.raw))].join('\n\n');
           const ext=extra.extensionCandidates;
           if(ext.length===1&&best.data.phone&&reads.filter(r=>r.data.extensionCandidates?.includes(ext[0])&&digits(r.data.phone)===digits(best.data.phone)).length>=2)best.data.notes=t('Extension','Dahili','Durchwahl','Poste')+': '+ext[0];
          }
         }catch{/* Preserve the already read Turkish candidate if optional recovery fails. */}finally{try{await worker.reinitialize('tur',1)}catch{}}
        }
        if(stopped||id!==epoch)break;
        // Only a single-card candidate can use a full-frame fallback; never combine split cards.
        
        if(stopped||id!==epoch)break;
        item.thumbnail=best.thumbnail;item.processedWidth=best.processedWidth;item.processedHeight=best.processedHeight;item.autoCrop=Boolean(best.crop);item.autoRotation=best.rotation!==base||Math.abs(best.crop?.angle||0)>3;item.rotation=best.rotation;
        item.raw=best.raw;item.data=best.data;item.confidence=best.confidence;item.low=best.confidence<65||!best.identity;
        {const votes=new Map();for(const reads of nameReads){const seen=new Set();for(const n of reads){const key=(n.first_name+' '+n.last_name).normalize('NFKC').toLocaleLowerCase('tr');if(seen.has(key))continue;seen.add(key);const old=votes.get(key);votes.set(key,{name:n,count:(old?.count||0)+1})}}const repeated=[...votes.values()].filter(x=>x.count>=2);const strong=new Map(corroboratedReads.map(n=>[(n.first_name+' '+n.last_name).normalize('NFKC').toLocaleLowerCase('tr'),n]));const selected=strong.size===1?[...strong.values()][0]:strong.size===0&&repeated.length===1?repeated[0].name:null;if(selected){const n=selected,existing=(best.data.first_name+' '+best.data.last_name).normalize('NFKC').toLocaleLowerCase('tr'),next=(n.first_name+' '+n.last_name).normalize('NFKC').toLocaleLowerCase('tr');if(existing!==next){item.data={...item.data,...n,emailCandidates:[...new Set([...(item.data.emailCandidates||[]),...emailReads])]};item.data={...item.data,...core.assignEmails(item.data)};item.low=true}}}
        const reviewedBrand=core.reviewBrand(item.data,companyReads,{low:item.low,confidence:item.confidence});item.data=reviewedBrand.data;item.low=reviewedBrand.requiresReview;
        if(item.low)item.data=core.verifiedContacts(item.data,companyReads);
        item.state='review'
       }catch{item.state='error';item.engineFailed=true;item.low=true}render();
     }
     await refreshMatches();
     status.textContent=L.uncertain;
   }catch{for(const item of queue){if(item.state==='pending'){item.state='error';item.engineFailed=true;item.low=true}}status.textContent=L.engineError;render()}
   finally{if(worker){try{await worker.terminate()}catch{}worker=null}if(!stopped){running=false;run.disabled=camera.disabled=gallery.disabled=language.disabled=false;render();if(queue.length===1)announceSingleMatch(queue[0],true);else if(batchReport?.preflightOnly)announceBatch()}}
  }
  async function cropEditor(item,host){
   if(running||batchSaving||queue.some(x=>x.resourceReviewActive)||!item.file)return;
   host.replaceChildren();element('p',L.cropGuide,host);
   const canvas=element('canvas',null,host);canvas.className='scan-crop-canvas';canvas.setAttribute('aria-label',L.cropGuide);const chosenStatus=element('p','',host);chosenStatus.setAttribute('role','status');element('h5',L.cropPreview,host);const zoom=element('canvas',null,host);zoom.className='scan-crop-preview';zoom.setAttribute('aria-label',L.cropPreview);const fine=element('details',null,host);fine.className='scan-crop-fine';element('summary',L.cropFine,fine);const controls=element('div',null,fine);controls.className='scan-crop-controls';
   const current=epoch;let bitmap;
   try{bitmap=await decode(item.file)}catch{if(host.isConnected)element('p',L.decodeError,host);return}
   if(current!==epoch||!host.isConnected||stopped){bitmap.close?.();return}
   const w=bitmap.width||bitmap.naturalWidth,h=bitmap.height||bitmap.naturalHeight,scale=Math.min(1,1800/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   const bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;const base=bg.getContext('2d');base.fillStyle='#fff';base.fillRect(0,0,bg.width,bg.height);base.drawImage(bitmap,0,0,bg.width,bg.height);bitmap.close?.();
   const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
   function bounds(crop){const a=(crop.angle||0)*Math.PI/180,rx=(Math.abs(Math.cos(a))*crop.w*w+Math.abs(Math.sin(a))*crop.h*h)/w*50,ry=(Math.abs(Math.sin(a))*crop.w*w+Math.abs(Math.cos(a))*crop.h*h)/h*50;return {left:clamp(crop.cx*100-rx),top:clamp(crop.cy*100-ry),right:clamp(crop.cx*100+rx),bottom:clamp(crop.cy*100+ry)}}
   let chosen=item.crop||null,region=chosen?bounds(chosen):{left:15,top:20,right:85,bottom:80};
   const candidates=queue.filter(x=>x.file===item.file&&x.crop).map(x=>x.crop);
   const edgeLabels={left:t('Left','Sol','Links','Gauche'),top:t('Top','Üst','Oben','Haut'),right:t('Right','Sağ','Rechts','Droite'),bottom:t('Bottom','Alt','Unten','Bas')};const fields={};
   function actualCrop(){return chosen||{cx:(region.left+region.right)/200,cy:(region.top+region.bottom)/200,w:(region.right-region.left)/100,h:(region.bottom-region.top)/100,angle:0}}
   const ctx=canvas.getContext('2d');function draw(){ctx.drawImage(bg,0,0);const {left,top,right,bottom}=region,x=left/100*canvas.width,y=top/100*canvas.height,r=right/100*canvas.width,b=bottom/100*canvas.height;ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(0,0,canvas.width,y);ctx.fillRect(0,b,canvas.width,canvas.height-b);ctx.fillRect(0,y,x,b-y);ctx.fillRect(r,y,canvas.width-r,b-y);ctx.strokeStyle='#31d47a';ctx.lineWidth=Math.max(2,canvas.width/280);ctx.strokeRect(x,y,r-x,b-y);const display=canvas.getBoundingClientRect(),radius=display.width?9*canvas.width/display.width:canvas.width/40;for(const [px,py] of [[x,y],[r,y],[x,b],[r,b]]){ctx.beginPath();ctx.arc(px,py,radius,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#146338';ctx.lineWidth=Math.max(2,radius/3);ctx.stroke()}
    for(const k of Object.keys(fields))fields[k].value=String(Math.round(region[k]));const crop=actualCrop(),cw=Math.max(1,crop.w*bg.width),ch=Math.max(1,crop.h*bg.height),z=Math.min(1,1000/Math.max(cw,ch));zoom.width=Math.max(1,Math.round(cw*z));zoom.height=Math.max(1,Math.round(ch*z));const zctx=zoom.getContext('2d');zctx.fillStyle='#fff';zctx.fillRect(0,0,zoom.width,zoom.height);zctx.translate(zoom.width/2,zoom.height/2);zctx.rotate(-(crop.angle||0)*Math.PI/180);zctx.drawImage(bg,-crop.cx*bg.width*z,-crop.cy*bg.height*z,bg.width*z,bg.height*z);chosenStatus.textContent=chosen?L.cropFound:L.cropManual;
   }
   for(const [key,label] of Object.entries(edgeLabels)){const input=element('input',null,element('label',label+' (%)',controls));input.type='number';input.min='0';input.max='100';input.step='1';input.dataset.cropEdge=key;fields[key]=input;input.addEventListener('change',()=>{let v=clamp(Number(input.value)||0);if(key==='left')v=Math.min(v,region.right-3);if(key==='right')v=Math.max(v,region.left+3);if(key==='top')v=Math.min(v,region.bottom-3);if(key==='bottom')v=Math.max(v,region.top+3);region[key]=v;chosen=null;draw()})}
   const point=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width*100),y:clamp((e.clientY-r.top)/r.height*100)}};
   let drag=null;canvas.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;e.preventDefault();const p=point(e),box=canvas.getBoundingClientRect(),dx=2200/box.width,dy=2200/box.height,nearX=k=>Math.abs(p.x-region[k])<=dx,nearY=k=>Math.abs(p.y-region[k])<=dy;const x=nearX('left')?'left':nearX('right')?'right':null,y=nearY('top')?'top':nearY('bottom')?'bottom':null;const inside=p.x>=region.left&&p.x<=region.right&&p.y>=region.top&&p.y<=region.bottom;drag={id:e.pointerId,p,start:{...region},chosen,mode:x&&y?'resize':inside?'move':'new',x,y,moved:false};try{canvas.setPointerCapture(e.pointerId)}catch{}});
   canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y,box=canvas.getBoundingClientRect();if(!drag.moved&&Math.hypot(dx*box.width/100,dy*box.height/100)<5)return;drag.moved=true;chosen=null;const s=drag.start;
    if(drag.mode==='resize'){region={...s};region[drag.x]=drag.x==='left'?clamp(s.left+dx,0,s.right-3):clamp(s.right+dx,s.left+3,100);region[drag.y]=drag.y==='top'?clamp(s.top+dy,0,s.bottom-3):clamp(s.bottom+dy,s.top+3,100)}else if(drag.mode==='move'){const x=clamp(dx,-s.left,100-s.right),y=clamp(dy,-s.top,100-s.bottom);region={left:s.left+x,right:s.right+x,top:s.top+y,bottom:s.bottom+y}}else region={left:Math.min(drag.p.x,p.x),right:Math.max(drag.p.x,p.x),top:Math.min(drag.p.y,p.y),bottom:Math.max(drag.p.y,p.y)};draw()});
   canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved){const p=point(e),hits=candidates.filter(c=>{const b=bounds(c);return p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom});if(hits.length===1){chosen=hits[0];region=bounds(chosen)}else if(!hits.length){chosen=null;const width=region.right-region.left,height=region.bottom-region.top,left=clamp(p.x-width/2,0,100-width),top=clamp(p.y-height/2,0,100-height);region={left,top,right:left+width,bottom:top+height}}draw()}drag=null});canvas.addEventListener('pointercancel',()=>{if(drag){region=drag.start;chosen=drag.chosen;drag=null;draw()}});
   const notice=element('p','',host);notice.setAttribute('role','status');
   function apply(add){
    if(running||batchSaving||stopped||current!==epoch)return;const {left,top,right,bottom}=region;
    if(right-left<3||bottom-top<3){notice.textContent=L.cropBad;return}
    if(add&&queue.length>=10){notice.textContent=L.tooMany;return}
    const target=!add&&chosen?queue.find(other=>other.file===item.file&&other.crop===chosen)||item:item;
    const overlap=queue.some(other=>other.file===item.file&&other.crop&&(other!==target||add)&&(()=>{const b=bounds(other.crop);const area=Math.max(0,Math.min(right,b.right)-Math.max(left,b.left))*Math.max(0,Math.min(bottom,b.bottom)-Math.max(top,b.top));return area>Math.min((right-left)*(bottom-top),(b.right-b.left)*(b.bottom-b.top))*.3})());if(overlap){notice.textContent=L.cropOverlap;return}
    if(!add&&target.data&&Object.values(target.data).some(Boolean)&&!window.confirm(L.rotateConfirm))return;
    const next=add?{file:item.file,name:item.file.name+' +',original:item.original,detectedCount:item.detectedCount,raw:'',data:{},state:'pending'}:target;
    next.crop=actualCrop();next.manualCrop=true;next.photoKey=null;next.located=true;next.multiple=Boolean(item.multiple||add);next.uncertain=false;next.rotation=0;next.raw='';next.data={};next.thumbnail=null;next.recoveredRaw=null;next.recovered=false;next.noticeKind=null;next.preflight=null;next.preflightPending=false;next.qr=null;next.qrChecked=false;next.qrFailed=false;next.autoCrop=false;next.autoRotation=false;next.state='pending';next.low=false;next.engineFailed=false;next.sourceWidth=w;next.sourceHeight=h;
    if(add)queue.push(next);render();start();
   }
   button(host,L.applyCrop,()=>apply(false));button(host,L.addCrop,()=>apply(true));button(host,L.closeCrop,()=>host.replaceChildren());draw();
  }
  const identityFields=new Set(['company','first_name','last_name','email','mobile','phone']);
  function matchBlocked(item){return Boolean(queue.some(x=>x.resourceReviewActive)||item.preflightPending||item.preflight?.status==='confirmed'||item.preflight?.status==='possible'||item.preflight?.status==='unavailable')}
  function matchNotice(item){
   const host=item.matchNode;if(!host?.isConnected)return;
   host.replaceChildren();host.hidden=true;
   if(item.preflightPending){element('p',L.preflightWaiting,host);host.hidden=false}
   else if(item.preflight?.status==='unavailable'){element('p',L.preflightUnavailable,host);button(host,L.preflightRetry,()=>scheduleMatches(item));host.hidden=false}
   else if(['confirmed','possible'].includes(item.preflight?.status)){
    element('strong',item.preflight.status==='confirmed'?L.preflightConfirmed:L.preflightPossible,host);host.hidden=false;
    for(const match of item.preflight.matches||[]){const line=element('div',null,host);element('span',[match.first_name,match.last_name,match.company].filter(Boolean).join(' · '),line);if(openMatch&&match.id)button(line,L.preflightOpen,()=>{Promise.resolve(openMatch(match.id)).catch(()=>element('p',L.preflightUnavailable,line))})}
   }
   if(item.saveNode?.isConnected){item.saveNode.disabled=running||batchSaving||matchBlocked(item)||item.saveNode.dataset.blocked==='true'}
  }
  function scheduleMatches(item){
   if(!lookupCards||stopped||running||batchSaving)return;
   // A deliberate identity edit after a review response may be checked again.
   // Never clear a duplicate or uncertain-write block this way.
   if(item.state==='review'&&item.reportReviewReason&&item.saveNode)delete item.saveNode.dataset.blocked;
   item.preflight=null;item.preflightPending=true;if(batchReport?.preflightOnly)batchReport=null;matchGeneration++;clearTimeout(matchTimer);matchNotice(item);renderBatch();
   matchTimer=setTimeout(()=>refreshMatches(),250);
  }
  async function refreshMatches(){
   if(!lookupCards||stopped)return;
   const selected=queue.filter(x=>x.state==='review'||x.state==='error'||x.state==='batch-review');
   if(!selected.length)return;
   const generation=++matchGeneration,id=epoch;
   for(const item of selected){item.preflightPending=true;matchNotice(item)}renderBatch();
   try{
    const result=await lookupCards(selected.map(item=>({...item.data})),selected.map(item=>item.photoKey||null));
    if(stopped||generation!==matchGeneration||id!==epoch)return;
    for(const [i,item] of selected.entries()){item.preflight=result[i]||{status:'unavailable'};item.preflightPending=false;if(item.state==='duplicate-confirmed'&&item.preflight.status==='confirmed'){item.duplicateMatches=(item.preflight.matches||[]).filter(x=>x.confirmed);renderDuplicateCard(item)}else if(queue.length>1&&item.preflight.status==='confirmed')finishDuplicate(item,false);else matchNotice(item)}
   }catch{if(stopped||generation!==matchGeneration||id!==epoch)return;for(const item of selected){item.preflight={status:'unavailable'};item.preflightPending=false;matchNotice(item)}}
   renderBatch();if(!running&&queue.length===1&&queue[0].preflight?.status==='confirmed'&&queue[0].state!=='duplicate-confirmed')announceSingleMatch(queue[0]);
  }
  const batchFields=['company','first_name','last_name','title','standard_title','sector','email','company_email','phone','mobile','fax','website','notes'];
  const batchDraft=item=>Object.fromEntries(batchFields.map(k=>[k,String(item.data?.[k]||'').trim()]));
  const digits=v=>String(v||'').replace(/\D/g,''),norm=v=>String(v||'').trim().normalize('NFKC').toLocaleLowerCase('tr').replace(/\s+/g,' ');
  function batchReason(item){
   if(item.preflight?.status==='confirmed'||item.state==='duplicate-confirmed')return L.batchConfirmed;
   if(item.preflight?.status==='possible')return L.preflightPossible;
   if(item.preflightPending||item.preflight?.status==='unavailable')return item.preflightPending?L.preflightWaiting:L.preflightUnavailable;
   if(item.state==='batch-review')return L.batchManual;
   if(item.state!=='review'||item.batchAttempted)return L.batchAlready;
   if(item.low||item.uncertain||!item.autoCrop||!Number.isFinite(item.confidence)||item.confidence<75||item.engineFailed)return L.batchLow;
   if(item.qr||item.qrRepeated||item.qrFailed)return L.batchQR;
   const d=batchDraft(item);
   if(!d.company||!d.first_name||!d.last_name||Object.entries({company:200,first_name:100,last_name:100,title:160,email:254,company_email:254,phone:60,mobile:60,fax:60,website:400,notes:1000}).some(([k,max])=>d[k].length>max)||[d.email,d.company_email].some(e=>e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))||[d.phone,d.mobile,d.fax].some(p=>p&&(!/^[+0-9 ().-]+$/.test(p)||digits(p).length<7||digits(p).length>15)))return L.batchFields;
   if(d.website){try{const value=/^https?:\/\//i.test(d.website)?d.website:'https://'+d.website;const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!url.hostname.includes('.')||/\s/.test(d.website)||url.href.length>400)return L.batchFields}catch{return L.batchFields}}
   if((item.data.emailCandidates||[]).some(e=>![d.email,d.company_email].map(norm).includes(norm(e)))||(item.data.phoneCandidates||[]).some(p=>![d.phone,d.mobile,d.fax].map(digits).includes(digits(p)))||(item.data.extensionCandidates||[]).some(e=>!d.notes.includes(e)))return L.batchUnresolved;
   for(const other of queue){if(other===item||other.state==='saved'||other.state!=='review')continue;const b=batchDraft(other);if(norm(d.company)===norm(b.company)&&norm(d.first_name)===norm(b.first_name)&&norm(d.last_name)===norm(b.last_name)||(d.email&&norm(d.email)===norm(b.email))||(digits(d.mobile).length>=7&&digits(d.mobile)===digits(b.mobile)))return L.batchDuplicate}
   return '';
  }
  function preflightLabel(item){
   if(item.duplicateLabel)return item.duplicateLabel;
   const found=item.preflight?.matches?.find(x=>x.confirmed)||item.preflight?.matches?.[0];
   return found?[item.name,[found.first_name,found.last_name,found.company].filter(Boolean).join(' · ')].filter(Boolean).join(' — '):[item.name,item.data?.company&&(item.low?t('Company candidate','Firma adayı','Firmenkandidat','Entreprise candidate')+': '+item.data.company:item.data.company)].filter(Boolean).join(' — ');
  }
  // Outcomes are cumulative only within the current in-memory card selection.
  // A confirmed save is never demoted to 'previously processed', and a mere
  // attempt (including an ambiguous response) is never counted as saved.
  function reportScope(report){
   return L.reportCumulative+(report.operationSelected!==report.selected?' '+L.reportThisOperation+': '+report.operationSelected+'.':'');
  }
  function makePhotoReport(operationSelected,entries,extra={}){
   return {selected:queue.filter(item=>item.reportSelected).length,operationSelected,entries,...extra};
  }
  function photoEntry(item){
   const name=preflightLabel(item),result=(status,reason='')=>({name,status,reason});
   if(item.state==='saved')return result('saved');
   if(item.preflight?.status==='confirmed'||item.state==='duplicate-confirmed')return result('duplicate');
   if(item.state==='batch-error'||item.state==='conflict')return result('error',item.batchMessage||L.failed);
   if(item.preflight?.status==='possible'||item.state==='batch-review'||item.reportReviewReason)return result('review',item.reportReviewReason||item.batchMessage||L.preflightPossible);
   if(item.low||item.engineFailed||item.state==='error')return result('unreadable',batchReason(item));
   if(item.reportNotAttempted)return result('notAttempted');
   if(item.batchAttempted)return result('already',batchReason(item));
   const reason=batchReason(item);
   return reason?result('review',reason):result('excluded');
  }
  function renderReport(){
   if(!batchReport)return;
   const {selected,entries}=batchReport,counts={};for(const entry of entries)counts[entry.status]=(counts[entry.status]||0)+1;
   const report=element('section',null,batchHost);report.className='scan-batch-report';
   const labels={saved:L.batchSaved,duplicate:L.batchConfirmed,unreadable:L.reportUnreadable,review:L.batchManual,excluded:L.reportExcluded,error:L.reportError,notAttempted:L.reportNotAttempted,already:L.reportAlready};
   const total=element('p',[t('Total cards','Toplam kart','Karten gesamt','Total cartes')+': '+entries.length,L.reportSelected+': '+selected,...Object.keys(labels).map(k=>labels[k]+': '+(counts[k]||0))].join(' · '),report);total.setAttribute('role','status');element('small',reportScope(batchReport),report);
   const skipped=entries.filter(x=>x.status!=='saved'),details=element('details',null,report);details.open=Boolean(skipped.length);element('summary',L.reportTitle+' ('+skipped.length+')',details);
   const list=element('ul',null,details);
   for(const entry of skipped){const row=element('li',null,list);element('strong',entry.name,row);element('span',' — '+labels[entry.status]+(entry.reason?' · '+entry.reason:''),row);const i=entries.indexOf(entry),item=queue[i];if(item&&item.file&&['unreadable','review','excluded'].includes(entry.status)){if(item.thumbnail){const img=element('img',null,row);img.src=item.thumbnail;img.alt=L.processed;img.className='scan-report-thumbnail'}const retry=button(row,L.assisted,()=>{const crop=item.cardNode?.querySelector('.scan-assisted-button');if(crop&&!crop.disabled){crop.scrollIntoView({block:'center'});crop.click()}});retry.className='scan-report-retry'}}
  }
  function renderBatch(){
   batchHost.replaceChildren();batchHost.hidden=queue.length<2||running;if(batchHost.hidden)return;
   element('h4',L.batchHeading,batchHost);element('p',L.batchCheck,batchHost);
   const eligible=queue.filter(item=>!batchReason(item)),selected=eligible.filter(item=>!item.batchOptOut),preflightDuplicates=queue.filter(x=>(x.preflight?.status==='confirmed'||x.state==='duplicate-confirmed')&&x.state!=='saved');
   if(!batchReport&&!eligible.length&&!batchSaving&&queue.every(x=>x.state!=='pending'&&!x.preflightPending)){
    batchReport=makePhotoReport(0,queue.map(photoEntry),{preflightOnly:true});
   }else if(batchReport?.preflightOnly&&eligible.length)batchReport=null;
   const count=element('p',L.batchEligible+': '+selected.length+' / '+eligible.length+' · '+L.batchConfirmed+': '+preflightDuplicates.length+' · '+L.batchSkipped+': '+(queue.filter(x=>!['saved','duplicate-confirmed','batch-error'].includes(x.state)&&x.preflight?.status!=='confirmed'&&Boolean(batchReason(x))).length),batchHost);count.setAttribute('role','status');
   if(batchSaving)element('p',L.batchWorking,batchHost);
   if(batchResult){const result=element('p',batchResult,batchHost);result.setAttribute('role','status')}
   if(!batchSaving)renderReport();
   const list=element('div',null,batchHost);list.className='scan-batch-list';
   for(const [index,item] of queue.entries()){
    const row=element('label',null,list);row.className='scan-batch-row';const reason=batchReason(item),d=batchDraft(item);
    if(!reason){const choice=element('input',null,row);choice.type='checkbox';choice.checked=!item.batchOptOut;choice.disabled=batchSaving;choice.dataset.batchSelect=String(index);choice.onchange=()=>{item.batchOptOut=!choice.checked;renderBatch()}}
    element('span',(index+1)+'. '+([d.first_name,d.last_name].filter(Boolean).join(' ')||item.duplicateLabel||item.name)+(d.company?' · '+d.company:'')+(reason?' — '+reason:''),row);
   }
   if(!eligible.length||batchSaving||queue.some(x=>x.resourceReviewActive))return;
   const label=element('label',null,batchHost);label.className='scan-batch-row';const review=element('input',null,label);review.type='checkbox';review.dataset.batchReview='true';element('span',L.batchReview,label);
   const save=button(batchHost,L.batchSave,()=>{if(review.checked){armSound();saveBatch(selected)}});save.disabled=true;save.dataset.batchSave='true';review.onchange=()=>{save.disabled=!review.checked||!selected.length};
  }
  async function saveBatch(selection){
   if(running||batchSaving||stopped||queue.some(x=>x.resourceReviewActive)||!selection.length)return;
   const id=epoch,items=selection.filter(x=>!batchReason(x));
   if(!items.length){renderBatch();return}
   for(const item of items){item.reportSelected=true;item.reportNotAttempted=false}
   const reportEntries=new Map(queue.map(item=>[item,items.includes(item)?{name:preflightLabel(item),status:'notAttempted',reason:''}:photoEntry(item)]));
   batchReport=makePhotoReport(items.length,[...reportEntries.values()]);
   batchSaving=true;run.disabled=camera.disabled=gallery.disabled=language.disabled=close.disabled=true;batchResult='';render();
   let saved=0,duplicates=0,manual=0,failed=false;
   try{
    for(const item of items){
     if(stopped||id!==epoch)break;
     if(batchReason(item)){manual++;Object.assign(reportEntries.get(item),{status:'review',reason:batchReason(item)});continue}
     item.batchAttempted=true;item.reportReviewReason='';try{
      const result=await saveCard(batchDraft(item),{batch:true,scanner:true,evidence:evidence(item)});
      if(stopped||id!==epoch)break;
      if(result==='duplicate'){const snap={...item.data};if(lookupCards)try{const [match]=await lookupCards([snap]);if(!stopped&&id===epoch&&match?.status==='confirmed')item.preflight=match}catch{}finishDuplicate(item,false);duplicates++;Object.assign(reportEntries.get(item),{status:'duplicate',reason:''});continue}
      if(result==='review'){item.state='batch-review';item.batchMessage=L.batchExistingReview;manual++;Object.assign(reportEntries.get(item),{status:'review',reason:L.batchExistingReview});continue}
      if(result!=='saved'){item.state='batch-error';item.batchMessage=L.noticeErrorBody;failed=true;Object.assign(reportEntries.get(item),{status:'error',reason:L.noticeErrorBody});break}
      saved++;Object.assign(reportEntries.get(item),{name:item.name,status:'saved',reason:''});clearSaved(item);
     }catch(error){
      if(stopped||id!==epoch)break;
      item.state='batch-error';item.conflict=error;item.batchMessage=L.failed;failed=true;Object.assign(reportEntries.get(item),{status:'error',reason:L.failed});break;
     }
    }
   }finally{if(!stopped&&id===epoch){for(const item of items)if(reportEntries.get(item).status==='notAttempted')item.reportNotAttempted=true;batchSaving=false;run.disabled=camera.disabled=gallery.disabled=language.disabled=close.disabled=false;batchResult=t('Selected-card result','Seçilen kartların sonucu','Ergebnis der ausgewählten Karten','Résultat des cartes choisies')+' · '+L.batchSaved+': '+saved+' · '+L.batchNotSaved+': '+(items.length-saved)+(failed?' · '+L.batchStopped:'');render();announceBatch()}}
  }
  function readyState(){
   const done=queue.length>0&&queue.every(x=>['saved','duplicate-confirmed'].includes(x.state));
   if(done&&!running&&!batchSaving&&!queue.some(x=>x.resourceReviewActive)){run.disabled=true;if(queue.some(x=>x.state==='duplicate-confirmed'))status.textContent=L.noticeNext}
   else if(!running&&!batchSaving&&!queue.some(x=>x.resourceReviewActive))run.disabled=false;
  }
  function finishDuplicate(item,redraw=true){
   if(!queue.includes(item)||stopped)return;
   if(item.state!=='duplicate-confirmed'){
    const confirmed=(item.preflight?.matches||[]).filter(x=>x.confirmed);
    if(confirmed.length)item.duplicateMatches=confirmed;
    item.duplicateLabel=preflightLabel(item);
    if(['https','catalog'].includes(item.qr?.type)&&item.qr.reference&&!item.qrRepeated)item.resourceReference={type:item.qr.type,reference:item.qr.reference};
    item.state='duplicate-confirmed';item.raw='';item.data={};item.file=null;item.thumbnail=null;item.original=null;item.recoveredRaw=null;item.qr=null;item.preflightPending=false;
   }
   if(redraw){render();readyState()}else if(!running&&!batchSaving)renderDuplicateCard(item);
  }
  function renderDuplicateCard(item){
   if(item.resourceReviewActive)return;
   let card=item.terminalNode;
   if(!card?.isConnected){const outer=item.cardNode;if(!outer?.isConnected)return;outer.replaceChildren();element('h4',item.name,outer);card=element('section',null,outer);card.className='scan-duplicate-terminal';item.terminalNode=card}
   card.replaceChildren();element('strong',L.noticeDuplicate,card);
   const matches=item.duplicateMatches||[];
   for(const match of matches){const person=[match.first_name,match.last_name,match.company].filter(Boolean).join(' · ');if(person)element('p',person,card);if(openMatch&&match.id){const view=button(card,L.preflightOpen,()=>Promise.resolve(openMatch(match.id)).catch(()=>element('p',L.preflightUnavailable,card)));view.className='scan-duplicate-view'} }
   if(queue.length===1)element('p',L.noticeNext,card);
   const target=element('div',null,card);target.className='scan-qr-resource-host';resourceAction(item,card,target);
  }
  function singlePhotoResult(item,status='saved',reason=''){
   if(queue.length<2)return;
   item.reportSelected=true;item.reportNotAttempted=false;item.reportReviewReason=status==='review'?reason:'';
   batchResult='';
   // Use only the file/crop label for a successful card. The raw OCR and
   // personal fields are released by clearSaved; no extra copy is retained.
   batchReport=makePhotoReport(1,queue.map(other=>other===item?{name:status==='saved'?item.name:preflightLabel(item),status,reason}:photoEntry(other)),{single:true});
  }
  function clearSaved(item){if(['https','catalog'].includes(item.qr?.type)&&item.qr.reference&&!item.qrRepeated)item.resourceReference={type:item.qr.type,reference:item.qr.reference};item.resourceReviewActive=false;item.state='saved';item.raw='';item.data={};item.file=null;item.thumbnail=null;item.original=null;item.recoveredRaw=null;item.qr=null;item.preflight=null;item.preflightPending=false}
  function resourceAction(item,actions,target){
   const ref=item.resourceReference||(!item.qrRepeated&&['https','catalog'].includes(item.qr?.type)&&item.qr.reference?{type:item.qr.type,reference:item.qr.reference}:null);
   if(!ref||!canQrResource?.()||!prepareQrResource)return;
   const action=button(actions,L.qrResource,async()=>{
    if(running||batchSaving||stopped||queue.some(x=>x.resourceReviewActive)||!target.isConnected||!canQrResource?.())return;
    action.disabled=true;item.resourceReviewActive=true;run.disabled=camera.disabled=gallery.disabled=language.disabled=close.disabled=true;for(const x of queue)matchNotice(x);renderBatch();target.replaceChildren();
    let busy=false;
    const reviewClose=button(target,L.qrResourceClose,()=>{if(busy)return;target.replaceChildren();item.resourceReviewActive=false;action.disabled=false;run.disabled=camera.disabled=gallery.disabled=language.disabled=close.disabled=false;for(const x of queue)matchNotice(x);renderBatch();readyState();if(item.state==='duplicate-confirmed')renderDuplicateCard(item)});
    const body=element('div',null,target);element('p',L.preflightWaiting,body);
    try{await prepareQrResource(ref,body,value=>{busy=!!value;reviewClose.disabled=busy})}catch{if(body.isConnected){body.replaceChildren();element('p',L.qrResourceFailed,body)}}

   });action.className='scan-qr-resource-action';action.disabled=running||batchSaving;
  }
  function render(){
   renderBatch();rowHost.replaceChildren();queue.forEach((item,index)=>{
    const card=element('article',null,rowHost);card.className='scan-card';item.cardNode=card;element('h4',(index+1)+' · '+item.name,card);
    if(item.state==='pending'){element('p',L.waiting,card);return}
    if(item.state==='duplicate-confirmed'){const result=element('section',null,card);result.className='scan-duplicate-terminal';item.terminalNode=result;renderDuplicateCard(item);return}
    if(item.state==='saved'){element('p',L.saved,card);const target=element('div',null,card);target.className='scan-qr-resource-host';resourceAction(item,card,target);return}
    if(item.batchMessage)element('p',item.batchMessage,card).className='scan-quality-warning';
    const matchHost=element('section',null,card);matchHost.className='scan-preflight';matchHost.setAttribute('role','alert');item.matchNode=matchHost;
    if(item.state==='error'&&item.engineFailed)element('p',L.engineError,card);
    if(item.multiple&&item.crop)element('small',L.splitHint,card);
    if(typeof item.detectedCount==='number'&&item.original){element('small',L.detected+' '+item.detectedCount,card).className='scan-detected-count';const source=element('details',null,card);element('summary',L.original,source);const img=element('img',null,source);img.src=item.original;img.alt=L.original;img.className='scan-thumbnail'}
    if(item.uncertain||item.photoUncertain)element('p',L.possibleMiss,card).className='scan-quality-warning';
    if(item.autoCrop)element('small',item.manualCrop?L.cropMode:L.autoCrop,card).className='scan-auto-crop';else if(item.multiple&&!item.crop)element('p',L.skippedMulti,card).className='scan-quality-warning';else if(item.located&&item.state!=='error'&&!item.multiple)element('small',L.cropUncertain,card);
    if(item.autoRotation)element('small',L.autoDirection,card).className='scan-auto-direction';
    if(item.thumbnail){element('small',L.processed+(item.processedWidth?' · '+item.processedWidth+' × '+item.processedHeight+' px':''),card).className='scan-processed-label';const image=element('img',null,card);image.className='scan-thumbnail scan-processed';image.src=item.thumbnail;image.alt=L.processed;const zoom=button(card,L.enlarge,()=>{const larger=image.classList.toggle('scan-zoomed');zoom.textContent=larger?L.reduce:L.enlarge});zoom.className='scan-zoom'}
    if(item.sourceWidth)element('small',L.original+' · '+item.sourceWidth+' × '+item.sourceHeight+' px',card);
    if(item.file){const cropHost=element('div',null,card);cropHost.className='scan-assisted-host';const cropButton=button(card,L.assisted,()=>cropEditor(item,cropHost));cropButton.className='scan-assisted-button';cropButton.disabled=running||batchSaving;card.insertBefore(cropButton,cropHost)}
    if(item.recovered)element('small',L.recovered,card);
    if(typeof item.confidence==='number')element('small',L.confidence+': '+Math.round(item.confidence)+'/100',card);
    if(item.low)element('p',L.low,card).className='scan-quality-warning';if(item.state==='review'&&!item.raw.trim())element('p',L.noText,card).className='scan-quality-warning';
    let rotateControl=null;
    if(item.file&&!(item.multiple&&!item.crop)){const rotate=button(card,L.rotate,()=>{if(running||batchSaving||queue.some(x=>x.resourceReviewActive)||!window.confirm(L.rotateConfirm))return;item.rotation=(item.rotation+90)%360;item.photoKey=null;item.raw='';item.data={};item.state='pending';item.thumbnail=null;item.recoveredRaw=null;item.recovered=false;item.noticeKind=null;item.preflight=null;item.preflightPending=false;item.qr=null;item.qrChecked=false;item.qrFailed=false;render();start()});rotate.className='scan-rotate';rotate.disabled=running||batchSaving;rotateControl=rotate}
    const hint=element('p',null,card);hint.className='scan-quality-warning scan-review-hint';hint.setAttribute('role','status');item.reviewHintNode=hint;reviewHint(item);
    const form=element('form',null,card);
    const qrResourceHost=element('div',null,card);qrResourceHost.className='scan-qr-resource-host';
    for(const key of ['company','first_name','last_name','title','email','company_email','mobile','phone','fax','website','notes']){const label=L.fields[key],wrap=element('label',label,form);wrap.dataset.field=key;const input=element(key==='notes'?'textarea':'input',null,wrap);input.name=key;input.value=item.data[key]||'';if(['company','first_name','last_name'].includes(key))input.required=true;if(key==='email'||key==='company_email')input.type='email';if(['phone','mobile','fax'].includes(key))input.type='tel';input.oninput=()=>{item.data[key]=input.value;reviewHint(item);if(identityFields.has(key))scheduleMatches(item);renderBatch()}}
    if(item.qr&&window.werkarCardQr){
     const qr=element('section',null,form);qr.className='scan-qr-review';form.firstElementChild.before(qr);
     element('h5',L.qrHeading+' · '+L.qrTypes[item.qr.type],qr);element('p',L.qrSource,qr);
     if(item.qr.reference){element('strong',item.qr.reference,qr);resourceAction(item,qr,qrResourceHost)}
     const parsed=item.qr,changes=window.werkarCardQr.changes(parsed,item.data),selected={};
     if(changes.identityConflict)element('p',L.qrConflict,qr);if(item.qrRepeated)element('p',L.qrRepeated,qr);
     for(const [key,value] of Object.entries(parsed.fields)){
      const row=element('label',null,qr);row.className='scan-qr-option';
      if(!item.qrRepeated&&Object.hasOwn(changes.proposed,key)){const checkbox=element('input',null,row);checkbox.type='checkbox';checkbox.checked=false;checkbox.dataset.qrField=key;selected[key]=checkbox}
      element('span',L.fields[key]+': '+value+(Object.hasOwn(changes.conflicts,key)?' — '+L.qrExisting:''),row);
     }
     if(Object.keys(selected).length)button(qr,L.qrApply,()=>{
      if(running||item.qrRepeated||!window.confirm(L.qrConfirm))return;
      const current=Object.fromEntries(new FormData(form)),safe=window.werkarCardQr.changes(parsed,current);
      if(safe.identityConflict){render();return}
      for(const [key,v] of Object.entries(safe.proposed))if(selected[key]?.checked&&!form.elements[key].value){item.data[key]=v;form.elements[key].value=v;if(key==='title')item.data.standard_title=core.suggestTitle(v)}
      render();scheduleMatches(item);
     });
     if(parsed.warnings.length)element('p',L.qrWarnings,qr);
     if(parsed.raw){const raw=element('details',null,qr);element('summary',L.qrRaw,raw);const value=element('pre',parsed.raw,raw);value.setAttribute('aria-label',L.qrRaw)}
    }else if(item.qrFailed){element('p',L.qrReadFail,card)}else if(!item.crop){element('small',L.qrSkipped,card)}
    if(item.data.companyCandidates?.length){const wrap=form.elements.company.parentElement,choices=element('select',null,wrap);choices.setAttribute('aria-label',t('Printed brand or company candidate','Basılı marka veya firma adayı','Gedruckter Marken- oder Firmenkandidat','Marque ou entreprise candidate imprimée'));choices.add(new Option(t('Choose the printed company name','Basılı firma adını seçin','Gedruckten Firmennamen wählen','Choisir le nom imprimé'),''));for(const company of item.data.companyCandidates)choices.add(new Option(company,company));choices.value=item.data.company||'';choices.onchange=()=>{if(!choices.value)return;form.elements.company.value=choices.value;item.data.company=choices.value;scheduleMatches(item);renderBatch()};element('small',t('Brand is not a verified legal company name. Review before saving.','Marka, doğrulanmış ticari unvan değildir. Kaydetmeden önce kontrol edin.','Marke ist kein bestätigter juristischer Firmenname. Vor dem Speichern prüfen.','La marque n’est pas une raison sociale vérifiée. Vérifiez avant d’enregistrer.'),wrap)}
    if(item.low&&item.data.websiteCandidates?.length){const wrap=form.elements.website.parentElement,choices=element('select',null,wrap);choices.setAttribute('aria-label',L.fields.website);choices.add(new Option(L.unknown,''));for(const value of item.data.websiteCandidates)choices.add(new Option(value,value));choices.value=item.data.website||'';choices.onchange=()=>{form.elements.website.value=choices.value;item.data.website=choices.value;renderBatch()};element('small',t('Review differing website readings','Farklı web sitesi okumalarını kontrol edin','Abweichende Website-Lesungen prüfen','Vérifier les lectures de site différentes'),wrap)}
    if(item.data.emailCandidates?.length){
     const mailReview=element('div',null,form);mailReview.className='scan-email-review';form.elements.email.parentElement.before(mailReview);
     element('p',L.emailChoices,mailReview);
     const selectors={};
     function assign(key,value){form.elements[key].value=value;item.data[key]=value;selectors[key].value=value;if(identityFields.has(key))scheduleMatches(item);renderBatch()}
     for(const key of ['email','company_email']){
      const wrap=form.elements[key].parentElement,choices=element('select',null,wrap);selectors[key]=choices;choices.setAttribute('aria-label',L.fields[key]);choices.add(new Option(L.unknown,''));for(const email of item.data.emailCandidates)choices.add(new Option(email,email));choices.value=item.data[key]||'';choices.onchange=()=>assign(key,choices.value);
      if(item.data[key])element('small',L.emailAssigned,wrap);
     }
     for(const email of item.data.emailCandidates){const row=element('div',null,mailReview);row.className='scan-email-option';element('strong',email,row);const actions=element('div',null,row);button(actions,L.emailToPerson,()=>assign('email',email));button(actions,L.emailToFirm,()=>assign('company_email',email));}
    }else if(item.state==='review'){const note=element('p',L.noEmail,form);note.className='scan-email-review';form.elements.email.parentElement.before(note)}
    if(item.data.phoneCandidates?.length&&(item.low||item.recovered||item.data.phoneCandidates.length>1)){
     element('small',L.phoneChoices,form);
     for(const key of ['phone','mobile','fax']){const wrap=form.elements[key].parentElement,choices=element('select',null,wrap);choices.setAttribute('aria-label',L.fields[key]);choices.add(new Option(L.unknown,''));for(const number of item.data.phoneCandidates)choices.add(new Option(number,number));choices.value=item.data[key]||'';choices.onchange=()=>{form.elements[key].value=choices.value;item.data[key]=choices.value;if(identityFields.has(key))scheduleMatches(item);renderBatch()}}
    }
    for(const key of ['mobile','fax','website'])if(!item.data[key])element('small',L.unreadField,form.elements[key].parentElement);
    if(item.data.extensionCandidates?.length){const hint=element('small',L.extensionLabel,form);for(const extension of item.data.extensionCandidates)button(hint,extension,()=>{const note=form.elements.notes;const token=t('Extension','Dahili','Durchwahl','Poste')+': '+extension;if(!note.value.split(' · ').includes(token))note.value=[note.value,token].filter(Boolean).join(' · ');item.data.notes=note.value;renderBatch()})}
    const group=element('label',t('Standard title (suggestion; review)','Standart unvan (öneri; kontrol edin)','Standardfunktion (Vorschlag; prüfen)','Fonction standard (suggestion ; vérifier)'),form);
    const standard=element('select',null,group);standard.name='standard_title';standard.add(new Option(L.unknown,''));for(const [id,display] of Object.entries(core.titleLabels(lang)))standard.add(new Option(display,id));standard.value=item.data.standard_title||'';form.elements.title.parentElement.after(group);standard.onchange=()=>item.data.standard_title=standard.value;
    form.elements.title.addEventListener('input',()=>{standard.value=core.suggestTitle(form.elements.title.value);item.data.standard_title=standard.value});
    if(item.low&&item.data.titleCandidates?.length){const wrap=form.elements.title.parentElement,choices=element('select',null,wrap);choices.setAttribute('aria-label',L.fields.title);choices.add(new Option(L.unknown,''));for(const value of item.data.titleCandidates)choices.add(new Option(value,value));choices.value=item.data.title||'';choices.onchange=()=>{form.elements.title.value=choices.value;form.elements.title.dispatchEvent(new Event('input'));renderBatch()};}
    const sector=element('select',null,element('label',L.sector,form));sector.name='sector';sector.add(new Option(L.unknown,''));for(const [id,display] of Object.entries(sectorLabels))sector.add(new Option(display,id));sector.value=item.data.sector||'';sector.onchange=()=>item.data.sector=sector.value;
    if(item.data.sectorEvidence)element('small',item.data.sectorEvidence==='multiple'?L.multiple:L.sector+': '+item.data.sectorEvidence,card);
    const rawPanel=element('details',null,card);rawPanel.className='scan-raw';if(item.low&&item.raw.trim())rawPanel.open=true;element('summary',L.text,rawPanel);
    if(rotateControl)rawPanel.append(rotateControl);
    const txt=element('textarea',null,rawPanel);txt.value=item.raw;txt.maxLength=15000;txt.setAttribute('aria-label',L.text);if(item.recoveredRaw){const recovery=element('textarea',null,element('label',L.recovered,rawPanel));recovery.value=item.recoveredRaw;recovery.readOnly=true}
    const rescan=button(rawPanel,L.rescan,()=>{if(running||batchSaving||queue.some(x=>x.resourceReviewActive)||!window.confirm(L.rotateConfirm))return;item.raw=txt.value;item.data={...core.scan(item.raw),notes:item.data.notes};item.state='review';render();scheduleMatches(item)});rescan.disabled=running||batchSaving;txt.disabled=running||batchSaving;
    element('p',L.uncertain,card);const feedback=element('p','',card);feedback.setAttribute('role','status');
    const review=element('label',null,form);review.className='scan-review';const checkbox=element('input',null,review);checkbox.type='checkbox';checkbox.required=true;checkbox.disabled=running||batchSaving;review.append(document.createTextNode(L.verified));
    const save=element('button',L.use,form);save.type='submit';item.saveNode=save;save.disabled=running||batchSaving;if(item.state==='duplicate-confirmed'){save.disabled=true;save.dataset.blocked='true'}if(item.state==='conflict'||item.state==='batch-error'){save.disabled=true;save.dataset.blocked='true';if(showConflict)showConflict(item.conflict,feedback)}
    form.addEventListener('change',()=>{if(!batchSaving)renderBatch()});
    if(running||batchSaving)for(const control of form.elements)control.disabled=true;
    form.onsubmit=async e=>{e.preventDefault();if(stopped||running||batchSaving||item.saving||matchBlocked(item)||save.dataset.blocked==='true')return;item.saving=true;armSound();save.disabled=true;try{const result=await saveCard(Object.fromEntries(new FormData(form)),{photoKey:item.photoKey||null,scanner:true,evidence:evidence(item)});if(result==='duplicate'){feedback.textContent=L.duplicate;item.noticeKind='duplicate';save.dataset.blocked='true';singlePhotoResult(item,'duplicate');renderBatch();announce('duplicate',L.noticeDuplicate,countBody(L.noticeDuplicateBody),()=>finishDuplicate(item,true));refreshMatches().catch(()=>{});return}if(result==='review'||result==='review-firm'||result==='review-person'){const reason=result==='review-firm'?L.noticeFirmMatch:result==='review-person'?L.preflightPossible:L.noticeSaveBlocked;feedback.textContent=reason;save.dataset.blocked='true';singlePhotoResult(item,'review',reason);renderBatch();announce('review',L.noticeReview,reason);refreshMatches().catch(()=>{});return}if(result!=='saved'){feedback.textContent=L.noticeErrorBody;save.dataset.blocked='true';item.state='batch-error';item.batchMessage=L.noticeErrorBody;singlePhotoResult(item,'error',L.noticeErrorBody);renderBatch();announce('error',L.noticeError,countBody(L.noticeErrorBody));return}if(queue.length>1){singlePhotoResult(item);clearSaved(item);render();announceBatch()}else{clearSaved(item);render();announce('success',L.noticeSaved,countBody(L.noticeSavedBody))}}catch(error){if(!stopped&&feedback.isConnected){const handled=showConflict?await showConflict(error,feedback):false;if(handled){save.dataset.blocked='true';item.state='conflict';item.conflict=error}else {feedback.textContent=L.noticeErrorBody;save.dataset.blocked='true';item.state='batch-error';item.batchMessage=L.noticeErrorBody}const personDuplicate=error?.code==='directory-person-duplicate'&&!error?.createdCompanyId;if(personDuplicate&&error.existingId)item.duplicateMatches=[{id:error.existingId}];singlePhotoResult(item,personDuplicate?'duplicate':'error',personDuplicate?'':error?.createdCompanyId?L.noticeCompanyPartial:L.noticeErrorBody);renderBatch();announce(personDuplicate?'duplicate':'error',personDuplicate?L.noticeDuplicate:L.noticeError,countBody(personDuplicate?L.noticeDuplicateBody:error?.createdCompanyId?L.noticeCompanyPartial:L.noticeErrorBody),personDuplicate?()=>finishDuplicate(item,true):null)}}finally{item.saving=false;save.disabled=matchBlocked(item)||save.dataset.blocked==='true'}};
    matchNotice(item);
   });readyState();
  }
  return {dispose};
 }
};
})();
