(()=>{"use strict";
const keys=["title","token","connect","new","code","name","country","city","type","residential","commercial","industrial","other","currency","responsible","save","list","status","logout"],dict={"tr":["Proje yönetimi","Yönetici erişim anahtarı","Bağlan","Yeni proje oluştur","Proje kodu","Proje adı","Ülke kodu (ISO)","Şehir","Proje türü","Konut","Ticari","Endüstriyel","Diğer","Ana para birimi (ISO)","Proje sorumlusu","Projeyi kaydet","Projeler","Durum","Çıkış"],"de":["Projektverwaltung","Administrator-Zugangsschlüssel","Verbinden","Neues Projekt erstellen","Projektcode","Projektname","Ländercode (ISO)","Stadt","Projekttyp","Wohnbau","Gewerbe","Industrie","Sonstige","Basiswährung (ISO)","Projektverantwortlicher","Projekt speichern","Projekte","Status","Abmelden"],"fr":["Gestion de projets","Jeton d’accès administrateur","Connexion","Créer un nouveau projet","Code projet","Nom du projet","Code pays (ISO)","Ville","Type de projet","Résidentiel","Commercial","Industriel","Autre","Devise de référence (ISO)","Responsable du projet","Enregistrer","Projets","Statut","Déconnexion"]};let saved="";try{saved=localStorage.getItem("werkarLang")}catch{}const requested=new URLSearchParams(location.search).get("lang");const lang=[requested,saved,"en"].find(x=>["en","tr","de","fr"].includes(x));document.documentElement.lang=lang;window.werkarRequestedLanguage=lang;try{localStorage.setItem("werkarLang",lang)}catch{}if(dict[lang])document.querySelectorAll("[data-t]").forEach(el=>{const i=keys.indexOf(el.dataset.t);if(i>=0)el.textContent=dict[lang][i]});


const masterKeys=["suppliers","suppliers.name","suppliers.country_code","suppliers.city","suppliers.website","suppliers.contact_name","suppliers.email","suppliers.phone","products","products.sku","products.name","products.category","products.model","products.technical_specs","products.catalogue_url","products.image_url","save"],masterDict={"tr":["Tedarikçiler","Firma adı *","Ülke kodu *","Şehir *","İnternet sitesi","Yetkili kişi","E-posta","Telefon","Ürünler","Ürün kodu *","Ürün adı *","Ürün grubu *","Model","Teknik özellikler","Katalog bağlantısı","Görsel bağlantısı","Kaydet"],"de":["Lieferanten","Firmenname *","Ländercode *","Stadt *","Website","Kontaktperson","E-Mail","Telefon","Produkte","Artikelnummer *","Produktname *","Kategorie *","Modell","Technische Daten","Katalog-URL","Bild-URL","Speichern"],"fr":["Fournisseurs","Nom de société *","Code pays *","Ville *","Site web","Contact","Courriel","Téléphone","Produits","Référence *","Nom du produit *","Catégorie *","Modèle","Caractéristiques techniques","URL du catalogue","URL de l’image","Enregistrer"]};
if(masterDict[lang])document.querySelectorAll("[data-master]").forEach(el=>{const i=masterKeys.indexOf(el.dataset.master);if(i>=0)el.textContent=masterDict[lang][i]});
const uiTranslations={"Compliance":["Uygunluk belgeleri","Konformität","Conformité"],"Project products":["Proje ürünleri","Projektprodukte","Produits du projet"],"Supplier products":["Tedarikçi ürünleri","Lieferantenprodukte","Produits fournisseurs"],"Product":["Ürün","Produkt","Produit"],"Project":["Proje","Projekt","Projet"],"Supplier":["Tedarikçi","Lieferant","Fournisseur"],"Market country":["Hedef ülke","Zielland","Pays cible"],"Requirement":["Gereklilik","Anforderung","Exigence"],"Evidence URL":["Belge bağlantısı","Nachweis-URL","URL du justificatif"],"Quantity":["Miktar","Menge","Quantité"],"Unit":["Birim","Einheit","Unité"],"Supplier reference":["Tedarikçi referansı","Lieferantenreferenz","Référence fournisseur"],"Record saved.":["Kayıt tamamlandı.","Datensatz gespeichert.","Enregistrement effectué."],"Record saved; list refresh failed.":["Kayıt tamamlandı; liste yenilenemedi.","Gespeichert; Liste konnte nicht aktualisiert werden.","Enregistré ; actualisation impossible."],"Project saved.":["Proje kaydedildi.","Projekt gespeichert.","Projet enregistré."],"Project saved; list refresh failed.":["Proje kaydedildi; liste yenilenemedi.","Projekt gespeichert; Aktualisierung fehlgeschlagen.","Projet enregistré ; actualisation impossible."],"Project service is not configured.":["Proje servisi yapılandırılmamış.","Projektdienst nicht konfiguriert.","Service projet non configuré."],"Request failed":["İşlem başarısız.","Anfrage fehlgeschlagen.","Échec de la requête."]};Object.assign(uiTranslations,{"Quotations":["Teklifler","Angebote","Devis"],"Quotation lines":["Teklif kalemleri","Angebotspositionen","Lignes de devis"],"Export costs":["İhracat giderleri","Exportkosten","Coûts d’exportation"],"Quotation comparison":["Teklif karşılaştırması","Angebotsvergleich","Comparaison des devis"],"Quotation decisions":["Teklif kararları","Angebotsentscheidungen","Décisions sur les devis"],"Purchase orders":["Satın alma siparişleri","Bestellungen","Bons de commande"],"Shipments":["Sevkiyatlar","Sendungen","Expéditions"],"Shipment packages":["Sevkiyat paketleri","Packstücke","Colis"],"Shipment documents":["Sevkiyat belgeleri","Versanddokumente","Documents d’expédition"],"Shipment events":["Sevkiyat hareketleri","Versandereignisse","Événements d’expédition"],"Shipment summary":["Sevkiyat özeti","Versandübersicht","Résumé d’expédition"],"Historical exchange rates":["Tarihsel döviz kurları","Historische Wechselkurse","Taux de change historiques"],"Project costs":["Proje maliyetleri","Projektkosten","Coûts du projet"],"Historical conversions":["Tarihsel kur dönüşümleri","Historische Umrechnungen","Conversions historiques"],"Reference exchange rate lookup":["Referans kur sorgulama","Referenzkursabfrage","Recherche du taux de référence"],"Project cost report":["Proje maliyet raporu","Projektkostenbericht","Rapport des coûts du projet"],"Executive dashboard":["Yönetim panosu","Managementübersicht","Tableau de bord de direction"],"Project and supplier activity":["Proje ve tedarikçi faaliyetleri","Projekt- und Lieferantenaktivität","Activité des projets et fournisseurs"],"Consolidated financial report":["Konsolide finansal rapor","Konsolidierter Finanzbericht","Rapport financier consolidé"],"User management":["Kullanıcı yönetimi","Benutzerverwaltung","Gestion des utilisateurs"],"Quotation readiness":["Teklif hazırlık kontrolü","Angebotsprüfung","Vérification du devis"],"Access audit":["Erişim denetimi","Zugriffsprüfung","Audit des accès"],"Technical and financial review":["Teknik ve finansal inceleme","Technische und finanzielle Prüfung","Examen technique et financier"],"Final approval readiness":["Nihai onay uygunluğu","Prüfung der endgültigen Freigabe","Vérification de l’approbation finale"]});Object.assign(uiTranslations,{"Quotation":["Teklif","Angebot","Devis"],"Quotation reference":["Teklif referansı","Angebotsreferenz","Référence du devis"],"Quotation date":["Teklif tarihi","Angebotsdatum","Date du devis"],"Valid until":["Geçerlilik tarihi","Gültig bis","Valable jusqu’au"],"Currency":["Para birimi","Währung","Devise"],"Named place":["Belirlenen teslim yeri","Benannter Ort","Lieu convenu"],"Unit price":["Birim fiyat","Stückpreis","Prix unitaire"],"Notes":["Notlar","Notizen","Notes"],"Cost type":["Gider türü","Kostenart","Type de coût"],"Amount":["Tutar","Betrag","Montant"],"Included in price":["Fiyata dahil","Im Preis enthalten","Inclus dans le prix"],"First quotation":["İlk teklif","Erstes Angebot","Premier devis"],"Second quotation":["İkinci teklif","Zweites Angebot","Deuxième devis"],"Decision":["Karar","Entscheidung","Décision"],"Reason":["Gerekçe","Begründung","Motif"],"Purchase order":["Satın alma siparişi","Bestellung","Bon de commande"],"Shipment reference":["Sevkiyat referansı","Sendungsreferenz","Référence d’expédition"],"Origin country":["Menşe ülke","Ursprungsland","Pays d’origine"],"Destination country":["Varış ülkesi","Zielland","Pays de destination"],"Destination place":["Varış yeri","Zielort","Lieu de destination"],"Transport mode":["Taşıma şekli","Transportart","Mode de transport"],"Carrier":["Taşıyıcı","Frachtführer","Transporteur"],"Tracking reference":["Takip referansı","Sendungsverfolgung","Référence de suivi"],"Planned departure":["Planlanan çıkış","Geplante Abfahrt","Départ prévu"],"Planned arrival":["Planlanan varış","Geplante Ankunft","Arrivée prévue"],"Shipment":["Sevkiyat","Sendung","Expédition"],"Package reference":["Paket referansı","Packstückreferenz","Référence du colis"],"Length (cm)":["Uzunluk (cm)","Länge (cm)","Longueur (cm)"],"Width (cm)":["Genişlik (cm)","Breite (cm)","Largeur (cm)"],"Height (cm)":["Yükseklik (cm)","Höhe (cm)","Hauteur (cm)"],"Gross weight (kg)":["Brüt ağırlık (kg)","Bruttogewicht (kg)","Poids brut (kg)"],"Document type":["Belge türü","Dokumentart","Type de document"],"Document reference":["Belge referansı","Dokumentreferenz","Référence du document"],"Event":["Hareket","Ereignis","Événement"],"Actual date":["Gerçekleşen tarih","Tatsächliches Datum","Date réelle"],"Rate date":["Kur tarihi","Kursdatum","Date du taux"],"Source currency":["Kaynak para birimi","Ausgangswährung","Devise source"],"Target currency":["Hedef para birimi","Zielwährung","Devise cible"],"Exchange rate":["Döviz kuru","Wechselkurs","Taux de change"],"Source name":["Kaynak adı","Quellenname","Nom de la source"],"Source reference":["Kaynak referansı","Quellenreferenz","Référence de la source"],"Transaction date":["İşlem tarihi","Transaktionsdatum","Date de transaction"],"Cost basis":["Maliyet türü","Kostenbasis","Base de coût"],"Reference":["Referans","Referenz","Référence"],"Cost":["Maliyet","Kosten","Coût"],"Reporting currency":["Rapor para birimi","Berichtswährung","Devise du rapport"],"Verified identity subject":["Doğrulanmış kimlik tanımlayıcısı","Verifizierte Identitätskennung","Identifiant d’identité vérifié"],"Display name":["Görünen ad","Anzeigename","Nom affiché"],"Filter loaded records":["Yüklenen kayıtları filtrele","Geladene Datensätze filtern","Filtrer les enregistrements"],"Review type":["İnceleme türü","Prüfungsart","Type d’examen"],"Outcome":["Sonuç","Ergebnis","Résultat"],"Evidence reference":["Kanıt referansı","Nachweisreferenz","Référence du justificatif"],"Compare":["Karşılaştır","Vergleichen","Comparer"],"Show summary":["Özeti göster","Übersicht anzeigen","Afficher le résumé"],"Look up CAD rate":["CAD kuru sorgula","CAD-Kurs abfragen","Rechercher le taux CAD"],"Use in rate form":["Kur formunda kullan","Im Kursformular verwenden","Utiliser dans le formulaire"],"Show report":["Raporu göster","Bericht anzeigen","Afficher le rapport"],"Refresh indicators":["Göstergeleri yenile","Kennzahlen aktualisieren","Actualiser les indicateurs"],"Refresh performance report":["Performans raporunu yenile","Leistungsbericht aktualisieren","Actualiser le rapport de performance"],"Export CSV":["CSV dışa aktar","CSV exportieren","Exporter en CSV"],"Refresh users":["Kullanıcıları yenile","Benutzer aktualisieren","Actualiser les utilisateurs"],"Create disabled account":["Pasif hesap oluştur","Deaktiviertes Konto erstellen","Créer un compte désactivé"],"Check readiness":["Uygunluğu kontrol et","Bereitschaft prüfen","Vérifier la préparation"],"Refresh access history":["Erişim geçmişini yenile","Zugriffsverlauf aktualisieren","Actualiser l’historique des accès"],"Load reviews":["İncelemeleri yükle","Prüfungen laden","Charger les examens"],"Record review":["İncelemeyi kaydet","Prüfung speichern","Enregistrer l’examen"],"Check independent approval":["Bağımsız onayı kontrol et","Unabhängige Freigabe prüfen","Vérifier l’approbation indépendante"],"Final approval unavailable":["Nihai onay kullanılamıyor","Endgültige Freigabe nicht verfügbar","Approbation finale indisponible"]});Object.assign(uiTranslations,{"packing":["Sandıklama","Verpackung","Emballage"],"insurance":["Sigorta","Versicherung","Assurance"],"freight":["Nakliye","Fracht","Fret"],"customs":["Gümrük","Zoll","Douane"],"tax":["Vergi","Steuer","Taxe"],"local_delivery":["Yerel teslimat","Lokale Zustellung","Livraison locale"],"other":["Diğer","Sonstige","Autre"],"product":["Ürün","Produkt","Produit"],"installation":["Montaj","Montage","Installation"],"estimated":["Tahmini","Geschätzt","Estimé"],"actual":["Gerçekleşen","Tatsächlich","Réel"],"road":["Karayolu","Straße","Route"],"sea":["Denizyolu","See","Mer"],"air":["Havayolu","Luft","Air"],"rail":["Demiryolu","Schiene","Rail"],"multimodal":["Çok modlu","Multimodal","Multimodal"],"invoice":["Fatura","Rechnung","Facture"],"packing_list":["Çeki listesi","Packliste","Liste de colisage"],"transport":["Taşıma","Transport","Transport"],"origin":["Menşe","Ursprung","Origine"],"quality":["Kalite","Qualität","Qualité"],"delivery":["Teslimat","Lieferung","Livraison"],"production":["Üretim","Produktion","Production"],"quality_review":["Kalite kontrolü","Qualitätsprüfung","Contrôle qualité"],"packed":["Paketlendi","Verpackt","Emballé"],"dispatched":["Sevk edildi","Versandt","Expédié"],"cancelled":["İptal edildi","Storniert","Annulé"],"Received":["Alındı","Erhalten","Reçu"],"Reviewed":["İncelendi","Geprüft","Examiné"],"Rejected":["Reddedildi","Abgelehnt","Rejeté"],"Passed":["Başarılı","Bestanden","Validé"],"Failed":["Başarısız","Nicht bestanden","Échoué"],"Yes":["Evet","Ja","Oui"],"No":["Hayır","Nein","Non"],"project_manager":["Proje yöneticisi","Projektleiter","Chef de projet"],"procurement":["Satın alma","Einkauf","Achats"],"logistics":["Lojistik","Logistik","Logistique"],"finance":["Finans","Finanzen","Finance"],"auditor":["Denetçi","Prüfer","Auditeur"],"Roles":["Roller","Rollen","Rôles"],"Status":["Durum","Status","Statut"],"Action":["İşlem","Aktion","Action"],"Name":["Ad","Name","Nom"],"Estimated":["Tahmini","Geschätzt","Estimé"],"Actual":["Gerçekleşen","Tatsächlich","Réel"],"Variance":["Sapma","Abweichung","Écart"],"Missing conversions":["Eksik kur dönüşümleri","Fehlende Umrechnungen","Conversions manquantes"],"Sign in through the configured company identity provider.":["Şirket kimlik sağlayıcısı üzerinden oturum açın.","Melden Sie sich über den Identitätsanbieter des Unternehmens an.","Connectez-vous via le fournisseur d’identité de l’entreprise."]});Object.assign(uiTranslations,{"Unauthorized":["Oturum doğrulanamadı","Nicht authentifiziert","Authentification requise"],"Forbidden":["Erişim yetkiniz yok","Zugriff verweigert","Accès refusé"],"Invalid origin":["Geçersiz istek kaynağı","Ungültiger Anfrageursprung","Origine de requête invalide"],"Database unavailable":["Veri tabanı kullanılamıyor","Datenbank nicht verfügbar","Base de données indisponible"],"Method not allowed":["İşleme izin verilmiyor","Methode nicht erlaubt","Méthode non autorisée"],"Invalid JSON":["Geçersiz veri biçimi","Ungültiges JSON","JSON invalide"],"Invalid payload":["Geçersiz işlem verisi","Ungültige Nutzdaten","Données invalides"],"Not found":["Kayıt bulunamadı","Nicht gefunden","Introuvable"],"Project not found":["Proje bulunamadı","Projekt nicht gefunden","Projet introuvable"],"Quotation not found":["Teklif bulunamadı","Angebot nicht gefunden","Devis introuvable"],"Record not found":["Kayıt bulunamadı","Datensatz nicht gefunden","Enregistrement introuvable"],"Duplicate record":["Mükerrer kayıt","Doppelter Datensatz","Enregistrement en double"],"Invalid rate":["Geçersiz döviz kuru","Ungültiger Wechselkurs","Taux de change invalide"],"Invalid cost":["Geçersiz maliyet","Ungültige Kostenangabe","Coût invalide"],"Matching historical rate required":["İşlem tarihine uygun kur gerekli","Passender historischer Kurs erforderlich","Taux historique correspondant requis"],"Reference provider unavailable":["Kur sağlayıcısına erişilemiyor","Referenzanbieter nicht verfügbar","Fournisseur de référence indisponible"],"No published rate for requested date":["İstenen tarihte yayımlanmış kur yok","Kein veröffentlichter Kurs für das Datum","Aucun taux publié pour cette date"],"Final approval not enabled":["Nihai onay etkin değil","Endgültige Freigabe nicht aktiviert","Approbation finale non activée"],"Accepted quotation required":["Onaylanmış teklif gerekli","Akzeptiertes Angebot erforderlich","Devis accepté requis"],"Quotation changed":["Teklif değişti","Angebot geändert","Devis modifié"],"The request could not be completed.":["İşlem tamamlanamadı.","Anfrage konnte nicht abgeschlossen werden.","La requête n’a pas pu être traitée."]});Object.assign(uiTranslations,{"Recorded subtotals":["Kayıtlı ara toplamlar","Erfasste Zwischensummen","Sous-totaux enregistrés"],"Missing conversions":["Eksik kur dönüşümleri","Fehlende Umrechnungen","Conversions manquantes"],"Report completeness has not been verified.":["Rapor bütünlüğü doğrulanmadı.","Vollständigkeit des Berichts nicht geprüft.","Exhaustivité du rapport non vérifiée."],"Completeness not verified.":["Bütünlük doğrulanmadı.","Vollständigkeit nicht geprüft.","Exhaustivité non vérifiée."],"Updated":["Güncellendi","Aktualisiert","Actualisé"],"Date basis":["Tarih esası","Datumsgrundlage","Base de date"],"Financial totals unavailable.":["Finansal toplamlar mevcut değil.","Finanzsummen nicht verfügbar.","Totaux financiers indisponibles."],"Expired quotations":["Süresi dolan teklifler","Abgelaufene Angebote","Devis expirés"],"Unresolved document records":["Çözümlenmemiş belge kayıtları","Offene Dokumenteinträge","Documents non résolus"],"Record checks passed.":["Kayıt kontrolleri başarılı.","Datensatzprüfungen bestanden.","Contrôles des enregistrements réussis."],"Missing or invalid records.":["Eksik veya geçersiz kayıtlar.","Fehlende oder ungültige Datensätze.","Enregistrements manquants ou invalides."],"Final approval remains disabled.":["Nihai onay devre dışı kalmaya devam ediyor.","Endgültige Freigabe bleibt deaktiviert.","Approbation finale toujours désactivée."],"Eligibility checks passed.":["Uygunluk kontrolleri başarılı.","Eignungsprüfung bestanden.","Contrôles d’éligibilité réussis."],"Eligibility checks failed.":["Uygunluk kontrolleri başarısız.","Eignungsprüfung fehlgeschlagen.","Contrôles d’éligibilité échoués."],"Final approval unavailable.":["Nihai onay kullanılamıyor.","Endgültige Freigabe nicht verfügbar.","Approbation finale indisponible."],"Current reviews passed.":["Güncel incelemeler başarılı.","Aktuelle Prüfungen bestanden.","Examens actuels validés."],"Stale reviews":["Güncelliğini yitirmiş incelemeler","Veraltete Prüfungen","Examens obsolètes"],"Final approval disabled.":["Nihai onay devre dışı.","Endgültige Freigabe deaktiviert.","Approbation finale désactivée."],"technical":["Teknik","Technisch","Technique"],"financial":["Finansal","Finanziell","Financier"],"Disable":["Devre dışı bırak","Deaktivieren","Désactiver"],"Activate":["Etkinleştir","Aktivieren","Activer"],"Save roles":["Rolleri kaydet","Rollen speichern","Enregistrer les rôles"],"Account created (disabled).":["Hesap oluşturuldu (pasif).","Konto erstellt (deaktiviert).","Compte créé (désactivé)."]});Object.assign(uiTranslations, {
  "Sign in through the configured company identity provider.": [
    "Yapılandırılmış kurumsal giriş yöntemiyle oturum açın.",
    "Melden Sie sich über den konfigurierten Unternehmens-Identitätsanbieter an.",
    "Connectez-vous avec le fournisseur d’identité configuré pour votre organisation."
  ],
  "Final approval is disabled until individual authorization and completeness checks are available.": [
    "Kişisel yetkilendirme ve eksiksizlik kontrolleri hazır olana kadar nihai onay devre dışıdır.",
    "Die endgültige Freigabe bleibt deaktiviert, bis individuelle Berechtigungen und Vollständigkeitsprüfungen verfügbar sind.",
    "L’approbation finale reste désactivée tant que les autorisations individuelles et les contrôles d’exhaustivité sont indisponibles."
  ],
  "Purchase order creation is disabled pending final approval controls.": [
    "Nihai onay kontrolleri hazır olana kadar satın alma siparişi oluşturulamaz.",
    "Bestellungen können erst nach Einrichtung der endgültigen Freigabekontrollen erstellt werden.",
    "La création de bons de commande est désactivée en attendant les contrôles d’approbation finale."
  ],
  "Indicator": [
    "Gösterge",
    "Kennzahl",
    "Indicateur"
  ],
  "Count": [
    "Adet",
    "Anzahl",
    "Nombre"
  ],
  "Projects": [
    "Projeler",
    "Projekte",
    "Projets"
  ],
  "Code": [
    "Kod",
    "Code",
    "Code"
  ],
  "Orders": [
    "Siparişler",
    "Bestellungen",
    "Commandes"
  ],
  "Overdue shipments": [
    "Geciken sevkiyatlar",
    "Überfällige Sendungen",
    "Expéditions en retard"
  ],
  "Suppliers": [
    "Tedarikçiler",
    "Lieferanten",
    "Fournisseurs"
  ],
  "Country": [
    "Ülke",
    "Land",
    "Pays"
  ],
  "Operational risks": [
    "Operasyonel riskler",
    "Betriebsrisiken",
    "Risques opérationnels"
  ],
  "Time (UTC)": [
    "Saat (UTC)",
    "Zeit (UTC)",
    "Heure (UTC)"
  ],
  "User": [
    "Kullanıcı",
    "Benutzer",
    "Utilisateur"
  ],
  "Resource": [
    "Kaynak",
    "Ressource",
    "Ressource"
  ],
  "Access outcome": [
    "Erişim sonucu",
    "Zugriffsergebnis",
    "Résultat de l’accès"
  ],
  "Type": [
    "Tür",
    "Typ",
    "Type"
  ],
  "Reviewer": [
    "İnceleyen",
    "Prüfer",
    "Examinateur"
  ],
  "Evidence": [
    "Kanıt",
    "Nachweis",
    "Justificatif"
  ],
  "Time": [
    "Saat",
    "Zeit",
    "Heure"
  ],
  "Snapshot": [
    "Anlık kayıt",
    "Momentaufnahme",
    "Instantané"
  ],
  "Project service is not configured.": [
    "Proje hizmeti yapılandırılmamış.",
    "Der Projektdienst ist nicht konfiguriert.",
    "Le service de gestion des projets n’est pas configuré."
  ],
  "Sign-out failed.": [
    "Oturum kapatılamadı.",
    "Abmeldung fehlgeschlagen.",
    "La déconnexion a échoué."
  ],
  "Request failed": [
    "İstek başarısız oldu",
    "Anfrage fehlgeschlagen",
    "Échec de la requête"
  ],
  "allowed": [
    "İzin verildi",
    "Erlaubt",
    "Autorisé"
  ],
  "denied": [
    "Reddedildi",
    "Abgelehnt",
    "Refusé"
  ],
  "active": [
    "Etkin",
    "Aktiv",
    "Actif"
  ],
  "disabled": [
    "Devre dışı",
    "Deaktiviert",
    "Désactivé"
  ]
});
Object.assign(uiTranslations,{
 "Data entry":["Veri girişi","Datenerfassung","Saisie de données"],
 "User definitions":["Kullanıcı tanımları","Benutzerverwaltung","Gestion des utilisateurs"],
 "Create purchase order":["Sipariş oluşturma","Bestellung erstellen","Créer une commande"],
 "Order number":["Sipariş numarası","Bestellnummer","Numéro de commande"],
 "Check order draft":["Sipariş taslağını kontrol et","Bestellentwurf prüfen","Vérifier le brouillon"],
 "Order details checked.":["Sipariş bilgileri kontrol edildi.","Bestelldaten geprüft.","Détails de la commande vérifiés."],
 "An accepted quotation is required.":["Kabul edilmiş teklif gerekiyor.","Ein angenommenes Angebot ist erforderlich.","Un devis accepté est requis."],
 "Purchase order creation is disabled pending final approval controls.":["Nihai onay doğrulanana kadar sipariş oluşturma kilitli.","Die Bestellung bleibt bis zur endgültigen Freigabe gesperrt.","La création de commande reste bloquée en attendant l’approbation finale."],
 "Exchange rates":["Döviz kurları","Wechselkurse","Taux de change"],
 "Refresh rate":["Kuru yenile","Kurs aktualisieren","Actualiser le taux"],
 "Invalid quotation or order number":["Geçersiz teklif veya sipariş numarası.","Ungültiges Angebot oder ungültige Bestellnummer.","Devis ou numéro de commande invalide."],
 "Quotation not found":["Teklif bulunamadı.","Angebot nicht gefunden.","Devis introuvable."],
 "Duplicate purchase order":["Sipariş numarası zaten kullanılıyor.","Bestellnummer bereits vergeben.","Ce numéro de commande existe déjà."]
});
Object.assign(uiTranslations,{
 "Invalid certificate selection":["Geçersiz sertifika seçimi.","Ungültige Zertifikatsauswahl.","Sélection de certificats invalide."]
});
Object.assign(uiTranslations,{
 "Job queue":["İş kuyruğu","Auftragswarteschlange","File des tâches"],
 "Job number":["İş numarası","Auftragsnummer","Numéro de tâche"],
 "Module":["Modül","Modul","Module"],
 "Details":["Ayrıntılar","Details","Détails"],
 "Refresh jobs":["İşleri yenile","Aufträge aktualisieren","Actualiser les tâches"],
 "Run next request after job number":["Sonraki talebi şu işten sonra çalıştır","Nächste Anfrage nach Auftragsnummer ausführen","Exécuter la demande après cette tâche"],
 "Job queued":["İş sıraya alındı","Auftrag eingereiht","Tâche mise en file"],
 "Queued":["Sırada bekliyor","In Warteschlange","En attente"],
 "In progress":["İşleniyor","In Bearbeitung","En cours"],
 "Completed":["Tamamlandı","Abgeschlossen","Terminée"],
 "Retrying":["Tekrar denenecek","Erneuter Versuch","Nouvelle tentative"],
 "Failed":["Başarısız","Fehlgeschlagen","Échec"],
 "User definitions":["Kullanıcı tanımları","Benutzerverwaltung","Gestion des utilisateurs"]
});
Object.assign(uiTranslations,{
 "Project cockpit":["Proje kokpiti","Projektcockpit","Tableau de bord projet"],
 "Refresh":["Yenile","Aktualisieren","Actualiser"]
});
Object.assign(uiTranslations,{
 "Export expenses":["İhracat giderleri","Exportkosten","Frais d’exportation"],
 "Search expense items":["Gider kalemi ara","Kostenposition suchen","Rechercher un poste"],
 "Expense item":["Gider kalemi","Kostenposition","Poste de coût"],
 "Custom expense":["Özel gider","Eigene Kostenposition","Coût personnalisé"],
 "Recorded exchange rate":["Kayıtlı döviz kuru","Erfasster Wechselkurs","Taux enregistré"],
 "Save expense":["Gideri kaydet","Kosten speichern","Enregistrer le coût"],
 "Original amount":["Özgün tutar","Ursprungsbetrag","Montant d’origine"],
 "Converted amount":["Çevrilen tutar","Umgerechneter Betrag","Montant converti"],
 "General export expense notes":["Genel ihracat gider notları","Allgemeine Exportkostennotizen","Notes générales sur les frais d’exportation"],
 "Save notes":["Notları kaydet","Notizen speichern","Enregistrer les notes"]
});
Object.assign(uiTranslations,{
 "Project information":["Proje Bilgileri","Projektinformationen","Informations sur le projet"],
 "Active project":["Aktif Proje","Aktives Projekt","Projet actif"],
 "Choose active project":["Aktif Proje Seç","Aktives Projekt wählen","Choisir le projet actif"],
 "Choose a project to see its details.":["Bilgilerini görmek için bir proje seçin.","Wählen Sie ein Projekt aus.","Sélectionnez un projet."],
 "+ Create new project":["+ Yeni proje oluştur","+ Neues Projekt erstellen","+ Créer un nouveau projet"],
 "Saved projects":["Kayıtlı Projeler","Gespeicherte Projekte","Projets enregistrés"],
 "Search by project name or code":["Proje adı veya kodu ara","Projektname oder Code suchen","Rechercher par nom ou code"],
 "Certification requirements":["Sertifika Gereklilikleri","Zertifizierungsanforderungen","Exigences de certification"],
 "Selected certificates / technical notes":["Seçilen Sertifikalar / Teknik Notlar","Zertifikate / technische Hinweise","Certificats / notes techniques"],
 "No matching projects":["Eşleşen proje yok","Keine passenden Projekte","Aucun projet correspondant"],
 "Evidence pending":["Kanıt bekleniyor","Nachweis ausstehend","Preuve en attente"],
 "draft":["Taslak","Entwurf","Brouillon"],"planning":["Planlama","Planung","Planification"],
 "active":["Devam Ediyor","Aktiv","Actif"],"on_hold":["Beklemede","Pausiert","En attente"],
 "completed":["Tamamlandı","Abgeschlossen","Terminé"],"archived":["Arşivlendi","Archiviert","Archivé"]
});
Object.assign(uiTranslations,{"inactive":["Pasif","Inaktiv","Inactif"],"cancelled":["İptal edildi","Abgebrochen","Annulé"],"A change reason is required":["Değişiklik gerekçesi zorunludur","Eine Begründung ist erforderlich","Un motif est obligatoire"],"Project is inactive, cancelled, or archived":["Proje pasif, iptal edilmiş veya arşivlenmiş","Projekt ist inaktiv, abgebrochen oder archiviert","Le projet est inactif, annulé ou archivé"],"Invalid project action":["Geçersiz proje işlemi","Ungültige Projektaktion","Action de projet invalide"],"Invalid project fields":["Proje bilgileri geçersiz","Ungültige Projektangaben","Informations du projet invalides"],"Project cannot be activated from its current status":["Proje mevcut durumundan aktife alınamaz","Das Projekt kann aus diesem Status nicht aktiviert werden","Le projet ne peut pas être activé depuis son statut actuel"],"Project cannot be deactivated from its current status":["Proje mevcut durumundan pasife alınamaz","Das Projekt kann aus diesem Status nicht deaktiviert werden","Le projet ne peut pas être désactivé depuis son statut actuel"],"Project cannot be cancelled from its current status":["Proje mevcut durumundan iptal edilemez","Das Projekt kann aus diesem Status nicht abgebrochen werden","Le projet ne peut pas être annulé depuis son statut actuel"],"Only archived projects can be restored":["Yalnızca arşivlenmiş projeler geri yüklenebilir","Nur archivierte Projekte können wiederhergestellt werden","Seuls les projets archivés peuvent être restaurés"],"Project is already archived":["Proje zaten arşivlenmiş","Projekt ist bereits archiviert","Le projet est déjà archivé"],"Project is already cancelled":["Proje zaten iptal edilmiş","Projekt ist bereits abgebrochen","Le projet est déjà annulé"],"Project changed; refresh and try again":["Proje değişti; yenileyip tekrar deneyin","Projekt wurde geändert; bitte aktualisieren und erneut versuchen","Le projet a changé ; actualisez puis réessayez"]});
const translate=s=>uiTranslations[s]?.[["tr","de","fr"].indexOf(lang)]||s;
for(const el of document.querySelectorAll("h2,label,button,th,h3,legend,p,option")){for(const n of el.childNodes){if(n.nodeType===3&&n.textContent.trim()){if(el.tagName==="OPTION"&&!el.hasAttribute("value"))el.value=el.textContent; n.textContent=translate(n.textContent.trim())}}}
document.title = document.querySelector('[data-t="title"]').textContent;
document.getElementById("management-nav").setAttribute("aria-label", translate("Data entry"));
const languageGroup = document.querySelector(".management-language");
const languageLabel = { en: "Language", fr: "Langue", de: "Sprache", tr: "Dil" };
languageGroup?.setAttribute("aria-label", languageLabel[lang]);
const $=id=>document.getElementById(id);let token="",capabilities=null;
const message=t=>$("message").textContent=translate(t);
async function api(method="GET",body,resource="projects"){const r=await fetch("/api/admin/"+resource,{method,headers:{"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});if(!r.headers.get("content-type")?.includes("application/json"))throw Error(translate("Project service is not configured."));const data=await r.json();if(!r.ok)throw Error(translate(data.error||"Request failed"));return data}
async function load(){const data=await api();populate("projects",data.projects);const rows=$("rows");rows.replaceChildren();for(const p of data.projects){const tr=document.createElement("tr");tr.dataset.projectId=p.id;for(const k of ["code","name","city","base_currency","status"]){const td=document.createElement("td");td.textContent=p[k]??"";tr.append(td)}
 rows.append(tr)}}
$("auth").addEventListener("submit",async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{capabilities=await api("GET",undefined,"session");token="active";applyCapabilities();$("identity-info").textContent=capabilities.name+" · "+capabilities.roles.join(", ");if(capabilities.read.includes("projects"))await load();$("login").hidden=true;$("panel").hidden=false;message("");startJobs()}catch(err){token="";message(err.message)}finally{btn.disabled=false}});
$("project").addEventListener("submit",async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{const payload=Object.fromEntries(new FormData(e.target));if(capabilities?.job_queue){const job=await queueJob("projects",payload);if(token){e.target.reset();queuedMessage(job.sequence)}return}await api("POST",payload);e.target.reset();message("Project saved.");try{await load()}catch{message("Project saved; list refresh failed.")}}catch(err){message(err.message)}finally{btn.disabled=false}});
$("logout").addEventListener("click",async()=>{const provider=capabilities?.auth_provider;token="";capabilities=null;$("catalogue-editor")?.remove();$("identity-info").textContent="";$("rows").replaceChildren();$("project").reset();$("panel").hidden=true;$("login").hidden=false;message("");if(provider!=="google"){location.assign("/cdn-cgi/access/logout");return}
 try{const response=await fetch("/auth/google/logout",{method:"POST",credentials:"same-origin"});if(!response.ok)throw Error("Sign-out failed.");location.assign("/auth/google/start")}catch(error){message(error.message)}});

let session=0;
const queuedMasterForms = new Set(["suppliers","products","product_compliance","fx_rates"]);
let jobTimer;
let jobPolling = false;
const activeJobs = new Map();
const knownJobs = new Set();
const jobLabels = {queued:"Queued",running:"In progress",completed:"Completed",retrying:"Retrying",failed:"Failed"};
const jobModules = {projects:"New project",suppliers:"Suppliers",products:"Products",compliance:"Compliance",
 exchange:"Exchange rates",orders:"Create purchase order",users:"User definitions"};
async function queueJob(resource, payload) {
 const dependency = $("job-dependency");
 const after = dependency.value ? Number(dependency.value) : null;
 if (after !== null && (!Number.isSafeInteger(after) || after < 1)) throw Error(translate("Invalid job number"));
 const result = await api("POST",{resource,payload,key:crypto.randomUUID(),after},"jobs");
 if (after !== null && Number(dependency.value) === after) dependency.value="";
 activeJobs.set(result.sequence,resource);
 void refreshJobs();
 return result;
}
function queuedMessage(sequence) {
 message(translate("Job queued")+" #"+sequence);
}
function jobDetails(job) {
 if(job.message)return translate(job.message);
 if(job.resource==="fx_lookup"&&job.result)return job.result.source_currency+" / "+job.result.target_currency+
  " · "+job.result.rate_decimal+" · "+job.result.rate_date;
 if(job.resource==="purchase_order_preview"&&job.result)return translate(job.result.quotationAccepted
  ?"Order details checked.":"An accepted quotation is required.")+" "+
  translate("Purchase order creation is disabled pending final approval controls.");
 return job.depends_on ? "#"+job.depends_on : "";
}
async function refreshJobs() {
 if (!token || !capabilities?.job_queue || jobPolling || document.hidden) return;
 const current = session;
 jobPolling = true;
 try {
   const {items} = await api("GET",undefined,"jobs");
   if(current!==session||!token)return;
   const rows = $("jobs-rows");
   rows.replaceChildren(...items.map(job=>{
     const tr=document.createElement("tr");
     for(const value of ["#"+job.sequence,translate(jobModules[job.module]||job.module),translate(jobLabels[job.status]||job.status),
       new Date(job.finished_at||job.updated_at).toLocaleString(lang),jobDetails(job)]){
       const td=document.createElement("td");td.textContent=value;tr.append(td);
     }
     return tr;
   }));
   $("jobs-status").textContent="";
   for(const job of items){
     if(job.status==="failed"){activeJobs.delete(job.sequence);continue;}
     if(job.status!=="completed"||knownJobs.has(job.sequence))continue;
     knownJobs.add(job.sequence);
     if(!activeJobs.delete(job.sequence))continue;
     try{
       if(job.resource==="projects"&&capabilities.read.includes("projects"))await load();
       if(queuedMasterForms.has(job.resource))await loadMaster(job.resource);
       if(job.resource==="products")await loadMaster("product_compliance");
       if(job.resource==="users")await loadUsers();
     }catch{if(current===session&&token)$("jobs-status").textContent=translate("Record saved; list refresh failed.");}
     if(current!==session||!token)return;
   }
 } catch(error) {
   if(current===session&&token)$("jobs-status").textContent=error.message;
 } finally { jobPolling = false; }
}
function startJobs(){
 clearInterval(jobTimer);
 $("jobs-center").hidden=!capabilities?.job_queue;
 if(!capabilities?.job_queue)return;
 void refreshJobs();
 jobTimer=setInterval(refreshJobs,10000);
}
$("jobs-refresh").addEventListener("click",refreshJobs);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refreshJobs();});
$("logout").addEventListener("click",()=>{
 clearInterval(jobTimer);activeJobs.clear();knownJobs.clear();$("jobs-rows").replaceChildren();
 $("jobs-status").textContent="";$("job-dependency").value="";$("jobs-center").hidden=true;
});
window.werkarJobs = {
 enabled:()=>Boolean(token&&capabilities?.job_queue),
 async rate(payload,signal){
   const {sequence}=await queueJob("fx_lookup",payload);
   for(let i=0;i<50;i++){
     if(signal.aborted)throw signal.reason;
     const {items}=await api("GET",undefined,"jobs?sequence="+sequence);
     const job=items[0];
     if(job?.status==="completed")return job.result;
     if(job?.status==="failed"||job?.status==="retrying")throw Error(job.message||"Reference provider unavailable");
     await new Promise(resolve=>setTimeout(resolve,1200));
   }
   throw Error("Reference provider unavailable");
 }
};

const records={};
let activeProjectId="",archivedSelectionExplicit=false;
const archivedProject=project=>project?.status==="archived";
try{activeProjectId=sessionStorage.getItem("werkar.activeProject")||"";}catch{}
const projectFields=[
 ["code","Project code","Proje Kodu","Projektcode","Code du projet"],
 ["name","Project name","Proje Adı","Projektname","Nom du projet"],
 ["project_number","Project number","Proje Numarası","Projektnummer","Numéro du projet"],
 ["country_code","ISO country code","Ülke Kodu (ISO)","ISO-Ländercode","Code pays ISO"],
 ["city","City","Şehir","Stadt","Ville"],
 ["project_type","Project type","Proje Türü","Projekttyp","Type de projet"],
 ["base_currency","ISO base currency","Ana Para Birimi (ISO)","ISO-Basiswährung","Devise de base ISO"],
 ["responsible","Project lead","Proje Sorumlusu","Projektleitung","Responsable du projet"],
 ["product_group","Product group for certification","Sertifika Önizlemesi İçin Ürün Grubu","Produktgruppe für Zertifizierung","Groupe de produits pour certification"],
 ["start_date","Start date","Başlangıç Tarihi","Startdatum","Date de début"],
 ["end_date","End date","Bitiş Tarihi","Enddatum","Date de fin"],
 ["status","Project status","Proje Durumu","Projektstatus","Statut du projet"],
 ["parent_project","Parent project / group","Üst Proje / Grup","Übergeordnetes Projekt / Gruppe","Projet parent / groupe"],
 ["customer","Customer / owner","Müşteri / İş Sahibi","Kunde / Auftraggeber","Client / maître d’ouvrage"]
];

const projectLanguage=["en","tr","de","fr"].indexOf(lang);
const projectLabel=translate;
const activeProject=()=>records.projects?.find(project=>project.id===activeProjectId);
const regionNames=new Intl.DisplayNames([lang],{type:"region",fallback:"none"});
function projectRows(resource,items){
 const project=activeProject();
 if(!project)return items;
 const links=(records.project_products||[]).filter(row=>row.project_id===project.id);
 const products=new Set(links.map(row=>row.product_id));
 const quotes=(records.quotations||[]).filter(row=>row.project_id===project.id);
 const quoteIds=new Set(quotes.map(row=>row.id));
 const suppliers=new Set([...quotes.map(row=>row.supplier_id),...(records.supplier_products||[]).filter(row=>products.has(row.product_id)).map(row=>row.supplier_id)]);
 const market="AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" ").includes(project.country_code)?"EU":project.country_code;
 switch(resource){
 case "projects":return [project];
 case "products":return items.filter(row=>products.has(row.id));
 case "suppliers":return items.filter(row=>suppliers.has(row.id));
 case "supplier_products":return items.filter(row=>products.has(row.product_id));
 case "product_compliance":return items.filter(row=>products.has(row.product_id)&&[project.country_code,market].includes(row.market_country));
 case "quotations":case "project_products":case "cost_entries":return items.filter(row=>row.project_id===project.id);
 case "purchase_orders":return items.filter(row=>row.project_id?row.project_id===project.id:quoteIds.has(row.quotation_id));
 case "quotation_lines":case "quotation_costs":case "quotation_decisions":return items.filter(row=>quoteIds.has(row.quotation_id));
 case "cost_conversions":return items.filter(row=>records.cost_entries?.some(cost=>cost.id===row.cost_id&&cost.project_id===project.id));
 case "shipments":return items.filter(row=>row.project_id?row.project_id===project.id:records.purchase_orders?.some(order=>order.id===row.purchase_order_id&&quoteIds.has(order.quotation_id)));
 case "shipment_packages":case "shipment_documents":case "shipment_events":{
   const shipments=new Set(projectRows("shipments",records.shipments||[]).map(row=>row.id));
   return items.filter(row=>shipments.has(row.shipment_id));
 }
 default:return items;
 }
}
function renderProjectLists(){
 const projects=records.projects||[], selected=activeProject(),normal=projects.filter(project=>!archivedProject(project));
 const summary=$("project-picker-current");
 summary.textContent=selected?[selected.name,selected.code,selected.status?projectLabel(selected.status):null].filter(Boolean).join(" · "):projectLabel("Choose active project");
 summary.title=summary.textContent;
 const search=$("project-search").value.trim().toLocaleLowerCase(lang);
 for(const [id,items,detailed] of [
   ["project-picker-items",normal,false],
   ["project-directory-items",($("project-show-archived").checked?projects:normal).filter(p=>(p.code+" "+p.name).toLocaleLowerCase(lang).includes(search)),true]
 ]){
   const container=$(id);
   container.replaceChildren(...items.map(project=>{
     const button=document.createElement("button");
     button.type="button";button.dataset.projectId=project.id;
     button.setAttribute("aria-pressed",String(project.id===activeProjectId));
     const name=document.createElement("strong");name.className="project-list-name";name.textContent=project.name;name.title=project.name;button.append(name);
     const code=document.createElement("small");code.className="project-list-code";code.textContent=project.code;code.title=project.code;button.append(code);
     button.setAttribute("aria-label",[project.name,project.code,project.status?projectLabel(project.status):null].filter(Boolean).join(" · "));
     if(detailed||project.status){
       const detail=document.createElement("small");
       detail.textContent=[detailed?project.city:null,projectLabel(project.status)].filter(Boolean).join(" · ");
       button.append(detail);
     }
     return button;
   }));
   if(!items.length)container.textContent=projectLabel("No matching projects");
 }
}
function renderProjectInformation(){
 const project=activeProject();
 $("project-summary").hidden=!project;
 $("project-summary-empty").hidden=Boolean(project);
 const details=$("project-summary-fields"), certificates=$("project-summary-certificates");
 details.replaceChildren();certificates.replaceChildren();
 if(!project)return;
 $("project-summary-banner").textContent=project.code+" · "+project.name;
 const products=projectRows("products",records.products||[]);
 const groups=[...new Set(products.map(row=>row.category).filter(Boolean))];
 for(const [key,...titles] of projectFields){
   let value=project[key];
   if(key==="project_type")value=window.werkarProjectTypeLabel?.(project.project_classification)||value;
   if(key==="product_group")value=groups.join(", ");
   if(key==="country_code"&&value)value=[value,regionNames.of(value)].filter(Boolean).join(" – ");
   if(key==="status")value=projectLabel(value);
   const pair=document.createElement("div"), term=document.createElement("dt"), content=document.createElement("dd");
   term.textContent=titles[projectLanguage]||titles[0];content.textContent=value||"—";pair.append(term,content);details.append(pair);
 }
 const requirements=projectRows("product_compliance",records.product_compliance||[]);
 for(const requirement of new Set(requirements.map(row=>row.requirement))){
   const li=document.createElement("li");li.textContent=requirement;certificates.append(li);
 }
 $("project-summary-notes").textContent=requirements.some(row=>row.status!=="verified")?projectLabel("Evidence pending"):"—";
}
function syncProjectOptions(){
 for(const el of document.querySelectorAll("select[data-source]")){
   const resource=el.dataset.source;
   if(!records[resource])continue;
   const old=el.value, project=activeProject();
   let items=projectRows(resource,records[resource]);
   if(project && resource==="products" && el.form?.id==="project_products-form"){
     // Only the assignment form needs the complement of the project's products.
     const linked=new Set(items.map(product=>product.id));
     items=records.products.filter(product=>!linked.has(product.id));
   }
   el.replaceChildren(new Option("—",""));
   for(const raw of items){const p=resource==="products"?(globalThis.werkarCatalogUI?.localizedRecord(raw)||raw):raw;el.add(new Option([p.code||p.sku||p.reference||p.order_number||(p.rate_date?[p.rate_date,p.source_currency,p.target_currency,p.rate_decimal].join(" / "):""),p.name].filter(Boolean).join(" · "),p.id));}
   el.value=resource==="projects"&&project?project.id:items.some(p=>p.id===old)?old:"";
   if(el.value!==old)el.dispatchEvent(new Event("change",{bubbles:true}));
 }
}
function variodorCatalogues(){
 return [
 [
  "variodor-2025",
  "VarioDor Kapı Koleksiyonu 2025",
  "https://www.yildizentegre.com/uploads/catalogs/variodor/variodor-2025-kapi-koleksiyonu/variodor-2025-kapi-koleksiyonu/?version=04042025120120#p=1"
 ],
 [
  "variodor-mono-lake-2026",
  "VarioDor Mono Lake Kapı Koleksiyonu 2026",
  "https://www.yildizentegre.com/uploads/catalogs/variodor/variodor-mono-lake-kapi-koleksiyonu-2026/?version=25022026110910#p=1"
 ],
 [
  "variodor-concept-2024",
  "VarioDor Concept 2024",
  "https://www.yildizentegre.com/uploads/catalogs/variodor/variodor-concept-2024/?version=28082024110935#p=1"
 ]
];
}
function supplierManufacturerCatalogues(name){
 const normalized=String(name||"").normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"").replaceAll("ı","i").trim().replace(/\s+/g," ");
 const aliases=/^(?:yildiz entegre(?: agac sanayi ve ticaret (?:a\.?s\.?|anonim sirketi))?|vario ?dor|yildiz entegre [·–-] vario ?dor)$/;
 return aliases.test(normalized)?variodorCatalogues().map(([,title,url])=>[url,title]):[];
}
function catalogueDirectory(data,language,query="",brand=""){
 const root="https://arifkosar-source.github.io/werkar-website/";
 const suppliers=new Map((data.suppliers||[]).map(s=>[s.id,s.name]));
 const links=new Map();
 for(const row of data.supplier_products||[]){
  const name=suppliers.get(row.supplier_id);
  if(!name)continue;
  if(!links.has(row.product_id))links.set(row.product_id,new Set());
  links.get(row.product_id).add(name);
 }
 const normalize=value=>value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"").replaceAll("ı","i");
 const terms=normalize(query).trim().split(/\s+/);
 const localCards=[
  ["turkey","peksan","PEKSAN 2026"],
  ["china","tali-doors","TALI DOORS"],
  ["turkey","kent-kapi-urban","KENT KAPI · Urban"]
 ].map(([country,slug,title])=>{
  const folder="catalogs/"+country+"/"+slug+"/";
  const path=folder+slug+".pdf";
  const files=new Set([root+path,...["index","1-index","de-index","fr-index","index-mobile"].map(file=>root+folder+file+".html")]);
  const products=[];
  for(const product of data.products||[]){
   let url;
   try{url=new URL(product.catalogue_url)}catch{continue}
   if(url.username||url.password||!files.has(url.origin+url.pathname))continue;
   products.push([product.name,...(links.get(product.id)||[])].join(" · "));
  }
  return {slug,title,path,products,pdf:root+path,reader:root+folder+"index.html?lang="+language};
 });
 const groups={
  tr:["İç kapılar","Mono lake kapılar","Style ve Neo kapı serileri"],
  en:["Interior doors","Mono lacquered doors","Style and Neo door series"],
  de:["Innentüren","Lackierte Türen der Mono-Serie","Türserien Style und Neo"],
  fr:["Portes intérieures","Portes laquées Mono","Séries de portes Style et Neo"]
 };
 const externalCards=variodorCatalogues().map(([slug,title,reader],index)=>({
  slug,title,reader,manufacturer:"Yıldız Entegre",group:(groups[language]||groups.en)[index],products:[]
 }));
 return [...localCards,...externalCards].filter(card=>{
  const text=normalize([card.title,card.slug,card.manufacturer,card.group,...card.products].join(" "));
  return (!brand||brand===card.slug)&&terms.every(term=>text.includes(term));
 });
}
function catalogueEditor(){
 $("catalogue-editor")?.refreshDirectory?.();
 const owner=capabilities;
 if(!owner?.roles.includes("administrator")||$("catalogue-editor")||!$("brand-center"))return;
 const labels={
 en:["Catalogue revisions","Refresh","ID","Title","PDF path","Save draft","Preview","Approve","Withdraw","Draft","Approved","Withdrawn","Approval does not change the live site."],
 tr:["Katalog sürümleri","Yenile","Kod","Başlık","PDF yolu","Taslak kaydet","Ön izle","Onayla","Geri çek","Taslak","Onaylı","Geri çekildi","Onay canlı siteyi değiştirmez."],
 de:["Katalogversionen","Aktualisieren","ID","Titel","PDF-Pfad","Entwurf speichern","Vorschau","Freigeben","Zurückziehen","Entwurf","Freigegeben","Zurückgezogen","Die Freigabe ändert die Website nicht."],
 fr:["Versions du catalogue","Actualiser","ID","Titre","Chemin PDF","Enregistrer le brouillon","Aperçu","Approuver","Retirer","Brouillon","Approuvé","Retiré","La validation ne modifie pas le site public."]
 }[lang];
 function add(parent,tag,text=""){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
 const box=add($("brand-center"),"details");box.id="catalogue-editor";
 const copy={
  en:["E-catalogues","Search by catalogue, product or supplier","All brands","Open catalogue","No linked products","No results","Prepare draft"],
  tr:["E-Kataloglar","Katalog, ürün veya tedarikçi ara","Tüm markalar","Kataloğu aç","Bağlı ürün yok","Sonuç bulunamadı","Taslak hazırla"],
  de:["E-Kataloge","Katalog, Produkt oder Lieferant suchen","Alle Marken","Katalog öffnen","Keine verknüpften Produkte","Keine Treffer","Entwurf vorbereiten"],
  fr:["E-catalogues","Rechercher un catalogue, produit ou fournisseur","Toutes les marques","Ouvrir le catalogue","Aucun produit associé","Aucun résultat","Préparer un brouillon"]
 }[lang];
 add(box,"summary",copy[0]);
 const search=add(add(box,"label",copy[1]),"input");search.type="search";
 const brand=add(box,"select");brand.setAttribute("aria-label",copy[2]);
 add(brand,"option",copy[2]).value="";
 for(const card of catalogueDirectory({},lang))add(brand,"option",card.title).value=card.slug;
 const grid=add(box,"div");grid.className="catalogue-grid";
 let prepare;
 function renderDirectory(){
  grid.replaceChildren();
  const cards=catalogueDirectory(records,lang,search.value,brand.value);
  if(!cards.length)add(grid,"p",copy[5]).role="status";
  for(const card of cards){
   const section=add(grid,"article");
   add(section,"h4",card.title);
   if(card.manufacturer)add(section,"p",card.manufacturer+" · "+card.group);
   for(const [label,url] of [[copy[3],card.reader],["PDF",card.pdf]]){
    if(!url)continue;
    const link=add(section,"a",label);
    link.href=url;link.target="_blank";link.rel="noopener noreferrer";
   }
   if(card.products.length){
    const ul=add(section,"ul");
    for(const name of card.products)add(ul,"li",name);
   }else if(!card.manufacturer)add(section,"p",copy[4]);
   if(prepare&&card.path)button(section,copy[6],()=>prepare(card));
  }
 }
 search.oninput=brand.onchange=box.refreshDirectory=renderDirectory;
 renderDirectory();
 add(box,"h4",labels[0]);add(box,"p",labels[12]);

 const status=add(box,"p");status.role="status";
 const list=add(box,"div");
 let busy=false,loaded=false;
 function button(parent,label,action){const b=add(parent,"button",label);b.type="button";b.onclick=action}
 async function refresh(change){
  if(busy||owner!==capabilities)return;
  busy=true;status.textContent="…";
  try{
   if(change)await api("POST",change,"catalogues");
   const {items}=await api("GET",null,"catalogues");
   if(owner!==capabilities)return;
   loaded=true;status.textContent="";list.replaceChildren();
   const fields=labels.slice(2,5).map(label=>add(add(list,"label",label),"input"));
   prepare=card=>{
    fields[0].value=items.find(i=>i.path===card.path)?.slug||card.slug;
    fields[1].value=card.title;fields[2].value=card.path;fields[1].focus();
   };
   renderDirectory();
   fields[2].placeholder="catalogs/turkey/peksan/peksan.pdf";
   button(list,labels[5],()=>{
    const [slug,title,path]=fields.map(f=>f.value.trim());
    refresh({slug,title,path,state:"draft",revision:items.find(i=>i.slug===slug)?.revision??0});
   });
   const seen=new Set();
   for(const item of items){
    const {slug,revision,state,title,path}=item;
    const line=add(list,"p",slug+" · v"+revision+" · "+title+" · "+labels[{draft:9,approved:10,withdrawn:11}[state]]+" · ");
    const link=add(line,"a",labels[6]);
    link.href="https://arifkosar-source.github.io/werkar-website/"+path;
    link.target="_blank";link.rel="noopener noreferrer";
    if(seen.has(slug))continue;
    seen.add(slug);
    button(line,labels[5]+"…",()=>{fields[0].value=slug;fields[1].value=title;fields[2].value=path;fields[1].focus()});
    if(state!=="withdrawn")button(line,labels[state==="draft"?7:8],()=>refresh({slug,revision,state:state==="draft"?"approved":"withdrawn"}));
   }
  }catch(error){status.textContent=error.message}
  finally{busy=false}
 }
 button(box,labels[1],()=>refresh());
 box.ontoggle=()=>{if(box.open&&!loaded)refresh()};
}
function updateCatalog(){
 catalogueEditor();
 if(!capabilities?.read.includes("products"))return;
 window.werkarCatalogUI?.update(records,activeProject(),capabilities.write,()=>showPanelPage("entry-center"));
}
function selectActiveProject(id,open=false,allowArchived=false){
 const project=records.projects?.find(project=>project.id===id);if(id&&!project)return;
 if(archivedProject(project)&&!allowArchived)return;
 archivedSelectionExplicit=Boolean(archivedProject(project)&&allowArchived);
 if(id!==activeProjectId)$("project_products-form").reset();
 activeProjectId=id;
 try{if(id)sessionStorage.setItem("werkar.activeProject",id);else sessionStorage.removeItem("werkar.activeProject");}catch{}
 renderProjectLists();renderProjectInformation();syncProjectOptions();refreshProjectRows();
 document.dispatchEvent(new CustomEvent("werkar:active-project",{detail:id}));
 updateCatalog();
 if(open){
   const route=location.hash.slice(1);
   const keep=["tracking","reports"].includes(route)&&operationalLinks.some(link=>link.dataset.operationalLink===route&&!link.hidden);
   showPanelPage("entry-center",keep?route:"");
 }
}
window.werkarActiveProject={get:()=>activeProjectId,select:id=>selectActiveProject(id),current:()=>activeProject(),refresh:()=>load()};
// Local RFQ drafting is available only to existing project/procurement writers.
window.werkarFieldSurveyContext=()=>token&&capabilities?.read.includes("projects")&&(capabilities.write.includes("projects")||capabilities.write.includes("quotations"))?activeProject():null;
// Server persistence is opt-in via the dedicated session capability; local previews need no server.
window.werkarFieldSurveyAccess=()=>Boolean(token&&capabilities?.read.includes("field_survey")&&capabilities.write.includes("field_survey"));
window.werkarFieldRfqAccess=()=>Boolean(token&&capabilities?.read.includes("field_rfq")&&capabilities.write.includes("field_rfq"));
// Lifecycle controls stay inside the existing project detail and do not create navigation items.
(()=>{
 const style=document.createElement("style");style.textContent="#project-lifecycle-controls{display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0}dialog[id^='project-lifecycle-']{width:min(680px,calc(100vw - 2rem));max-height:85vh;overflow:auto;border:1px solid var(--line,#d8dcdf);border-radius:12px;padding:1.25rem;background:var(--surface,#fff);color:var(--ink,#182126);box-shadow:0 18px 60px #0004}dialog[id^='project-lifecycle-']::backdrop{background:#10182099}dialog[id^='project-lifecycle-'] h2{margin-top:0}.lifecycle-body label{display:grid;gap:.35rem;margin:.65rem 0}.lifecycle-body input,.lifecycle-body select,.lifecycle-body textarea{box-sizing:border-box;width:100%;padding:.65rem;border:1px solid var(--line,#d8dcdf);border-radius:6px;font:inherit}.lifecycle-body textarea{min-height:5rem}.lifecycle-actions{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem}.lifecycle-body pre{max-width:100%;overflow:auto;white-space:pre-wrap}.lifecycle-body section{border-top:1px solid var(--line,#d8dcdf);padding:.5rem 0}";document.head.append(style);
 const lang=window.werkarRequestedLanguage||"en",labels={
  edit:{en:"Edit project",tr:"Projeyi düzenle",de:"Projekt bearbeiten",fr:"Modifier le projet"},
  activate:{en:"Activate",tr:"Aktife al",de:"Aktivieren",fr:"Activer"},deactivate:{en:"Deactivate",tr:"Pasife al",de:"Deaktivieren",fr:"Désactiver"},
  cancel:{en:"Cancel project",tr:"Projeyi iptal et",de:"Projekt abbrechen",fr:"Annuler le projet"},archive:{en:"Delete project (archive)",tr:"Projeyi sil (arşivle)",de:"Projekt löschen (archivieren)",fr:"Supprimer le projet (archiver)"},restore:{en:"Restore",tr:"Geri yükle",de:"Wiederherstellen",fr:"Restaurer"},
  history:{en:"Change history",tr:"Değişiklik geçmişi",de:"Änderungsverlauf",fr:"Historique des modifications"},impact:{en:"Impact preview",tr:"Etki ön izlemesi",de:"Auswirkungsübersicht",fr:"Aperçu des impacts"},reason:{en:"Required reason",tr:"Zorunlu değişiklik gerekçesi",de:"Erforderliche Begründung",fr:"Motif obligatoire"},save:{en:"Save",tr:"Kaydet",de:"Speichern",fr:"Enregistrer"},close:{en:"Close",tr:"Kapat",de:"Schließen",fr:"Fermer"},confirm:{en:"Confirm archive",tr:"Arşivlemeyi onayla",de:"Archivierung bestätigen",fr:"Confirmer l’archivage"},warning:{en:"The project and all linked records will be retained. This only archives the project.",tr:"Proje ve bağlı tüm kayıtlar korunur. Bu işlem yalnızca projeyi arşivler.",de:"Das Projekt und alle verknüpften Datensätze bleiben erhalten. Das Projekt wird nur archiviert.",fr:"Le projet et tous les enregistrements associés seront conservés. Seul le projet sera archivé."},saved:{en:"Project change saved.",tr:"Proje değişikliği kaydedildi.",de:"Projektänderung gespeichert.",fr:"Modification du projet enregistrée."},error:{en:"Request failed",tr:"İşlem başarısız",de:"Anfrage fehlgeschlagen",fr:"Échec de la requête"},
  code:{en:"Project code",tr:"Proje kodu",de:"Projektcode",fr:"Code du projet"},name:{en:"Project name",tr:"Proje adı",de:"Projektname",fr:"Nom du projet"},country_code:{en:"Country code",tr:"Ülke kodu",de:"Ländercode",fr:"Code pays"},city:{en:"City",tr:"Şehir",de:"Stadt",fr:"Ville"},project_type:{en:"Project type",tr:"Proje türü",de:"Projekttyp",fr:"Type de projet"},base_currency:{en:"Base currency",tr:"Ana para birimi",de:"Basiswährung",fr:"Devise de base"},responsible:{en:"Responsible",tr:"Sorumlu",de:"Verantwortlich",fr:"Responsable"},updated:{en:"Updated",tr:"Düzenlendi",de:"Bearbeitet",fr:"Modifié"},activated:{en:"Activated",tr:"Aktife alındı",de:"Aktiviert",fr:"Activé"},deactivated:{en:"Deactivated",tr:"Pasife alındı",de:"Deaktiviert",fr:"Désactivé"},cancelled:{en:"Cancelled",tr:"İptal edildi",de:"Abgebrochen",fr:"Annulé"},archived:{en:"Archived",tr:"Arşivlendi",de:"Archiviert",fr:"Archivé"},restored:{en:"Restored",tr:"Geri yüklendi",de:"Wiederhergestellt",fr:"Restauré"},products:{en:"Products",tr:"Ürünler",de:"Produkte",fr:"Produits"},quotations:{en:"Quotations",tr:"Teklifler",de:"Angebote",fr:"Devis"},orders:{en:"Orders",tr:"Siparişler",de:"Bestellungen",fr:"Commandes"},financial_records:{en:"Financial records",tr:"Finansal kayıtlar",de:"Finanzdatensätze",fr:"Dossiers financiers"},suppliers:{en:"Suppliers",tr:"Tedarikçiler",de:"Lieferanten",fr:"Fournisseurs"}
 };
 const text=(key)=>labels[key]?.[lang]||labels[key]?.en||key,makeDialog=(id,title)=>{let dialog=document.getElementById(id);if(dialog){dialog.setAttribute("aria-label",title);dialog.querySelector("h2").textContent=title;return dialog}dialog=document.createElement("dialog");dialog.id=id;dialog.setAttribute("aria-label",title);dialog.innerHTML='<form method="dialog"><h2></h2><div class="lifecycle-body"></div><div class="lifecycle-actions"><button type="button" data-lifecycle-close></button><button type="submit"></button></div></form>';document.body.append(dialog);dialog.querySelector("form").addEventListener("submit",event=>event.preventDefault());dialog.querySelector("h2").textContent=title;dialog.querySelector('[data-lifecycle-close]').textContent=text("close");dialog.querySelector('[data-lifecycle-close]').addEventListener("click",()=>dialog.close());return dialog;};
 const request=async(path,method="GET",body)=>{const response=await fetch("/api/admin/projects"+path,{method,headers:{"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Error(data.error||text("error"));return data;};
 let writable=false;fetch("/api/admin/session").then(r=>r.json()).then(data=>{writable=(data.write||[]).includes("projects");render()}).catch(()=>{});
 async function apply(action,reason,values={}){const project=window.werkarActiveProject.current();if(!project)return;await request("/"+encodeURIComponent(project.id),"POST",{action,reason,...values});await window.werkarActiveProject.refresh();message("Project saved.");render()}
 function reasonField(parent){const label=document.createElement("label");label.textContent=text("reason");const input=document.createElement("textarea");input.name="reason";input.required=true;input.maxLength=2000;label.append(input);parent.append(label);return input}
 function openAction(action){const dialog=makeDialog("project-lifecycle-action",text(action));const body=dialog.querySelector(".lifecycle-body");body.replaceChildren();reasonField(body);const submit=dialog.querySelector('button[type="submit"]');submit.textContent=text("save");submit.onclick=async e=>{e.preventDefault();const reason=body.querySelector("textarea").value.trim();if(!reason)return;submit.disabled=true;try{await apply(action,reason);dialog.close()}catch(error){message(error.message)}finally{submit.disabled=false}};dialog.showModal()}
 function openArchive(){const dialog=makeDialog("project-lifecycle-archive-confirm",text("archive")),body=dialog.querySelector(".lifecycle-body");body.replaceChildren();const warning=document.createElement("p");warning.textContent=text("warning");body.append(warning);reasonField(body);const submit=dialog.querySelector('button[type="submit"]');submit.textContent=text("confirm");submit.onclick=async e=>{e.preventDefault();const reason=body.querySelector("textarea").value.trim();if(!reason)return;submit.disabled=true;try{await apply("archive",reason);dialog.close()}catch(error){message(error.message)}finally{submit.disabled=false}};dialog.showModal()}
 function openEdit(){const project=window.werkarActiveProject.current();if(!project)return;const dialog=makeDialog("project-lifecycle-edit",text("edit")),body=dialog.querySelector(".lifecycle-body");body.replaceChildren();const form=document.createElement("div");for(const key of ["code","name","country_code","city","project_type","base_currency","responsible"]){const label=document.createElement("label");label.textContent=text(key);const input=document.createElement(key==="project_type"?"select":"input");input.name=key;input.required=true;input.value=project[key]||"";if(key==="project_type")for(const type of ["residential","commercial","industrial","other"]){const option=new Option(translate(type),type);input.add(option)}label.append(input);form.append(label)}body.append(form);reasonField(body);const submit=dialog.querySelector('button[type="submit"]');submit.textContent=text("save");submit.onclick=async e=>{e.preventDefault();const values=Object.fromEntries(Array.from(form.querySelectorAll("input,select")).map(input=>[input.name,input.value]));const reason=body.querySelector("textarea").value.trim();if(!reason)return;submit.disabled=true;try{await apply("update",reason,values);dialog.close()}catch(error){message(error.message)}finally{submit.disabled=false}};dialog.showModal()}
 async function openRead(kind){const project=window.werkarActiveProject.current();if(!project)return;const dialog=makeDialog("project-lifecycle-"+kind,text(kind)),body=dialog.querySelector(".lifecycle-body");body.textContent="…";dialog.showModal();try{const data=await request("/"+encodeURIComponent(project.id)+"/"+kind);body.replaceChildren();if(kind==="history"){for(const item of data.items){const section=document.createElement("section"),heading=document.createElement("h3");heading.textContent=[text(item.action),item.display_name||item.actor_id,item.created_at].join(" · ");const reason=document.createElement("p");reason.textContent=item.reason;const pre=document.createElement("pre");pre.textContent=JSON.stringify({old:JSON.parse(item.old_values_json),new:JSON.parse(item.new_values_json)},null,2);section.append(heading,reason,pre);body.append(section)}if(!data.items.length)body.textContent="—"}else for(const [key,value] of Object.entries(data.counts)){const p=document.createElement("p");p.textContent=text(key)+": "+value;body.append(p)}}catch(error){body.textContent=translate(error.message)}}
 function render(){const summary=document.getElementById("project-summary"),project=window.werkarActiveProject.current();if(!summary)return;let controls=document.getElementById("project-lifecycle-controls");if(!project){controls?.replaceChildren();return}if(!controls){controls=document.createElement("div");controls.id="project-lifecycle-controls";controls.className="project-lifecycle-actions";summary.append(controls)}controls.replaceChildren();if(!writable)return;const add=(key,fn)=>{const button=document.createElement("button");button.type="button";button.textContent=text(key);button.addEventListener("click",fn);controls.append(button)};add("edit",openEdit);add("history",()=>openRead("history"));add("impact",()=>openRead("impact"));if(project.status==="archived")add("restore",()=>openAction("restore"));else{if(project.status!=="active")add("activate",()=>openAction("activate"));if(project.status!=="inactive")add("deactivate",()=>openAction("deactivate"));if(project.status!=="cancelled")add("cancel",()=>openAction("cancel"));add("archive",openArchive)}}
 document.addEventListener("werkar:active-project",render);document.addEventListener("werkar:projects",render);document.addEventListener("DOMContentLoaded",render);
})();
function populate(resource,items){
 records[resource]=items;
 if(["quotation_lines","quotations","suppliers","supplier_products","project_products"].includes(resource))showHistory();
 if(["quotations","quotation_lines","quotation_costs","project_products","products","suppliers"].includes(resource))resetCost();
 if(resource==="projects"||resource==="products")document.dispatchEvent(new CustomEvent("werkar:"+resource,{detail:items}));
 if(resource==="projects"){
   const selected=items.find(project=>project.id===activeProjectId);
   if(!selected||archivedProject(selected)&&!archivedSelectionExplicit){activeProjectId=items.find(project=>!archivedProject(project))?.id||"";archivedSelectionExplicit=false;try{if(activeProjectId)sessionStorage.setItem("werkar.activeProject",activeProjectId);else sessionStorage.removeItem("werkar.activeProject")}catch{}}
   else if(!archivedProject(selected))archivedSelectionExplicit=false;
   renderProjectLists();
 }
 renderProjectInformation();
 syncProjectOptions();
 if(["products","projects","project_products","suppliers","supplier_products"].includes(resource))updateCatalog();
}
const masterFields={fx_rates:["rate_date","source_currency","target_currency","rate_decimal","source_name"],cost_entries:["project_id","transaction_date","cost_type","amount_decimal","currency","cost_basis","reference"],cost_conversions:["cost_id","target_currency","fx_rate_id"],shipment_events:["shipment_id","event_type","event_date","notes","actor_id"],shipments:["reference","purchase_order_id","destination_place","transport_mode","status"],shipment_packages:["shipment_id","package_reference","length_cm","width_cm","height_cm","gross_weight_kg","volume_m3"],shipment_documents:["shipment_id","document_type","document_reference","status"],quotation_decisions:["quotation_id","previous_status","new_status","actor_id","reason"],purchase_orders:["order_number","quotation_id","status","created_at"],quotation_lines:["quotation_id","product_id","quantity_decimal","unit","unit_price_decimal"],quotation_costs:["quotation_id","cost_type","amount_decimal","currency","included_in_price"],quotations:["reference","project_id","supplier_id","currency","incoterm","status"],product_compliance:["product_id","market_country","requirement","status"],project_products:["project_id","product_id","quantity","unit"],supplier_products:["supplier_id","product_id","supplier_reference"],suppliers:["name","country_code","city","contact_name"],products:["sku","name","category","model"]};
const panelPages = [...$("management-nav").querySelectorAll("[data-panel-page]")];
// Match visual, keyboard and DOM order on mobile and desktop. Reuse the capability-gated button.
const mobileWorkspace=window.matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)');
const managementMenu=$("management-nav"),projectPicker=$("project-picker"),menuToggle=$("management-menu-toggle");
$("management-menu-label").textContent=({en:"Management menu",tr:"Yönetim menüsü",de:"Verwaltungsmenü",fr:"Menu de gestion"})[lang]||"Management menu";
function setMobileMenu(open){const expanded=Boolean(open&&mobileWorkspace.matches&&token);if(expanded)$("project-picker-disclosure").open=false;managementMenu.classList.toggle("mobile-menu-open",expanded);menuToggle.setAttribute("aria-expanded",String(expanded));}
$("project-picker-disclosure").addEventListener("toggle",event=>{if(event.target.open&&mobileWorkspace.matches)setMobileMenu(false)});
menuToggle.addEventListener("click",()=>setMobileMenu(menuToggle.getAttribute("aria-expanded")!=="true"));
managementMenu.addEventListener("keydown",event=>{if(event.key==="Escape"&&mobileWorkspace.matches&&managementMenu.classList.contains("mobile-menu-open")){event.preventDefault();setMobileMenu(false);menuToggle.focus()}});
const directoryNav=panelPages.find(button=>button.dataset.panelPage==='supplier-directory-center');
managementMenu.setAttribute('aria-label',({en:'Management navigation',tr:'Yönetim menüsü',de:'Verwaltungsmenü',fr:'Menu de gestion'})[lang]||'Management navigation');
const savedProjectMenu=$("project-directory"),savedProjectSummary=$("project-directory-summary");
savedProjectSummary.textContent=({en:"Saved projects",tr:"Kayıtlı projeler",de:"Gespeicherte Projekte",fr:"Projets enregistrés"})[lang]||"Saved projects";
const menuActions=[...managementMenu.querySelectorAll('[data-panel-page],[data-operational-link],.management-pdf-menu,.management-xlsx-menu')];
const groups=[
 {key:"project",label:{en:"Projects",tr:"Projeler",de:"Projekte",fr:"Projets"},actions:["entry-center","new-project","cockpit-center"]},
 {key:"operations",label:{en:"Operations",tr:"Operasyon",de:"Betrieb",fr:"Opérations"},actions:["suppliers","tracking","products","compliance"]},
 {key:"financial",label:{en:"Finance and reports",tr:"Finans ve raporlar",de:"Finanzen und Berichte",fr:"Finances et rapports"},actions:["reports","exchange-rates","costs","orders-center"]},
 {key:"settings",label:{en:"Settings",tr:"Ayarlar",de:"Einstellungen",fr:"Paramètres"},actions:["users-center","brand-center"]}
];
const menuActionKey=button=>button.dataset.panelPage||button.dataset.operationalLink||(button.classList.contains("management-pdf-menu")?"pdf-draft":null);
const menuRow=button=>button.closest('.help-menu-row')||button;
function closeWorkspaceMenus(except){for(const el of document.querySelectorAll('#management-nav details[open],#project-directory[open],#project-picker-disclosure[open]'))if(el!==except)el.open=false;}
function refreshWorkspaceGroups(){for(const group of managementMenu.querySelectorAll('details.workspace-menu-group'))group.hidden=![...group.querySelectorAll('[data-panel-page],[data-operational-link],.management-pdf-menu,.management-xlsx-menu')].some(button=>!button.hidden);}
function arrangeWorkspaceNavigation(){
 const row=menuRow(directoryNav);row.classList.toggle('directory-priority-nav',mobileWorkspace.matches);
 const rows=[row,...menuActions.filter(button=>button!==directoryNav).map(menuRow)];
 for(const item of rows)managementMenu.append(item);
 for(const item of managementMenu.querySelectorAll(':scope > details.workspace-menu-group'))item.remove();
 managementMenu.prepend(row);
 const pdf=menuActions.find(button=>button.classList.contains("management-pdf-menu"));
 const xlsx=menuActions.find(button=>button.classList.contains("management-xlsx-menu"));
 row.after(...[pdf,xlsx].filter(Boolean).map(menuRow));
 if(!mobileWorkspace.matches){
  for(const group of groups){
   const el=document.createElement('details');el.className='workspace-menu-group';el.dataset.menuGroup=group.key;
   const summary=document.createElement('summary');summary.textContent=group.label[lang]||group.label.en;
   const pop=document.createElement('div');pop.className='workspace-menu-popover';el.append(summary,pop);managementMenu.append(el);
   for(const key of group.actions){const button=menuActions.find(button=>menuActionKey(button)===key);if(button)pop.append(menuRow(button))}
   el.addEventListener('toggle',()=>{if(el.open)closeWorkspaceMenus(el)});
  }
 }
 refreshWorkspaceGroups();setMobileMenu(false);closeWorkspaceMenus();
}
savedProjectMenu.addEventListener('toggle',()=>{if(savedProjectMenu.open){closeWorkspaceMenus(savedProjectMenu);setMobileMenu(false)}});
$("project-picker-disclosure").addEventListener('toggle',event=>{if(event.target.open)closeWorkspaceMenus(event.target)});
managementMenu.addEventListener('keydown',event=>{if(event.key==="Escape"){const open=event.target.closest('details.workspace-menu-group[open]');if(open){event.preventDefault();open.open=false;open.querySelector('summary').focus()}}});
savedProjectMenu.addEventListener('keydown',event=>{if(event.key==="Escape"&&savedProjectMenu.open){event.preventDefault();savedProjectMenu.open=false;savedProjectSummary.focus()}});
document.addEventListener('click',event=>{if(!event.target.closest('.project-sidebar'))closeWorkspaceMenus()});
arrangeWorkspaceNavigation();
if(window.ResizeObserver)new ResizeObserver(()=>{const sidebar=managementMenu.closest(".project-sidebar");if(sidebar)document.documentElement.style.setProperty("--workspace-context-height",Math.ceil(sidebar.getBoundingClientRect().height)+"px")}).observe(managementMenu.closest(".project-sidebar"));
if(mobileWorkspace.addEventListener)mobileWorkspace.addEventListener('change',arrangeWorkspaceNavigation);
else mobileWorkspace.addListener?.(arrangeWorkspaceNavigation);
const operationalLinks=[...document.querySelectorAll("[data-operational-link]")];
const operationalSections=[...document.querySelectorAll("[data-operational-page]")];
const routeSections={
 "tracking":"shipments-form","reports":"cost-report-form",
 "new-project":"project","suppliers":"suppliers-form","products":"products-form",
 "compliance":"product_compliance-form","exchange-rates":"fx_rates-form","costs":"export-expense-form"
};
const reportWords=window.werkarResults.labels[lang]||window.werkarResults.labels.en;
for(const label of reportWords.slice(9,11)){
 const th=document.createElement("th");th.textContent=label;
 $("performance-suppliers").closest("table").tHead.rows[0].append(th);
}
for(const link of operationalLinks){
 if(link.dataset.operationalLink==="reports"){link.textContent=reportWords[13];continue}
 const form=$(routeSections[link.dataset.operationalLink]);
 link.textContent=link.dataset.operationalLink==="costs"
   ? {tr:"Maliyetler ve Masraflar",fr:"Coûts et dépenses",de:"Kosten und Ausgaben",en:"Costs and expenses"}[lang]
   : form.closest("section").querySelector("h2").textContent;
}
function showPanelPage(page,operation="",writeUrl=true) {
 if (!panelPages.some(button => button.dataset.panelPage === page && !button.hidden)) return;
 closeWorkspaceMenus();
 setMobileMenu(false);
 for (const button of panelPages) {
   const active = button.dataset.panelPage === page;
   $(button.dataset.panelPage).hidden = !active;
   if (active) button.setAttribute("aria-current","page");
   else button.removeAttribute("aria-current");
 }
 for(const section of operationalSections) section.classList.toggle("inactive-operation", Boolean(operation)&&section.dataset.operationalPage!==operation&&!(operation==="reports"&&(section.contains($("cost-report-form"))||section.contains($("finance-form")))));
 $("entry-center").classList.toggle("focused-operation", Boolean(operation));
 for(const link of operationalLinks) {
   if(link.dataset.operationalLink===operation)link.setAttribute("aria-current","page");
   else link.removeAttribute("aria-current");
 }
 if(operation)document.querySelector('[data-panel-page="entry-center"]').removeAttribute("aria-current");
 const enteringSuppliers=operation==="suppliers"&&!supplierRoute;
 supplierRoute=operation==="suppliers";if(!supplierRoute){supplierCreating=false;supplierEditingId="";supplierListPending=false;}else if(enteringSuppliers){supplierListPending=true;}if(supplierRoute&&records.suppliers)renderSupplierWorkspace();else syncSupplierSidebars();
 $("route-status").hidden=true;
 if(writeUrl && location.hash!=="#"+(operation||page)) history.pushState(null,"","#"+(operation||page));
 if(page==="cockpit-center")document.dispatchEvent(new Event("werkar:cockpit-open"));
 if(page==="brand-center")document.dispatchEvent(new Event("werkar:brand-open"));
 if(page==="supplier-directory-center")document.dispatchEvent(new Event("werkar:supplier-directory-open"));
}
for(const id of ["project-picker-items","project-directory-items"]){
 $(id).addEventListener("click",event=>{
   const button=event.target.closest("[data-project-id]");
   if(button){
     const projectId=button.dataset.projectId;
     selectActiveProject(projectId,true,id==="project-directory-items"&&$("project-show-archived").checked);
     if(id==='project-picker-items'){$("project-picker-disclosure").open=false;$("project-picker-summary").focus({preventScroll:true})}
     else {savedProjectMenu.open=false;savedProjectSummary.focus({preventScroll:true})}
   }
 });
}
$("project-search").addEventListener("input",renderProjectLists);
$("project-show-archived-label").textContent=({en:"Show archived projects",tr:"Arşivlenen projeleri göster",de:"Archivierte Projekte anzeigen",fr:"Afficher les projets archivés"})[lang]||"Show archived projects";
$("project-show-archived").addEventListener("change",()=>{if(!$("project-show-archived").checked&&archivedProject(activeProject()))selectActiveProject((records.projects||[]).find(project=>!archivedProject(project))?.id||"");else renderProjectLists()});
$("project-create").addEventListener("click",()=>{
 if(!capabilities?.write.includes("projects"))return;
 $("project").reset();
 operationalLinks.find(link=>link.dataset.operationalLink==="new-project")?.click();
});
for (const button of panelPages) button.addEventListener("click",()=>{
 showPanelPage(button.dataset.panelPage);
 if(mobileWorkspace.matches&&!button.hidden){
   const target=$(button.dataset.panelPage),heading=target.querySelector('h2');
   if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}else menuToggle.focus({preventScroll:true});target.scrollIntoView({block:'start'});
 }
});
for(const link of operationalLinks) link.addEventListener("click",()=>{
 const operation=link.dataset.operationalLink;
 showPanelPage("entry-center",operation);
 const section=$(routeSections[operation]).closest("section");
 const heading=section.querySelector("h2");
 heading.tabIndex=-1;
 heading.focus({preventScroll:true});
 section.scrollIntoView({block:"start"});
});
function openPanelRoute(){
 if(!capabilities)return;
 const route=location.hash.slice(1)||"entry-center";
 const operation=operationalLinks.find(link=>link.dataset.operationalLink===route);
 const page=panelPages.find(link=>link.dataset.panelPage===route);
 if(operation&&!operation.hidden){showPanelPage("entry-center",route,false);return;}
 if(page&&!page.hidden){showPanelPage(route,"",false);return;}
 showPanelPage("entry-center","",false);
 if(operation||page){
   $("route-status").textContent=document.documentElement.lang==="tr"?"403 · Yetkisiz erişim":"403 · Forbidden";
   $("route-status").hidden=false;
 }
}
window.addEventListener("hashchange",openPanelRoute);
document.addEventListener("click",event=>{
 const print=event.target.closest("[data-print-type]");
 if(print)document.dispatchEvent(new CustomEvent("werkar:print-document",{detail:{type:print.dataset.printType,id:print.dataset.printId}}));
});
window.werkarCockpit = {
 canOpen(formId) {
   if(!token)return false;
   if(formId==="order-preview-form")return canPreviewOrder();
   const target=$(formId);
   return Boolean(target&&!target.hidden&&!target.closest("section").hidden);
 },
 open(formId,projectId,productId,quotationId) {
   if(!this.canOpen(formId))return;
   if(projectId&&activeProjectId!==projectId)selectActiveProject(projectId);
   showPanelPage(formId==="order-preview-form"?"orders-center":"entry-center",$(formId).closest("section").dataset.operationalPage||"");
   const target=$(formId);
   const choose=(name,value)=>{
     const select=target.elements?.namedItem(name);
     if(value&&select?.tagName==="SELECT"&&[...select.options].some(option=>option.value===value)){
       select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
     }
   };
   choose("project_id",projectId);choose("certificate_project_id",projectId);choose("product_id",productId);choose("quotation_id",quotationId);
   if(formId==="products-form"){window.werkarCatalogUI?.openProductForm();return;}
   if(formId==="project"){
     const row=[...$("rows").rows].find(item=>item.dataset.projectId===projectId);
     (row||$("rows")).scrollIntoView({block:"center"});return;
   }
   target.scrollIntoView({block:"start"});
   target.querySelector("input:not([hidden]),select:not([hidden]),button")?.focus({preventScroll:true});
 }
};
window.werkarSupplierResourceAccess=()=>({read:!!token&&!!capabilities?.read.includes("supplier_resources"),write:!!token&&!!capabilities?.write.includes("supplier_resources")});
window.werkarSupplierDirectoryAccess=()=>({read:!!token&&!!capabilities?.read.includes("supplier_directory"),write:!!token&&!!capabilities?.write.includes("supplier_directory")});
function applyCapabilities(){
 menuToggle.hidden=false;setMobileMenu(false);
 panelPages.find(button=>button.dataset.panelPage==="supplier-directory-center").hidden=!capabilities.read.includes("supplier_directory");
 $("project-picker").hidden=$("project-directory").hidden=!capabilities.read.includes("projects");
 $("project-create-card").hidden=!capabilities.write.includes("projects");
 const exportAllowed=capabilities.roles.some(role=>role==="administrator"||role==="finance");
 $("export-expense-center").hidden=!exportAllowed;
 $("order-export-expenses").hidden=!exportAllowed;
 $("final-approval-center").hidden=!capabilities?.roles.includes("administrator");
 $("review-center").hidden=!capabilities?.roles.some(r=>["administrator","auditor","project_manager","finance"].includes(r));
 $("audit-center").hidden=!capabilities?.roles.some(r=>["administrator","auditor"].includes(r));
 $("approval-check-center").hidden=!capabilities?.read.includes("quotation_decisions");
 panelPages.find(button=>button.dataset.panelPage==="cockpit-center").hidden=!capabilities.read.includes("projects");
 panelPages.find(button=>button.dataset.panelPage==="users-center").hidden=!capabilities.roles.includes("administrator");
 panelPages.find(button=>button.dataset.panelPage==="orders-center").hidden=!canPreviewOrder();
 panelPages.find(button=>button.dataset.panelPage==="brand-center").hidden=!capabilities.roles.includes("administrator");
 const canRead=r=>capabilities?.read.includes(r),canWrite=r=>capabilities?.write.includes(r);
 for(const resource of Object.keys(masterFields)){
 const form=$(resource+"-form"),rows=$(resource+"-rows"),section=(form||rows)?.closest("section");
 if(section && resource!=="purchase_orders")section.hidden=!canRead(resource)&&!canWrite(resource);
 if(form)form.hidden=!canWrite(resource);
 }
 $("project").closest("section").hidden=!canWrite("projects");
 $("rows").closest("section").hidden=!canRead("projects");
 for(const [id,resource] of [["compare-form","quotation_totals"],["shipment-summary-form","shipment_summary"],["fx-lookup-form","fx_lookup"],["cost-report-form","cost_report"],["executive-dashboard","dashboard"],["performance-report","dashboard"],["finance-report","dashboard"]]){
 const el=$(id);if(el)el.closest("section").hidden=!canRead(resource);
 }
 for(const link of operationalLinks)link.hidden=$(routeSections[link.dataset.operationalLink]).closest("section").hidden;
 refreshWorkspaceGroups();openPanelRoute();
}
async function loadMaster(resource){if(!token||!capabilities?.read.includes(resource))return;const current=session;const data=await api("GET",undefined,resource);if(current!==session||!token)return;populate(resource,data.items);refreshProjectRows();}
const updateTracking=window.werkarTracking.mount(lang);
$("logout").addEventListener("click",()=>updateTracking(null,[],[],false));
function refreshProjectRows(){
 if(capabilities?.read.includes("shipments"))updateTracking(activeProject(),projectRows("shipments",records.shipments||[]),records.shipment_events||[],capabilities.write.includes("shipment_events"));
 for(const resource of Object.keys(masterFields))if(records[resource])renderMasterRows(resource);
}
let selectedSupplierId="", supplierCreating=false, supplierEditingId="";
let supplierRoute=false,supplierListPending=false;
function syncSupplierSidebars(){
 const allowed=Boolean(capabilities?.read.includes("suppliers")),active=supplierRoute&&allowed;
 $("project-picker").hidden=$("project-directory").hidden=!capabilities?.read.includes("projects");
 const workspace=$("supplier-workspace");if(!workspace)return;
 let toolbar=$("supplier-context-toolbar");
 if(!toolbar){toolbar=document.createElement("div");toolbar.id="supplier-context-toolbar";workspace.prepend(toolbar);
  for(const id of ["supplier-active-sidebar","supplier-saved-sidebar"]){
   const el=document.createElement("details");el.id=id;const heading=document.createElement("summary"),pop=document.createElement("div");pop.className="workspace-menu-popover";el.append(heading,pop);toolbar.append(el);
   el.addEventListener("toggle",()=>{if(el.open){closeWorkspaceMenus();for(const other of toolbar.querySelectorAll('details[open]'))if(other!==el)other.open=false}});
   el.addEventListener("keydown",event=>{if(event.key==="Escape"&&el.open){event.preventDefault();el.open=false;heading.focus({preventScroll:true})}});
  }
  document.addEventListener("click",event=>{if(toolbar.isConnected&&!event.target.closest("#supplier-context-toolbar"))for(const el of toolbar.querySelectorAll("details[open]"))el.open=false});
 }
 toolbar.hidden=!active;if(!active){for(const el of toolbar.querySelectorAll("details"))el.open=false;return;}
 const labels={en:["Active suppliers","Saved suppliers","Search suppliers","Create new supplier"],tr:["Aktif tedarikçiler","Kayıtlı tedarikçiler","Tedarikçi ara","Yeni tedarikçi oluştur"],de:["Aktive Lieferanten","Gespeicherte Lieferanten","Lieferanten suchen","Neuen Lieferanten erstellen"],fr:["Fournisseurs actifs","Fournisseurs enregistrés","Rechercher","Créer un nouveau fournisseur"]}[lang];
 const left=$("supplier-active-sidebar"),right=$("supplier-saved-sidebar");
 left.querySelector("summary").textContent=labels[0];right.querySelector("summary").textContent=labels[1];const activeList=document.createElement("div");activeList.className="project-list";
 for(const p of (records.suppliers||[]).filter(p=>!p.archived_at&&["approved","active"].includes(String(p.status||"").toLowerCase()))){const btn=document.createElement("button");btn.type="button";btn.textContent=p.name;btn.setAttribute("aria-pressed",String(p.id===selectedSupplierId));btn.onclick=()=>{selectedSupplierId=p.id;supplierCreating=false;supplierEditingId="";renderSupplierWorkspace();left.open=false;left.querySelector("summary").focus()};activeList.append(btn)}
 left.querySelector(".workspace-menu-popover").replaceChildren(activeList);
 right.querySelector(".workspace-menu-popover").replaceChildren($("supplier-search"),$("supplier-directory"),$("supplier-create"));
 if(supplierListPending&&records.suppliers){supplierListPending=false;setTimeout(()=>{if(supplierRoute&&!supplierCreating&&right.isConnected){right.open=true}},0)}
}

function supplierLinks(products,ids){
 const catalogues=new Map(),websites=new Map();
 for(const product of products){
  if(!ids.has(product.id)||!product.catalogue_url)continue;
  let url;
  try{url=new URL(product.catalogue_url)}catch{continue}
  if(!["https:","http:"].includes(url.protocol)||url.username||url.password)continue;
  if(/\.pdf$/i.test(url.pathname)){
   if(!catalogues.has(url.href))catalogues.set(url.href,product.name+" · PDF");
  }else if(url.origin==="https://arifkosar-source.github.io"&&/^\/werkar-website\/catalogs\/.+\.html$/i.test(url.pathname)){
   catalogues.set(url.href,product.name);
  }else{
   websites.set(url.href,url.pathname==="/"?url.hostname:product.name+" · "+url.hostname);
   if(["www.enderpen.com.tr","enderpen.com.tr"].includes(url.hostname)&&url.pathname==="/"){
    catalogues.set("https://arifkosar-source.github.io/werkar-website/catalogs/turkey/enderpen/WERKAR_Enderpen_2027.html","Enderpen 2027 · WERKAR");
   }
  }
 }
 return {catalogues:[...catalogues],websites:[...websites]};
}
function supplierComplianceDetails(container,supplier,products){
 const labels={
 en:["Supplier evidence","Loading…","No documents for this supplier.","Could not load documents.","Add document","Scope","Company","Profile only","Finished assembly","Linked product","Market (ISO)","Document title","Report ID","Issuer","Manufacturer / plant","Tested configuration","Evidence URL (HTTPS)","Expires on","Save document","Not verified","Expired","First 200 documents shown.","No expiry recorded"],
 tr:["Tedarikçiye ait belgeler","Yükleniyor…","Bu tedarikçiye ait belge yok.","Belgeler yüklenemedi.","Belge ekle","Kapsam","Firma","Sadece profil","Bitmiş ürün","Bağlı ürün","Pazar (ISO)","Belge adı","Rapor numarası","Düzenleyen kurum","Üretici / tesis","Test edilen konfigürasyon","Belge bağlantısı (HTTPS)","Son geçerlilik tarihi","Belgeyi kaydet","Doğrulanmadı","Süresi doldu","İlk 200 belge gösteriliyor.","Son geçerlilik tarihi kayıtlı değil"],
 de:["Lieferantennachweise","Lädt…","Keine Nachweise für diesen Lieferanten.","Nachweise konnten nicht geladen werden.","Nachweis hinzufügen","Umfang","Unternehmen","Nur Profil","Fertigprodukt","Verknüpftes Produkt","Markt (ISO)","Dokumenttitel","Berichtsnummer","Aussteller","Hersteller / Werk","Geprüfte Konfiguration","Nachweislink (HTTPS)","Gültig bis","Nachweis speichern","Nicht verifiziert","Abgelaufen","Die ersten 200 Nachweise werden angezeigt.","Kein Ablaufdatum erfasst"],
 fr:["Justificatifs du fournisseur","Chargement…","Aucun justificatif pour ce fournisseur.","Impossible de charger les justificatifs.","Ajouter un document","Portée","Entreprise","Profilé seul","Produit assemblé","Produit associé","Marché (ISO)","Titre du document","Numéro du rapport","Organisme émetteur","Fabricant / usine","Configuration testée","Lien du justificatif (HTTPS)","Valable jusqu’au","Enregistrer","Non vérifié","Expiré","Les 200 premiers documents sont affichés.","Aucune date d’expiration enregistrée"]
 }[lang];
 const make=(parent,tag,text="")=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
 const box=make(container,"details");box.id="supplier-compliance";box.open=true;
 make(box,"summary",labels[0]);
 const output=make(box,"div");output.setAttribute("role","status");
 const scopes={company:labels[6],profile:labels[7],finished_assembly:labels[8]};
 const current=session,path="supplier_compliance?supplier_id="+encodeURIComponent(supplier.id);
 let loadId=0;
 const live=()=>current===session&&selectedSupplierId===supplier.id&&box.isConnected;
 const refresh=async()=>{
   const request=++loadId;
   output.textContent=labels[1];
   try{
     const data=await api("GET",undefined,path);
     if(!live()||request!==loadId)return;
     output.replaceChildren();
     const docs=(data.items||[]).filter(d=>d.supplier_id===supplier.id&&Object.hasOwn(scopes,d.scope));
     for(const doc of docs){
       const row=make(output,"p",[doc.title,scopes[doc.scope],doc.sku,doc.market_country,
         doc.reference,doc.issuer,doc.maker,doc.configuration,doc.expires_on||labels[22],
         doc.status==="expired"?labels[20]:labels[19]].filter(Boolean).join(" · "));
       try{
         const link=new URL(doc.evidence_url);
         if(link.protocol==="https:"&&!link.username&&!link.password){
           const a=make(row,"a"," ↗ "+labels[16]);a.href=link.href;a.target="_blank";a.rel="noopener noreferrer";
         }
       }catch{}
     }
     if(!docs.length)output.textContent=labels[2];
     if(data.has_more)make(output,"p",labels[21]);
   }catch{if(live()&&request===loadId)output.textContent=labels[3]}
 };
 if(capabilities.write.includes("supplier_compliance")&&!supplier.archived_at){
   const editor=make(box,"details");make(editor,"summary",labels[4]);
   const form=make(editor,"form");
   const select=(name,title,options)=>{
     const label=make(form,"label",title),el=make(label,"select");el.name=name;
     for(const [value,text] of options){const option=make(el,"option",text);option.value=value}
     return el;
   };
   const input=(name,title,type,max,required=false)=>{
     const label=make(form,"label",title),el=make(label,"input");
     el.name=name;el.type=type;if(max)el.maxLength=max;el.required=required;return el;
   };
   const scope=select("scope",labels[5],Object.entries(scopes));
   const product=select("product_id",labels[9],[["","—"],...products.map(p=>[p.id,p.sku+" · "+p.name])]);
   const market=input("market_country",labels[10],"text",2,true);market.pattern="[A-Z]{2}";
   market.addEventListener("input",()=>{market.value=market.value.toUpperCase()});
   input("title",labels[11],"text",200,true);
   input("reference",labels[12],"text",200,true);
   input("issuer",labels[13],"text",200,true);
   const maker=input("maker",labels[14],"text",200);
   const config=input("configuration",labels[15],"text",1000);
   input("evidence_url",labels[16],"url",1000,true);
   input("expires_on",labels[17],"date");
   const button=make(form,"button",labels[18]);button.type="submit";
   const feedback=make(form,"p");feedback.setAttribute("role","status");
   const sync=()=>{for(const el of [product,maker,config]){
     const company=scope.value==="company";el.disabled=company;el.required=!company;el.parentElement.hidden=company;
   }};
   scope.addEventListener("change",sync);sync();
   form.addEventListener("submit",async event=>{
     event.preventDefault();if(!live()||button.disabled)return;
     button.disabled=true;feedback.textContent="";
     try{
       await api("POST",Object.fromEntries(new FormData(form)),path);
       if(!live())return;
       form.reset();sync();editor.open=false;await refresh();
     }catch(error){if(live())feedback.textContent=error.message}
     finally{if(live())button.disabled=false}
   });
 }
 refresh();
}
function supplierDetails(container,supplier,ids,openStatus){
 const copy={
  en:["Products","Quotes","Compliance documents","Change history","Impact preview","Archive","Restore","Archived","Loaded records only. Existing links are retained. Archived suppliers cannot receive new orders.","No records","Loading…"],
  tr:["Ürünler","Teklifler","Uygunluk belgeleri","Değişiklik geçmişi","Etki ön izlemesi","Arşivle","Geri yükle","Arşivde","Yalnızca yüklenen kayıtlar. Bağlantılar korunur. Arşivdeki firmaya yeni sipariş verilemez.","Kayıt yok","Yükleniyor…"],
  de:["Produkte","Angebote","Nachweise","Änderungsverlauf","Auswirkungen","Archivieren","Wiederherstellen","Archiviert","Nur geladene Einträge. Verknüpfungen bleiben erhalten. Keine neuen Bestellungen für archivierte Lieferanten.","Keine Einträge","Lädt…"],
  fr:["Produits","Devis","Justificatifs","Historique","Aperçu des effets","Archiver","Restaurer","Archivé","Données chargées uniquement. Les liens sont conservés. Aucune nouvelle commande pour les fournisseurs archivés.","Aucune donnée","Chargement…"]
 }[lang];
 const read=k=>capabilities.read.includes(k);
 const add=(parent,tag,text)=>{
   const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 };
 const section=(title,items,label,url)=>{
   const box=add(container,"details","");
   add(box,"summary",title+" · "+items.length);
   for(const item of items){
     const p=add(box,"p",label(item).filter(Boolean).join(" · "));
     if(url&&item[url]){
       try{
         const dest=new URL(item[url]);
         if(dest.protocol==="https:"&&!dest.username&&!dest.password){
           const a=add(p,"a"," ↗ "+title);a.href=dest.href;a.target="_blank";a.rel="noopener noreferrer";
         }
       }catch{}
     }
   }
 };
 const summary=[];
 if(read("supplier_products")&&read("products")){
   const products=(records.products||[]).filter(p=>ids.has(p.id));
   section(copy[0],products,p=>[p.sku,p.name,p.model,p.technical_specs],"image_url");
   summary.push(copy[0]+" "+products.length);
 }
 if(read("supplier_compliance"))supplierComplianceDetails(container,supplier,
   (records.products||[]).filter(p=>ids.has(p.id)));
 if(read("quotations")){
   const quotes=(records.quotations||[]).filter(q=>q.supplier_id===supplier.id);
   section(copy[1],quotes,q=>[q.reference,q.quote_date,q.status,q.currency,q.incoterm,q.named_place,q.valid_until]);
   summary.push(copy[1]+" "+quotes.length);
 }
 const button=(id,label)=>{
   const b=add(container,"button",label);b.id=id;b.type="button";return b;
 };
 const impact=button("supplier-impact",copy[4]),history=button("supplier-history",copy[3]);
 if(capabilities.write.includes("suppliers")){
   const archive=button("supplier-archive",supplier.archived_at?copy[6]:copy[5]);
   archive.onclick=()=>openStatus(supplier.archived_at?"restore":"archive",archive.textContent);
 }
 const output=add(container,"div","");output.setAttribute("role","status");output.id="supplier-report";
 let generation=0;
 impact.onclick=()=>{generation++;output.textContent=[...summary,copy[8]].join(" · ")};
 history.onclick=async()=>{
   const request=++generation,current=session;
   output.textContent=copy[10];
   const valid=()=>request===generation&&current===session&&selectedSupplierId===supplier.id&&output.isConnected;
   try{
     const result=await api("GET",undefined,"suppliers?history="+encodeURIComponent(supplier.id));
     if(!valid())return;
     output.replaceChildren();
     for(const row of result.items||[]){
       if(row.supplier_id===supplier.id)add(output,"p",[row.created_at,row.action,row.reason].join(" · "));
     }
     if(!output.childElementCount)output.textContent=copy[9];
   }catch(e){if(valid())output.textContent=e.message}
 };
 if(supplier.archived_at)$("supplier-banner").textContent=supplier.name+" · "+copy[7];
}
function renderSupplierWorkspace(){
 const form=$("suppliers-form"), section=form.closest("section");
 const labels={en:["Supplier information","Choose a supplier","Search suppliers","Create new supplier","Company","Country","City","Website","Contact","Email","Phone","No matching suppliers"],tr:["Tedarikçi bilgileri","Tedarikçi seçin","Tedarikçi ara","Yeni tedarikçi oluştur","Firma","Ülke","Şehir","Web sitesi","Yetkili","E-posta","Telefon","Eşleşen tedarikçi yok"],de:["Lieferanteninformationen","Lieferant auswählen","Lieferanten suchen","Neuen Lieferanten erstellen","Firma","Land","Stadt","Website","Kontakt","E-Mail","Telefon","Keine passenden Lieferanten"],fr:["Informations fournisseur","Choisir un fournisseur","Rechercher","Créer un nouveau fournisseur","Entreprise","Pays","Ville","Site web","Contact","E-mail","Téléphone","Aucun fournisseur"]}[document.documentElement.lang]||[];
 let workspace=$("supplier-workspace");
 if(!workspace){
   workspace=document.createElement("div");workspace.id="supplier-workspace";
   const summary=document.createElement("div"), banner=document.createElement("p"), fields=document.createElement("dl"), directory=document.createElement("div"), search=document.createElement("input"), list=document.createElement("div"), create=document.createElement("button");
   summary.id="supplier-summary";banner.id="supplier-banner";banner.className="project-banner";fields.id="supplier-fields";fields.className="project-information-grid";summary.append(banner,fields);
   search.id="supplier-search";search.type="search";search.autocomplete="off";search.addEventListener("input",renderSupplierWorkspace);
   list.id="supplier-directory";list.className="project-list";create.id="supplier-create";create.type="button";create.addEventListener("click",()=>{selectedSupplierId="";supplierEditingId="";supplierCreating=true;form.reset();renderSupplierWorkspace();const saved=$("supplier-saved-sidebar");if(saved)saved.open=false;form.querySelector("input")?.focus()});
   directory.append(search,list,create);workspace.append(summary,directory);directory.hidden=true;workspace.style.marginBottom="20px";form.before(workspace);
 }
 const items=records.suppliers||[], search=$("supplier-search"), list=$("supplier-directory"), create=$("supplier-create");
 search.placeholder=labels[2];search.setAttribute("aria-label",labels[2]);create.textContent=labels[3];create.hidden=!Boolean(capabilities?.write.includes("suppliers"));
 const selected=items.find(p=>p.id===selectedSupplierId);if(!selected)selectedSupplierId="";
 const query=search.value.trim().toLocaleLowerCase(lang);
 list.replaceChildren();for(const p of items.filter(p=>[p.name,p.country_code,p.city].join(" ").toLocaleLowerCase(lang).includes(query))){
   const button=document.createElement("button");button.type="button";button.setAttribute("aria-pressed",String(p.id===selectedSupplierId));button.textContent=p.name;const small=document.createElement("small");small.textContent=[p.city,p.country_code].filter(Boolean).join(" · ");button.append(small);button.addEventListener("click",()=>{selectedSupplierId=p.id;supplierCreating=false;supplierEditingId="";renderSupplierWorkspace();const saved=$("supplier-saved-sidebar");if(saved){saved.open=false;saved.querySelector("summary").focus()}else list.querySelector('[aria-pressed="true"]')?.focus()});list.append(button);
 }
 if(!list.children.length)list.textContent=labels[11];
 const statusLabels={en:{approved:"Active",pending:"Pending review",inactive:"Inactive"},tr:{approved:"Aktif",pending:"İnceleme bekliyor",inactive:"Pasif"},de:{approved:"Aktiv",pending:"Prüfung ausstehend",inactive:"Inaktiv"},fr:{approved:"Actif",pending:"En attente",inactive:"Inactif"}}[lang]||{};
 let statusSelect=form.querySelector('select[name="status"]');
 if(!statusSelect){const label=document.createElement("label"),caption=document.createElement("span");caption.id="supplier-status-label";statusSelect=document.createElement("select");statusSelect.name="status";statusSelect.required=true;label.append(caption,statusSelect);form.querySelector("button").before(label);}
 $("supplier-status-label").textContent=({en:"Status",tr:"Durum",de:"Status",fr:"Statut"})[lang]||"Status";
 const previousStatus=statusSelect.value||"pending";statusSelect.replaceChildren();
 for(const value of ["pending","approved","inactive"]){const option=document.createElement("option");option.value=value;option.textContent=statusLabels[value]||value;statusSelect.append(option);}
 statusSelect.value=previousStatus;
 $("supplier-banner").textContent=selected?selected.name+" · "+(statusLabels[selected.status]||selected.status||"—"):labels[1];const fields=$("supplier-fields");fields.replaceChildren();
 if(selected)for(const [i,k] of ["name","country_code","city","website","contact_name","email","phone"].entries()){const pair=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=labels[i+4];dd.textContent=selected[k]||"—";if(k==="website"&&selected[k]){try{const url=new URL(selected[k]);if(["https:","http:"].includes(url.protocol)){const link=document.createElement("a");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.textContent=selected[k];dd.replaceChildren(link)}}catch{}}pair.append(dt,dd);fields.append(pair)}
 let links=$("supplier-catalogue-links");if(!links){links=document.createElement("div");links.id="supplier-catalogue-links";fields.after(links)}links.replaceChildren();
 if(selected){
 const heading=document.createElement("h3");heading.textContent={en:"Product catalogues",tr:"Ürün katalogları",de:"Produktkataloge",fr:"Catalogues produits"}[lang];links.append(heading);
 const productIds=new Set((records.supplier_products||[]).filter(p=>p.supplier_id===selected.id).map(p=>p.product_id));
 const groups=supplierLinks(records.products||[],productIds);
 for(const [href,title] of supplierManufacturerCatalogues(selected.name)){
  if(!groups.catalogues.some(([url])=>href===url))groups.catalogues.push([href,title]);
 }
 if(!groups.catalogues.length){
  const p=document.createElement("p");p.textContent={en:"No linked product catalogues",tr:"Bağlı ürün kataloğu bulunmuyor",de:"Keine verknüpften Produktkataloge",fr:"Aucun catalogue produit associé"}[lang];links.append(p);
 }
 for(const group of [groups.catalogues,groups.websites]){
  if(group===groups.websites&&group.length){
   const title=document.createElement("h3");
   title.textContent={en:"External websites",tr:"Dış web siteleri",de:"Externe Websites",fr:"Sites externes"}[lang];links.append(title);
  }
  for(const [href,label] of group){
   const p=document.createElement("p"),a=document.createElement("a");
   a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;p.append(a);links.append(p);
  }
 }
 supplierDetails(links,selected,productIds,openStatus);
 }
 const editLabels=({en:["Edit","Cancel","Change reason"],tr:["Düzenle","İptal","Değişiklik gerekçesi"],de:["Bearbeiten","Abbrechen","Änderungsgrund"],fr:["Modifier","Annuler","Motif de modification"]})[document.documentElement.lang]||["Edit","Cancel","Change reason"];
 let edit=$("supplier-edit"),cancel=$("supplier-cancel"),reason=$("supplier-edit-reason");
 if(!edit){
  edit=document.createElement("button");edit.id="supplier-edit";edit.type="button";$("supplier-summary").append(edit);
  cancel=document.createElement("button");cancel.id="supplier-cancel";cancel.type="button";form.append(cancel);
  reason=document.createElement("label");reason.id="supplier-edit-reason";const caption=document.createElement("span"),input=document.createElement("input");input.name="reason";input.maxLength=500;reason.append(caption,input);form.querySelector("button").before(reason);
 }
 const editing=supplierCreating&&!!selected&&supplierEditingId===selected.id;
 edit.textContent=editLabels[0];cancel.textContent=editLabels[1];reason.firstChild.textContent=editLabels[2];
 edit.hidden=!selected||!!selected.archived_at||!Boolean(capabilities?.write.includes("suppliers"));
 let lifecycle=$("supplier-status-action"),dialog=$("supplier-status-dialog");
 if(!lifecycle){
  lifecycle=document.createElement("button");lifecycle.id="supplier-status-action";lifecycle.type="button";edit.after(lifecycle);
  dialog=document.createElement("dialog");dialog.id="supplier-status-dialog";
  const title=document.createElement("h3"),label=document.createElement("label"),caption=document.createElement("span"),input=document.createElement("textarea"),save=document.createElement("button"),close=document.createElement("button"),error=document.createElement("p");
  title.id="supplier-status-title";caption.id="supplier-status-reason-label";input.id="supplier-status-reason";input.maxLength=500;input.required=true;save.id="supplier-status-save";close.id="supplier-status-cancel";error.id="supplier-status-error";error.setAttribute("role","alert");label.append(caption,input);dialog.append(title,label,error,save,close);document.body.append(dialog);
  close.onclick=()=>dialog.close();
 }
 const lifecycleLabels=({en:["Deactivate","Activate","Change reason","Confirm","Cancel"],tr:["Pasife al","Aktife al","Değişiklik gerekçesi","Onayla","İptal"],de:["Deaktivieren","Aktivieren","Änderungsgrund","Bestätigen","Abbrechen"],fr:["Désactiver","Activer","Motif","Confirmer","Annuler"]})[document.documentElement.lang]||["Deactivate","Activate","Change reason","Confirm","Cancel"];
 const targetStatus=selected?.status==="approved"?"inactive":"approved";
 lifecycle.textContent=lifecycleLabels[targetStatus==="inactive"?0:1];lifecycle.hidden=!selected||!!selected.archived_at||!Boolean(capabilities?.write.includes("suppliers"));
 lifecycle.onclick=()=>openStatus("status",lifecycle.textContent);
 function openStatus(operation,actionLabel){
  const id=selected.id,current=session,reasonInput=$("supplier-status-reason"),save=$("supplier-status-save"),error=$("supplier-status-error");
  $("supplier-status-title").textContent=actionLabel+" — "+selected.name;$("supplier-status-reason-label").textContent=lifecycleLabels[2];save.textContent=lifecycleLabels[3];$("supplier-status-cancel").textContent=lifecycleLabels[4];reasonInput.value="";error.textContent="";
  save.onclick=async()=>{if(!reasonInput.value.trim()){reasonInput.reportValidity();return}save.disabled=true;try{await api("POST",{operation,id,...(operation==="status"?{status:targetStatus}:{}),reason:reasonInput.value.trim()},"suppliers");if(current!==session)return;dialog.close();await loadMaster("suppliers")}catch(e){if(current===session)error.textContent=e.message}finally{save.disabled=false}};
  dialog.showModal();reasonInput.focus();
 };

 edit.onclick=()=>{form.reset();for(const k of ["name","country_code","city","website","contact_name","email","phone","status"]){form.elements.namedItem(k).value=selected[k]||""}supplierEditingId=selected.id;supplierCreating=true;renderSupplierWorkspace();form.querySelector("input")?.focus()};
 cancel.onclick=()=>{supplierCreating=false;supplierEditingId="";form.reset();renderSupplierWorkspace()};
 reason.hidden=!editing;reason.querySelector("input").required=editing;reason.querySelector("input").disabled=!editing;
 form.elements.namedItem("status").disabled=editing;
 form.hidden=!supplierCreating||!Boolean(capabilities?.write.includes("suppliers"));$("supplier-summary").hidden=supplierCreating;
 $("suppliers-rows").closest(".scroll").hidden=true;
 syncSupplierSidebars();
}
function renderMasterRows(resource){if(resource==="suppliers"){renderSupplierWorkspace();return}const rows=$(resource+"-rows");rows.replaceChildren();for(const raw of projectRows(resource,records[resource])){const p=resource==="products"?(globalThis.werkarCatalogUI?.localizedRecord(raw)||raw):raw;const tr=document.createElement("tr");for(const k of masterFields[resource]){const td=document.createElement("td");const source={product_id:"products",project_id:"projects",supplier_id:"suppliers",quotation_id:"quotations",purchase_order_id:"purchase_orders",shipment_id:"shipments",cost_id:"cost_entries",fx_rate_id:"fx_rates"}[k];td.textContent=source?((source==="products"?window.werkarCatalogUI?.localizedRecord(records[source]?.find(x=>x.id===p[k])||{})?.name:undefined)||records[source]?.find(x=>x.id===p[k])?.name||records[source]?.find(x=>x.id===p[k])?.reference||records[source]?.find(x=>x.id===p[k])?.order_number||records[source]?.find(x=>x.id===p[k])?.rate_date||p[k]):(k==="volume_m3"?(p.length_cm*p.width_cm*p.height_cm/1000000).toFixed(3):(p[k]??""));tr.append(td)}
 if(resource==="project_products"&&p.variants?.length)window.werkarVariants.display(tr.insertCell(),p.variants);
 const printType={quotations:"quotation",purchase_orders:"order",product_compliance:"certificate"}[resource];
 if(printType){
   const cell=tr.insertCell();
   const button=document.createElement("button");
   button.type="button";
   button.dataset.printType=printType;
   button.dataset.printId=p.id;
   button.textContent=document.documentElement.lang==="tr"?"Yazdır / PDF":"Print / PDF";
   cell.append(button);
 }
 rows.append(tr)}}
for(const resource of Object.keys(masterFields).filter(r=>$(r+"-form"))){$(resource+"-form").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter;btn.disabled=true;try{const payload=Object.fromEntries(new FormData(e.target));if(resource==="suppliers"&&supplierCreating&&supplierEditingId){payload.operation="update";payload.id=supplierEditingId;}if(resource==="project_products"){
 payload.quantity=Number(payload.quantity);
 const variants=window.werkarVariants.read();
 if(variants.length)payload.variants=variants;
}if(resource==="quotation_costs")payload.included_in_price=Number(payload.included_in_price);if(resource==="shipment_packages")for(const k of ["length_cm","width_cm","height_cm","gross_weight_kg"])payload[k]=Number(payload[k]);if(capabilities?.job_queue&&queuedMasterForms.has(resource)&&payload.operation!=="update"){const job=await queueJob(resource,payload);if(current===session&&token){e.target.reset();if(resource==="suppliers"){supplierCreating=false;supplierEditingId="";renderSupplierWorkspace()}queuedMessage(job.sequence)}return}await api("POST",payload,resource);if(current!==session)return;e.target.reset();if(resource==="suppliers"){supplierCreating=false;supplierEditingId="";renderSupplierWorkspace()}message("Record saved.");try{await loadMaster(resource);if(resource==="products"&&payload.certificate_requirements)await loadMaster("product_compliance");if(resource==="quotation_decisions")await loadMaster("quotations");if(resource==="shipment_events")await loadMaster("shipments")}catch{if(current===session)message("Record saved; list refresh failed.")}}catch(err){if(current===session)message(err.message)}finally{btn.disabled=false}})}
$("auth").addEventListener("submit",()=>{session++});
$("logout").addEventListener("click",()=>{session++;window.werkarCatalogUI?.clear();selectedSupplierId="";supplierCreating=false;supplierEditingId="";supplierRoute=false;syncSupplierSidebars();$("supplier-active-sidebar")?.remove();$("supplier-saved-sidebar")?.remove();$("supplier-workspace")?.remove();for(const source of Object.keys(records))delete records[source];$("project-show-archived").checked=false;selectActiveProject("");for(const resource of Object.keys(masterFields)){$(resource+"-rows").replaceChildren();$(resource+"-form")?.reset()}});
const masterLoadGroups = [
  ["suppliers", "products"],
  ["product_compliance", "project_products", "supplier_products", "quotations"],
  ["quotation_lines", "quotation_costs", "quotation_decisions", "purchase_orders"],
  ["shipments"],
  ["shipment_packages", "shipment_documents", "shipment_events"],
  ["fx_rates", "cost_entries"],
  ["cost_conversions"],
];

new MutationObserver(async () => {
  if ($("panel").hidden || !token) return;
  const current = session;
  let firstFailure;
  for (const resources of masterLoadGroups) {
    const results = await Promise.allSettled(resources.map(loadMaster));
    if (current !== session || !token || $("panel").hidden) return;
    firstFailure ??= results.find(result => result.status === "rejected");
  }
  if (firstFailure) message(firstFailure.reason.message);
}).observe($("panel"), { attributes: true, attributeFilter: ["hidden"] });

let comparisonRevision = 0;
function clearComparison() {
  comparisonRevision++;
  $("compare-rows").replaceChildren();
  $("compare-warning").textContent = "";
}
$("compare-form").addEventListener("change", clearComparison);
document.addEventListener("werkar:active-project",clearComparison);
$("compare-form").addEventListener("submit",async e=>{
 e.preventDefault();
 clearComparison();
 const current=session, revision=comparisonRevision, btn=e.submitter;
 const ids=Object.fromEntries(new FormData(e.target)), rows=$("compare-rows"), warning=$("compare-warning");
 const a=records.quotations?.find(x=>x.id===ids.first),b=records.quotations?.find(x=>x.id===ids.second);
 if(!a||!b||a.id===b.id||a.project_id!==b.project_id){warning.textContent="Select two different quotations for the same project.";return}
 btn.disabled=true;
 try{const [x,y]=await Promise.all([a,b].map(q=>api("GET",undefined,"quotation_totals?id="+encodeURIComponent(q.id))));if(current!==session||revision!==comparisonRevision||!token)return;
 for(const c of new Set([...Object.keys(x.amounts),...Object.keys(y.amounts)])){const tr=document.createElement("tr");for(const v of [c,x.amounts[c]??"—",y.amounts[c]??"—"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}rows.append(tr)}
 warning.textContent="Recorded subtotals only; missing costs, quantities, delivery terms and exchange rates must be checked before selection. "+a.incoterm+" / "+b.incoterm;
 }catch(err){if(current===session&&revision===comparisonRevision)warning.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{clearComparison();$("compare-form").reset()});

$("shipment-summary-form").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter,out=$("shipment-summary-output");out.textContent="";btn.disabled=true;try{const id=new FormData(e.target).get("shipment_id"),s=await api("GET",undefined,"shipment_summary?id="+encodeURIComponent(id));if(current!==session||!token)return;out.textContent=s.package_count+" packages · "+Number(s.volume_m3).toFixed(3)+" m³ · "+Number(s.weight_kg).toFixed(2)+" kg"}catch(err){if(current===session)out.textContent=err.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{$("shipment-summary-form").reset();$("shipment-summary-output").textContent=""});

let referenceRate=null;
function clearReferenceRate(){referenceRate=null;$("fx-copy").disabled=true;$("fx-lookup-output").textContent=""}
$("fx-lookup-form").addEventListener("input",clearReferenceRate);
$("fx-lookup-form").addEventListener("submit",async e=>{e.preventDefault();clearReferenceRate();const current=session,btn=e.submitter,p=new URLSearchParams(new FormData(e.target));btn.disabled=true;try{const result=await api("GET",undefined,"fx_lookup?"+p.toString());if(current!==session||!token||p.toString()!==new URLSearchParams(new FormData(e.target)).toString())return;referenceRate=result;$("fx-lookup-output").textContent=[result.rate_date,result.source_currency+" / "+result.target_currency,result.rate_decimal,result.source_name].join(" · ");$("fx-copy").disabled=false}catch(err){if(current===session)$("fx-lookup-output").textContent=err.message}finally{btn.disabled=false}});
$("fx-copy").addEventListener("click",()=>{if(!referenceRate||!token)return;const form=$("fx_rates-form");for(const k of ["rate_date","source_currency","target_currency","rate_decimal","source_name","source_reference"])form.elements.namedItem(k).value=referenceRate[k];document.dispatchEvent(new Event("werkar:historic-rate"));form.scrollIntoView({block:"start"})});
$("logout").addEventListener("click",()=>{clearReferenceRate();$("fx-lookup-form").reset()});

let costReportRevision=0;
function clearCostReport(){
 costReportRevision++;
 $("profit-view").replaceChildren();
 $("cost-report-rows").replaceChildren();
 $("cost-report-status").textContent="";
}
$("cost-report-form").addEventListener("input",clearCostReport);
$("cost-report-form").addEventListener("change",clearCostReport);
document.addEventListener("werkar:active-project",clearCostReport);
$("cost-report-form").addEventListener("submit",async e=>{
 e.preventDefault();clearCostReport();const current=session,btn=e.submitter,rows=$("cost-report-rows"),out=$("cost-report-status"),params=new URLSearchParams(new FormData(e.target)),revision=costReportRevision;btn.disabled=true;
 const isCurrent=()=>current===session&&token&&revision===costReportRevision;
 try{const report=await api("GET",undefined,"cost_report?"+params.toString());if(!isCurrent())return;
 window.werkarResults.mount($("profit-view"),report,lang);
 for(const row of report.rows){const tr=document.createElement("tr");for(const value of [row.type,row.estimatedCount?row.estimated:"—",row.actualCount?row.actual:"—",row.variance??"—",row.missing]){const td=document.createElement("td");td.textContent=String(value);tr.append(td)}rows.append(tr)}
 out.textContent=translate("Recorded subtotals")+" ("+report.currency+"). "+translate("Missing conversions")+": "+report.missing.length+". "+translate("Report completeness has not been verified.");
 }catch(err){if(isCurrent())out.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{$("cost-report-form").reset();clearCostReport()});

$("dashboard-refresh").addEventListener("click",async ()=>{
 const current=session,btn=$("dashboard-refresh"),rows=$("dashboard-rows"),out=$("dashboard-status");rows.replaceChildren();out.textContent="";btn.disabled=true;
 try{const report=await api("GET",undefined,"dashboard");if(current!==session||!token)return;
 for(const [name,items] of Object.entries(report.metrics)){for(const item of items){const tr=document.createElement("tr");for(const v of [name,item.status??"Total",item.count]){const td=document.createElement("td");td.textContent=String(v);tr.append(td)}rows.append(tr)}}
 out.textContent=translate("Updated")+": "+report.generated_at+ " · "+translate("Date basis")+": "+report.date_basis+" · "+translate("Financial totals unavailable.");
 }catch(err){if(current===session)out.textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{$("dashboard-rows").replaceChildren();$("dashboard-status").textContent=""});

function clearPerformance(){for(const id of ["performance-projects","performance-suppliers"])$(id).replaceChildren();for(const id of ["performance-status","performance-risks"])$(id).textContent=""}
$("performance-refresh").addEventListener("click",async()=>{
 const current=session,btn=$("performance-refresh");clearPerformance();btn.disabled=true;
 try{const report=await api("GET",undefined,"dashboard?view=performance");if(current!==session||!token)return;
 for(const [id,items,keys] of [["performance-projects",report.projects,["code","name","status","quotation_count","order_count","overdue_count"]],["performance-suppliers",report.suppliers,["name","country_code","quotation_count","order_count","punctuality","overdue_departures"]]])for(const item of items){const tr=document.createElement("tr");for(const k of keys){const td=document.createElement("td");td.textContent=k==="punctuality"?window.werkarResults.score(item):String(item[k]??"—");tr.append(td)}$(id).append(tr)}
 $("performance-risks").textContent=translate("Expired quotations")+": "+report.expired_quotations+ " · "+translate("Unresolved document records")+": "+report.unresolved_document_records;
 $("performance-status").textContent=reportWords[11]+" · "+report.as_of+" Vancouver · Max. "+report.limit;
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
 $("finance-status").textContent=translate("Recorded subtotals")+" ("+report.currency+"). "+translate("Missing conversions")+": "+report.missing.length+". "+translate("Completeness not verified.");$("finance-export").disabled=false;
 }catch(err){if(current===session)$("finance-status").textContent=err.message}finally{btn.disabled=false}
});
$("finance-export").addEventListener("click",()=>{
 if(!token||!financeReport)return;const r=financeReport;
 const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const lines=[["Currency",r.currency],["Generated",r.generated_at],["From",r.from??""],["To",r.to??""],["Completeness","Not verified"],["Missing conversions",r.missing.length],["Cost type","Estimated","Actual","Variance","Missing conversions"],...r.rows.map(x=>[x.type,x.estimatedCount?x.estimated:"",x.actualCount?x.actual:"",x.variance,x.missing])];
 const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(l=>l.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="werkar-finance-"+r.currency+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$("logout").addEventListener("click",()=>{clearFinance();$("finance-form").reset()});

function canPreviewOrder() {
 return capabilities?.write.includes("purchase_order_preview");
}
const orderForm=$("order-preview-form");
const orderStatus=$("order-preview-status");
$("order-export-expenses").addEventListener("click",()=>{
 const quote=records.quotations?.find(item=>item.id===orderForm.elements.quotation_id.value);
 window.werkarCockpit.open("export-expense-form",quote?.project_id);
});
const priceForm=$("quotation_lines-form"),previous=document.createElement("div");
previous.className="wk-specs";
priceForm.elements.unit_price_decimal.closest("label").after(previous);
const variantLabel=document.createElement("label"),variantChoice=document.createElement("select");
variantChoice.name="variant_id";variantChoice.disabled=true;variantLabel.hidden=true;
const variantTitle={en:"Product variant",tr:"Ürün seçeneği",de:"Produktvariante",fr:"Variante du produit"}[lang];
variantLabel.append(variantTitle,variantChoice);
priceForm.elements.product_id.closest("label").after(variantLabel);
function clearVariant(){
 variantChoice.replaceChildren();variantChoice.disabled=true;variantChoice.required=false;variantLabel.hidden=true;
 delete variantChoice.dataset.context;
}
function showHistory(){
 previous.replaceChildren();
 if(!token||!capabilities?.read.includes("quotation_lines"))return;
 const fields=priceForm.elements;
 const quote=records.quotations?.find(q=>q.id===fields.quotation_id.value&&q.project_id===activeProject()?.id);
 const assigned=records.project_products?.find(x=>x.project_id===quote?.project_id&&x.product_id===fields.product_id.value);
 const context=JSON.stringify([quote?.id,assigned?.product_id,assigned?.variant_ids]);
 if(context!==variantChoice.dataset.context){
   clearVariant();
   variantChoice.dataset.context=context;
   if(assigned?.variants?.length){
     variantChoice.disabled=false;variantChoice.required=true;variantLabel.hidden=false;
     variantChoice.add(new Option("—",""));
     assigned.variants.forEach((spec,i)=>{
       const id=assigned.variant_ids?.[i];
       if(id)variantChoice.add(new Option(Object.values(spec).join(" · "),id));
     });
   }
 }
 const variant=variantChoice.value;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Vancouver"}).format(new Date());
 if(["suppliers","supplier_products","project_products","quotations"].every(key=>capabilities.read.includes(key))){
   const offers=window.werkarCosting.alternatives(records,quote,fields.product_id.value,fields.unit.value.trim(),fields.quantity_decimal.value,today,variant);
   if(offers.length){
     const details=document.createElement("details"),title=document.createElement("summary");
     title.textContent={tr:"Diğer tedarikçiler · Birim fiyatlar",en:"Other suppliers · Unit prices",fr:"Autres fournisseurs · Prix unitaires",de:"Andere Lieferanten · Stückpreise"}[lang]+" ("+offers.length+")";
     details.append(title);
     for(const {supplier,q,line,link} of offers){
       const row=document.createElement("p");
       row.textContent=[supplier.name,link.supplier_reference,q.reference,line.quantity_decimal+" "+line.unit,
         line.unit_price_decimal+" "+q.currency,q.incoterm+" "+q.named_place,"📅 "+q.valid_until].filter(Boolean).join(" · ");
       details.append(row);
     }
     previous.append(details);
   }
 }
 const past=window.werkarCosting.history(records,quote,fields.product_id.value,fields.unit.value.trim(),today).filter(({line})=>assigned?.variants?.length?variant&&line.variant_id===variant:!line.variant_id);
 if((past.length||previous.childElementCount)&&assigned?.variants?.length){
   const warning=document.createElement("p");
   warning.className="wk-variant-warning";
   warning.textContent={tr:"Seçilen ölçü ve kaplamayı teklif belgesiyle kontrol edin.",
     en:"Prices are for the product. Check dimensions and finish against the original quote.",
     fr:"Prix par produit. Vérifiez les dimensions et la finition sur le devis original.",
     de:"Produktpreise. Maße und Oberfläche mit dem Originalangebot abgleichen."}[lang];
   previous.prepend(warning);
 }
 if(!past.length)return;
 const header=document.createElement("summary"),list=document.createElement("details");
 header.textContent={tr:"Önceki teklif fiyatları",en:"Previous prices",fr:"Prix précédents",de:"Frühere Preise"}[lang]+" · "+past.length;
 list.append(header);previous.append(list);
 for(const {line,q,expired} of past){
   const row=document.createElement("p");
   row.textContent=[q.reference,q.quote_date,line.quantity_decimal+" "+line.unit,line.unit_price_decimal+" "+q.currency,
     expired?{tr:"Süresi doldu",en:"Expired",fr:"Expiré",de:"Abgelaufen"}[lang]:q.valid_until].filter(Boolean).join(" · ");
   if(capabilities.read.includes("project_products")&&window.werkarCosting.canReuse(records,quote,q,line,fields.quantity_decimal.value,today,variant)){
     const use=document.createElement("button");
     use.type="button";use.textContent={tr:"Fiyatı kullan",en:"Use price",fr:"Utiliser",de:"Übernehmen"}[lang];
     use.onclick=()=>{fields.unit_price_decimal.value=line.unit_price_decimal;fields.unit_price_decimal.focus()};
     row.append(" ",use);
   }
   list.append(row);
 }
}
for(const k of ["quotation_id","product_id","unit","quantity_decimal"])priceForm.elements[k].addEventListener("input",showHistory);
priceForm.addEventListener("change",showHistory);
priceForm.addEventListener("reset",()=>{clearVariant();previous.replaceChildren()});
document.addEventListener("werkar:active-project",showHistory);
$("logout").addEventListener("click",()=>{clearVariant();previous.replaceChildren()});
const estimate=document.createElement("div"),costButton=document.createElement("button");
estimate.id="wk-estimate";
costButton.type="button";
costButton.textContent={tr:"Maliyet ve firma taslağı",en:"Cost and supplier draft",fr:"Coût et brouillon fournisseur",de:"Kosten und Lieferantenentwurf"}[lang];
orderStatus.after(costButton,estimate);
let costRevision=0;
function resetCost(){costRevision++;estimate.replaceChildren();costButton.disabled=false}
orderForm.elements.quotation_id.addEventListener("change",resetCost);
document.addEventListener("werkar:active-project",resetCost);
$("logout").addEventListener("click",resetCost);
costButton.onclick=async()=>{
 resetCost();
 if(!token||!canPreviewOrder())return;
 const q=records.quotations?.find(row=>row.id===orderForm.elements.quotation_id.value&&row.project_id===activeProject()?.id);
 if(!q){estimate.textContent=translate("Quotation");return}
 const rev=costRevision;
 costButton.disabled=true;
 try{
   const totals=await api("GET",undefined,"quotation_totals?id="+encodeURIComponent(q.id));
   if(rev!==costRevision||!token)return;
   const selected=key=>(records[key]||[]).filter(r=>r.quotation_id===q.id);
   window.werkarCosting.mount(estimate,lang,q,records.suppliers?.find(s=>s.id===q.supplier_id),selected("quotation_lines"),selected("quotation_costs"),records.products||[],records.project_products||[],totals,
     capabilities.read.includes("fx_lookup")?(currency,date)=>api("GET",undefined,"fx_lookup?"+new URLSearchParams({currency,date})):null);
 }catch{
   if(rev===costRevision)estimate.textContent={tr:"Teklif veya proje bilgileri eksik. Paneli yenileyin.",en:"Incomplete quote. Refresh panel.",fr:"Devis incomplet. Actualisez.",de:"Daten fehlen. Neu laden."}[lang];
 }finally{if(rev===costRevision)costButton.disabled=false}
};
let orderRevision=0;
function clearOrderPreview() {
 orderRevision++;
 orderStatus.textContent="";
}
document.addEventListener("werkar:active-project",clearOrderPreview);
orderForm.addEventListener("input",clearOrderPreview);
orderForm.addEventListener("change",clearOrderPreview);
orderForm.addEventListener("submit",async event=>{
 event.preventDefault();
 if (!token || !canPreviewOrder()) return;
 clearOrderPreview();
 const current=session,revision=orderRevision,button=event.submitter;
 const isCurrent=()=>current===session&&revision===orderRevision&&token;
 button.disabled=true;
 try {
   const payload=Object.fromEntries(new FormData(orderForm));
   if(capabilities?.job_queue){
     const job=await queueJob("purchase_order_preview",payload);
     if(isCurrent())orderStatus.textContent=translate("Job queued")+" #"+job.sequence;
     return;
   }
   const result=await api("POST",payload,"purchase_order_preview");
   if (isCurrent()) orderStatus.textContent=translate(result.quotationAccepted
     ?"Order details checked.":"An accepted quotation is required.")+" "+
     translate("Purchase order creation is disabled pending final approval controls.");
 } catch (error) {
   if (isCurrent()) orderStatus.textContent=error.message;
 } finally {
   button.disabled=false;
 }
});
$("logout").addEventListener("click",()=>{
 clearOrderPreview();
 orderForm.reset();
 showPanelPage("entry-center");
 for (const button of panelPages) if(button.dataset.panelPage!=="entry-center")button.hidden=true;menuToggle.hidden=true;setMobileMenu(false);
});

async function loadUsers(){
 const current=session;const data=await api("GET",undefined,"users");if(current!==session||!token)return;
 const rows=$("users-rows");rows.replaceChildren();
 for(const u of data.items){const tr=document.createElement("tr");for(const v of [u.display_name,u.roles,u.status]){const td=document.createElement("td");td.textContent=v??"";tr.append(td)}
 const td=document.createElement("td"),btn=document.createElement("button");btn.type="button";btn.textContent=translate(u.status==="active"?"Disable":"Activate");btn.disabled=(u.roles||"").split(",").includes("administrator");btn.addEventListener("click",async()=>{btn.disabled=true;try{await api("POST",{action:"set_status",id:u.id,status:u.status==="active"?"disabled":"active"},"users");if(current===session&&token)await loadUsers()}catch(e){if(current===session&&token)$("users-status").textContent=e.message}finally{btn.disabled=false}});td.append(btn);if(u.status==="disabled"&&!btn.disabled){const select=document.createElement("select");select.multiple=true;select.setAttribute("aria-label","Account roles");for(const role of ["project_manager","procurement","logistics","finance","auditor"]){const opt=document.createElement("option");opt.value=role;opt.textContent=translate(role);opt.selected=(u.roles||"").split(",").includes(role);select.append(opt)}const save=document.createElement("button");save.type="button";save.textContent=translate("Save roles");save.addEventListener("click",async()=>{save.disabled=true;try{await api("POST",{action:"set_roles",id:u.id,roles:Array.from(select.selectedOptions,o=>o.value)},"users");if(current===session&&token)await loadUsers()}catch(e){if(current===session&&token)$("users-status").textContent=e.message}finally{save.disabled=false}});td.append(select,save)}tr.append(td);rows.append(tr)}
}
$("users-refresh").addEventListener("click",async()=>{try{await loadUsers()}catch(e){if(token)$("users-status").textContent=e.message}});
$("users-create").addEventListener("submit",async e=>{e.preventDefault();const current=session,btn=e.submitter,f=new FormData(e.target);btn.disabled=true;try{const payload={identity_subject:f.get("identity_subject"),display_name:f.get("display_name"),roles:f.getAll("roles")};if(capabilities?.job_queue){const job=await queueJob("users",payload);if(current===session&&token){e.target.reset();$("users-status").textContent=translate("Job queued")+" #"+job.sequence}return}await api("POST",payload,"users");if(current!==session||!token)return;e.target.reset();$("users-status").textContent=translate("Account created (disabled).");await loadUsers()}catch(err){if(current===session&&token)$("users-status").textContent=err.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{$("users-center").hidden=true;$("users-rows").replaceChildren();$("users-create").reset();$("users-status").textContent=""});

function clearApproval(){ $("approval-check-issues").replaceChildren();$("approval-check-status").textContent=""; }
$("approval-check-form").addEventListener("change",clearApproval);
$("approval-check-form").addEventListener("submit",async e=>{
 e.preventDefault();clearApproval();const current=session,id=new FormData(e.target).get("quotation_id"),btn=e.submitter;btn.disabled=true;
 try{const report=await api("GET",undefined,"quotation_decisions?check="+encodeURIComponent(id));if(current!==session||!token||id!==new FormData(e.target).get("quotation_id"))return;
 for(const issue of report.issues){const li=document.createElement("li");li.textContent=issue;$("approval-check-issues").append(li)}
 $("approval-check-status").textContent=translate(report.recordChecksPassed?"Record checks passed.":"Missing or invalid records.")+" "+translate("Final approval remains disabled.");
 }catch(err){if(current===session&&token)$("approval-check-status").textContent=err.message}finally{btn.disabled=false}
});
$("logout").addEventListener("click",()=>{clearApproval();$("approval-check-form").reset();$("approval-check-center").hidden=true});

let auditItems=[];
function renderAudit(){const rows=$("audit-rows"),q=$("audit-filter").value.toLowerCase();rows.replaceChildren();for(const item of auditItems){const values=[item.created_at,item.display_name||item.user_id,item.action,item.resource,item.outcome];if(!values.join(" ").toLowerCase().includes(q))continue;const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");td.textContent=v??"";tr.append(td)}rows.append(tr)}}
$("audit-filter").addEventListener("input",renderAudit);
$("audit-refresh").addEventListener("click",async()=>{const current=session,btn=$("audit-refresh");btn.disabled=true;auditItems=[];renderAudit();$("audit-status").textContent="";try{const data=await api("GET",undefined,"audit");if(current!==session||!token)return;auditItems=data.items;renderAudit();$("audit-status").textContent="Latest "+data.limit+" access records; access permission does not establish successful completion."}catch(e){if(current===session&&token)$("audit-status").textContent=e.message}finally{btn.disabled=false}});
$("logout").addEventListener("click",()=>{auditItems=[];$("audit-filter").value="";renderAudit();$("audit-status").textContent="";$("audit-center").hidden=true});

let reviewId=null, reviewRevision=0;
function clearReviews(){reviewRevision++;reviewId=null;$("review-rows").replaceChildren();$("review-submit").hidden=true;$("review-status").textContent="";}
function isCurrentReview(id, current, revision) {
 return current === session && revision === reviewRevision && token &&
   id === new FormData($("review-query")).get("quotation_id");
}
async function loadReviews(id,current,revision){
 const data=await api("GET",undefined,"review_evidence?quotation_id="+encodeURIComponent(id));
 if (!isCurrentReview(id, current, revision)) return;
 reviewId=id;const rows=$("review-rows");rows.replaceChildren();
 for(const item of data.items){const tr=document.createElement("tr");for(const k of ["review_type","outcome","reviewer_id","evidence_reference","notes","created_at","quotation_snapshot_hash"]){const td=document.createElement("td");td.textContent=String(item[k]??"");tr.append(td)}rows.append(tr)}
 const select=$("review-submit").elements.namedItem("review_type");select.replaceChildren();
 for(const [role,type] of [["project_manager","technical"],["finance","financial"]])if(capabilities.roles.includes(role)){const opt=document.createElement("option");opt.value=type;opt.textContent=translate(type);select.append(opt)}
 $("review-submit").hidden=!select.options.length;$("review-status").textContent=(data.readiness.currentReviewsPassed?"Current reviews passed.":data.readiness.issues.join(" · "))+" | Stale reviews: "+data.readiness.staleCount+" | Final approval disabled.";
}
$("review-query").addEventListener("change",clearReviews);
$("review-query").addEventListener("submit",async e=>{
 e.preventDefault();
 clearReviews();
 const current=session, revision=reviewRevision, id=new FormData(e.target).get("quotation_id");
 e.submitter.disabled=true;
 try {
   await loadReviews(id,current,revision);
 } catch (err) {
   if (isCurrentReview(id,current,revision)) $("review-status").textContent=err.message;
 } finally {
   e.submitter.disabled=false;
 }
});
$("review-submit").addEventListener("submit",async e=>{
 e.preventDefault();
 const current=session, revision=reviewRevision, id=reviewId;
 if (!id || !isCurrentReview(id,current,revision)) return;
 const body=Object.fromEntries(new FormData(e.target));
 e.submitter.disabled=true;
 try {
   await api("POST",{...body,quotation_id:id},"review_evidence");
   if (!isCurrentReview(id,current,revision)) return;
   e.target.reset();
   await loadReviews(id,current,revision);
 } catch (err) {
   if (isCurrentReview(id,current,revision)) $("review-status").textContent=err.message;
 } finally {
   e.submitter.disabled=false;
 }
});
$("logout").addEventListener("click",()=>{clearReviews();$("review-query").reset();$("review-submit").reset();$("review-center").hidden=true});

let finalApprovalRevision = 0;
function clearFinalApproval() {
 finalApprovalRevision++;
 $("final-approval-status").textContent="";
 $("final-approval-issues").replaceChildren();
}
$("final-approval-query").addEventListener("change",clearFinalApproval);
$("final-approval-query").addEventListener("submit",async e=>{
 e.preventDefault();
 clearFinalApproval();
 const current=session, revision=finalApprovalRevision, id=new FormData(e.target).get("quotation_id");
 const btn=e.submitter;
 const isCurrent=()=>current===session && revision===finalApprovalRevision && token &&
   id===new FormData(e.target).get("quotation_id");
 btn.disabled=true;
 try {
   const data=await api("GET",undefined,"final_approval?quotation_id="+encodeURIComponent(id));
   if (!isCurrent()) return;
   for (const issue of data.issues) {
     const li=document.createElement("li");
     li.textContent=issue;
     $("final-approval-issues").append(li);
   }
   $("final-approval-status").textContent=translate(data.eligible?"Eligibility checks passed.":"Eligibility checks failed.")+" "+translate("Final approval unavailable.");
 } catch (err) {
   if (isCurrent()) $("final-approval-status").textContent=err.message;
 } finally {
   btn.disabled=false;
 }
});
$("logout").addEventListener("click",()=>{clearFinalApproval();$("final-approval-query").reset();$("final-approval-center").hidden=true});
})();
