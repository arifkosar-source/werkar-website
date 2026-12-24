// Shared, fixed four-language copy for both native template writers.
export const PRICE_LABELS=[
 ['werkar_sku','WERKAR ürün kodu','WERKAR SKU','WERKAR-Artikelnummer','Référence WERKAR'],
 ['manufacturer','Üretici','Manufacturer','Hersteller','Fabricant'],
 ['manufacturer_code','Üretici ürün kodu','Manufacturer code','Herstellerartikelnummer','Code fabricant'],
 ['series_finish','Seri / yüzey','Series / finish','Serie / Oberfläche','Série / finition'],
 ['supplier_reference','Tedarikçi ürün kodu','Supplier reference','Lieferantenartikelnummer','Référence fournisseur'],
 ['variant_size','Kesin varyant / ölçü','Exact variant / size','Genaue Variante / Größe','Variante / dimensions exactes'],
 ['unit','Fiyat birimi','Price unit','Preiseinheit','Unité de prix'],
 ['currency','Para birimi (ISO)','Currency (ISO)','Währung (ISO)','Devise (ISO)'],
 ['net_unit_price','Net birim fiyatı','Net unit price','Netto-Einzelpreis','Prix unitaire net'],
 ['minimum_quantity','Asgari miktar','Minimum quantity','Mindestmenge','Quantité minimale'],
 ['lead_time_days','Termin (gün)','Lead time (days)','Lieferzeit (Tage)','Délai (jours)'],
 ['valid_from','Geçerlilik başlangıcı','Valid from','Gültig ab','Valable du'],
 ['valid_until','Geçerlilik bitişi','Valid until','Gültig bis','Valable jusqu’au'],
 ['incoterm','Teslim şekli','Incoterm','Incoterm','Incoterm'],
 ['named_place','Teslim yeri','Named place','Benannter Ort','Lieu désigné'],
 ['glass_included','Cam dahil mi?','Glass included?','Glas enthalten?','Vitrage inclus ?'],
 ['installation_included','Montaj dahil mi?','Installation included?','Montage enthalten?','Pose incluse ?'],
 ['freight_included','Nakliye dahil mi?','Freight included?','Fracht enthalten?','Transport inclus ?'],
 ['tax_included','Vergi dahil mi?','Tax included?','Steuer enthalten?','Taxes incluses ?'],
 ['price_list_reference','Fiyat listesi / teklif no','Price list / quote reference','Preislisten-/Angebotsreferenz','Référence tarif / devis'],
 ['remarks','Açıklama','Remarks','Bemerkungen','Remarques']
];

export const PRICE_INSTRUCTIONS=[
 ['01','B–E kimlik sütunlarını değiştirmeyin. Her satır ayrı WERKAR SKU’sudur.','Do not change identity columns B–E. Each row is a distinct WERKAR SKU.','Identitätsspalten B–E nicht ändern. Jede Zeile hat eine eigene WERKAR-SKU.','Ne modifiez pas les colonnes B–E. Chaque ligne a une référence WERKAR unique.'],
 ['02','F–V alanlarını doldurun. Fiyat veremiyorsanız fiyat hücresini boş bırakın; sıfır yazmayın.','Fill columns F–V. If no price is available, leave the price blank; do not enter zero.','Spalten F–V ausfüllen. Ohne Preis das Preisfeld leer lassen, keine Null eintragen.','Remplissez les colonnes F–V. Laissez le prix vide si indisponible ; ne saisissez pas zéro.'],
 ['03','Tedarikçi kodu ve kesin varyantı belirtin. Birden fazla varyant için ayrı satır eklemeden WERKAR ile teyitleşin.','State the supplier code and exact variant. Confirm with WERKAR before adding rows for multiple variants.','Lieferantencode und genaue Variante angeben. Weitere Varianten vor zusätzlichen Zeilen mit WERKAR abstimmen.','Indiquez le code fournisseur et la variante exacte. Confirmez avec WERKAR avant d’ajouter des lignes de variantes.'],
 ['04','Birim: pcs, m, m2, kg, set. Para birimi: ISO kodu (TRY, CAD, USD, EUR vb.). Fiyat ve miktar sayı olmalıdır.','Unit: pcs, m, m2, kg, set. Currency: ISO code (TRY, CAD, USD, EUR etc.). Enter price and quantity as numbers.','Einheit: pcs, m, m2, kg, set. Währung: ISO-Code (TRY, CAD, USD, EUR usw.). Preis und Menge numerisch.','Unité : pcs, m, m2, kg, set. Devise : code ISO (TRY, CAD, USD, EUR, etc.). Prix et quantité numériques.'],
 ['05','Tarihleri YYYY-AA-GG yazın. Teslim şekli ve yeri ile geçerlilik süresini belirtin.','Enter dates as YYYY-MM-DD. State delivery term, named place and validity.','Datum JJJJ-MM-TT. Lieferbedingung, benannten Ort und Gültigkeit angeben.','Dates AAAA-MM-JJ. Précisez l’Incoterm, le lieu et la validité.'],
 ['06','Cam, montaj, nakliye ve vergi için yes / no / not_applicable seçin. Fiyat listesinin belge numarasını yazın.','Select yes / no / not_applicable for glass, installation, freight and tax. Include the price list reference.','Für Glas, Montage, Fracht und Steuer yes / no / not_applicable wählen. Preislistenreferenz angeben.','Choisissez yes / no / not_applicable pour vitrage, pose, transport et taxes. Indiquez la référence du tarif.'],
 ['07','Formül, makro veya bağlı dosya kullanmayın. Sütun başlıklarını ve sayfa adlarını değiştirmeyin.','Do not use formulas, macros or linked files. Keep sheet names and column keys unchanged.','Keine Formeln, Makros oder verknüpften Dateien verwenden. Blattnamen und Spaltenschlüssel beibehalten.','N’utilisez ni formule, ni macro, ni fichier lié. Conservez les noms des feuilles et des colonnes.'],
 ['08','Katalog kaydı teknik uygunluk veya sipariş onayı değildir. Gerçek fiyat listesi yetkili kullanıcı tarafından incelenir.','A catalogue entry is not technical approval or an order. An authorized user reviews the returned price list.','Ein Katalogeintrag ist weder technische Freigabe noch Bestellung. Die Preisliste wird geprüft.','Une entrée catalogue n’est ni une validation technique ni une commande. Le tarif retourné sera contrôlé.']
];
