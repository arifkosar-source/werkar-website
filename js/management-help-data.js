// Entries follow the stable form or section IDs in management.html.
// Columns are purpose, ordered actions, and an operating rule, in English and Turkish.
window.werkarHelpGuides = {
  "supplier-catalogue-center":[
    ["Compare supplier products and estimate a selling price for an open project.","Filter the catalogue; select products; choose project and delivery terms; check pricing and rates; transfer the draft.","Fixed expenses use the project currency. Use quantity allocation only with matching units."],
    ["Tedarikçilerin ürünlerini karşılaştırın ve açık bir proje için satış fiyatı tahmini hazırlayın.","Kataloğu filtreleyin; ürünleri seçin; proje ve teslim şeklini belirleyin; fiyatları ve kurları kontrol edin; taslağı aktarın.","Sabit giderleri proje para biriminde girin. Miktara göre dağıtımda birimler aynı olmalıdır."],
    ["project","orders-center","export-expense-form"]
  ],
  "brand-form":[
    ["Manage the identity displayed at sign-in, in the panel and on documents for {{brand_name}}.","Confirm your company details; choose the primary color; upload PNG or SVG logos; save the settings.","Contact information is included in branded document output."],
    ["{{brand_name}} için girişte, panelde ve belgelerde görünen kurumsal kimliği yönetin.","Firma bilgilerini kontrol edin; kurumsal rengi seçin; PNG veya SVG logoları yükleyin; ayarları kaydedin.","İletişim bilgileri belge antetinde gösterilir."],
    ["quotations-form","orders-center","product_compliance-form"]
  ],
  "export-expense-form":[
    ["Record export expense items and their descriptions under a project or existing order.","Select the project and optionally the order; choose a category or enter a custom expense; enter date, currency and amount; review the conversion and save; add general notes below.","The recorded transaction-date rate is used when available. Keep unconverted expenses separate from saved conversions."],
    ["İhracat giderlerini açıklamalarıyla projeye veya mevcut siparişe kaydedin.","Projeyi ve varsa siparişi seçin; hazır kalemi veya özel gideri seçin; tarih, para birimi ve tutarı girin; dönüşümü kontrol edip kaydedin; genel notları altta ekleyin.","Varsa işlem tarihine ait kayıtlı kur kullanılır. Dönüşümü bekleyen satırlar çevrilmiş toplama girmez."], ["cost-report-form","finance-form","cockpit-center"]
  ],
  "cockpit-center":[
    ["Review project progress, evidence gaps, permitted financial totals and queue activity.","Filter the project list; select a project; open a related form to complete a missing record.","Totals omit amounts without a valid recorded conversion. The availability of job data follows the staging queue.",],
    ["Proje ilerlemesini, belge eksiklerini, yetkili mali toplamları ve kuyruk durumunu izleyin.","Proje listesini filtreleyin; projeyi seçin; eksik kayıt için bağlantılı formu açın.","Kayıtlı dönüşümü olmayan tutarlar toplama girmez. İş verileri staging kuyruğunun durumuna bağlıdır."], ["project_products-form","product_compliance-form","cost_entries-form","order-preview-form","jobs-center"]
  ],
  project: [
    ["Create the project record used by linked forms.", "Choose the destination country and city; enter a unique project code and the responsible person; choose the project type and base currency; save and wait for its job if queued.", "A project country supplies the certificate market. The suggested base currency does not fetch or save an exchange rate."],
    ["Bağlı formlarda kullanılacak proje kaydını oluşturun.", "Hedef ülke ve şehri seçin; benzersiz proje kodu ve sorumluyu girin; proje türü ve ana para birimini seçin; kaydedin ve sıraya alınmışsa işin tamamlanmasını bekleyin.", "Proje ülkesi sertifika pazarını belirler. Önerilen ana para birimi tek başına kur sorgulamaz veya kaydetmez."], ["projects"]
  ],
  rows: [
    ["View and identify saved projects.", "Locate the project by its code; verify its city, currency and status; use its code when selecting the project in other forms.", "If a newly queued project is missing, check its job before submitting again."],
    ["Kayıtlı projeleri bulun ve ayırt edin.", "Projeyi koduyla bulun; şehir, kur ve durumu kontrol edin; diğer formlarda proje koduyla seçim yapın.", "Yeni proje görünmüyorsa tekrar göndermeden önce kuyruk durumunu kontrol edin."], ["project_products-form","quotations-form","cost_entries-form","product_compliance-form"]
  ],
  "suppliers-form": [
    ["Create a supplier directory entry.", "Choose country and city; enter the organisation and contact details; verify the phone number before saving.", "The phone prefix follows the country. Quote and supplier-product forms use the saved supplier."],
    ["Tedarikçi dizinine kayıt ekleyin.", "Ülke ve şehri seçin; şirketi ve iletişim bilgilerini girin; kaydetmeden önce telefonu doğrulayın.", "Telefon ön eki ülkeye göre gelir. Teklif ve tedarikçi ürünleri formları kayıtlı tedarikçiyi kullanır."], ["quotations-form","supplier_products-form"]
  ],
  "products-form": [
    ["Register a product and its optional certificate requirements.", "Enter the SKU and product name; choose the product group; select a project if adding certificate requirements; review applicable notes and save.", "Use an established group where possible. Checked certificates are requirements awaiting verification."],
    ["Ürünü ve istenen belgeleri kaydedin.", "SKU ve ürün adını girin; ürün grubunu seçin; belge ekleyecekseniz projeyi seçin; kapsam notlarını okuyup kaydedin.", "Mümkünse mevcut ürün grubunu kullanın. İşaretli belgeler doğrulama bekleyen gerekliliklerdir."], ["product_compliance-form","project_products-form","supplier_products-form","quotation_lines-form"]
  ],
  "product_compliance-form": [
    ["Track product evidence and market-specific certificate requirements.", "Select the product and project; review the derived market and conditional questions; choose requirements and add an evidence link when available.", "Check the specific product, code edition and site rules. An auto-selected standard does not establish compliance."],
    ["Ürün kanıtlarını ve pazara bağlı belge gerekliliklerini izleyin.", "Ürünü ve projeyi seçin; gelen pazarı ve koşullu soruları kontrol edin; belgeleri seçip varsa kanıt bağlantısını ekleyin.", "Ürün kapsamını, standart baskısını ve saha şartlarını kontrol edin. Otomatik seçim tek başına uygunluk kanıtı değildir."], ["review-query"]
  ],
  "project_products-form": [
    ["Link a product and quantity to a project.", "Select a recorded project and product; enter a positive quantity and unit; save the relationship.", "Use the same unit consistently when preparing the quotation."],
    ["Ürünü ve miktarını projeye bağlayın.", "Kayıtlı proje ve ürünü seçin; pozitif miktar ve birim girin; ilişkiyi kaydedin.", "Teklif hazırlarken aynı birimi kullanın."], ["quotation_lines-form"]
  ],
  "supplier_products-form": [
    ["Connect a supplier to the products it offers.", "Choose the supplier and product; optionally enter the supplier reference; save.", "Keep the supplier reference separate from your internal SKU."],
    ["Tedarikçiyi sunduğu ürünlerle ilişkilendirin.", "Tedarikçi ve ürünü seçin; varsa tedarikçi referansını ekleyin; kaydedin.", "Tedarikçi referansını kendi SKU kodunuzla karıştırmayın."], ["quotations-form"]
  ],
  "quotations-form": [
    ["Register a supplier quotation for a project.", "Select the project and supplier; enter dates, currency, Incoterm and delivery place; save the quotation then add lines and costs.", "Use the supplier’s written validity date and delivery place."],
    ["Projeye tedarikçi teklifi kaydedin.", "Proje ve tedarikçiyi seçin; tarihleri, para birimini, Incoterm ve teslim yerini girin; kaydedip kalemleri ve giderleri ekleyin.", "Tedarikçinin yazılı geçerlilik tarihi ve teslim yerini kullanın."], ["quotation_lines-form","quotation_costs-form","compare-form"]
  ],
  "quotation_lines-form": [
    ["Record product quantities and unit prices on a quotation.", "Select quotation and product; enter quantity, unit and unit price; save and compare the totals.", "Confirm the unit and decimal precision against the source quotation."],
    ["Teklife ürün miktarları ve birim fiyatları ekleyin.", "Teklif ve ürünü seçin; miktar, birim ve birim fiyat girin; kaydedip toplamı kontrol edin.", "Birimi ve ondalık hassasiyetini kaynak teklifle karşılaştırın."], ["compare-form","approval-check-form"]
  ],
  "quotation_costs-form": [
    ["Record ancillary quotation costs and whether they are included.", "Select a quotation and cost type; enter amount and currency; mark included costs accurately; save.", "Verify the delivery term and inclusion flag to avoid double counting."],
    ["Teklifin ek masraflarını ve dahil olma durumunu kaydedin.", "Teklifi ve gider türünü seçin; tutar ve para birimini girin; dahil olan giderleri işaretleyip kaydedin.", "Mükerrer toplamayı önlemek için teslim koşulunu ve dahil işaretini doğrulayın."], ["compare-form","approval-check-form"]
  ],
  "compare-form": [
    ["Compare recorded subtotals for two quotations in the same project.", "Choose two distinct quotations; run the comparison; inspect currencies, Incoterms and missing costs.", "Changing a selection clears the results. A subtotal does not imply completeness."],
    ["Aynı projedeki iki teklifin kayıtlı ara toplamlarını karşılaştırın.", "İki farklı teklif seçin; karşılaştırın; para birimlerini, Incoterm ve eksik giderleri inceleyin.", "Seçim değişince sonuç temizlenir. Ara toplam teklifin eksiksiz olduğunu göstermez."], ["quotation_decisions-form","approval-check-form"]
  ],
  "quotation_decisions-form": [
    ["Record supported quotation workflow decisions and their reasons.", "Select the quotation; choose the proposed status; document the reason before saving.", "Final acceptance remains locked until the approved release process is enabled."],
    ["Desteklenen teklif kararlarını gerekçeleriyle kaydedin.", "Teklifi seçin; hedef durumu belirleyin; kaydetmeden önce gerekçeyi yazın.", "Nihai kabul, onaylı yayın süreci etkinleşene kadar kilitli kalır."], ["review-query","final-approval-query"]
  ],
  "shipments-form": [
    ["Record logistics for an existing purchase order.", "Select an existing order; enter origin, destination and transport details; save before adding packages or documents.", "Use the shipment reference when linking logistics records."],
    ["Mevcut satın alma siparişinin sevkiyatını kaydedin.", "Mevcut siparişi seçin; menşe, varış ve taşıma bilgilerini girin; paket ve belgelerden önce kaydedin.", "Bağlı lojistik kayıtlarında sevkiyat referansını kullanın."], ["shipment_packages-form","shipment_documents-form","shipment_events-form","shipment-summary-form"]
  ],
  "shipment_packages-form": [
    ["Record each shipment package and its dimensions.", "Select the shipment; enter package reference, measurements and gross weight; save.", "Use the units shown on the form. Verify measured values before relying on totals."],
    ["Sevkiyat paketlerini ve ölçülerini kaydedin.", "Sevkiyatı seçin; paket referansı, ölçüler ve brüt ağırlığı girip kaydedin.", "Formdaki birimleri kullanın. Toplamlara güvenmeden önce ölçüleri doğrulayın."], ["shipment-summary-form"]
  ],
  "shipment_documents-form": [
    ["Associate a logistics document reference with a shipment.", "Select shipment and document type; enter the document reference and supported status; save.", "Confirm that the referenced document is accessible to authorised staff."],
    ["Lojistik belge referansını sevkiyata bağlayın.", "Sevkiyat ve belge türünü seçin; referansı ve desteklenen durumu girip kaydedin.", "Belgeye yetkili personelin erişebildiğini doğrulayın."], ["shipment-summary-form"]
  ],
  "shipment_events-form": [
    ["Record dated shipment milestones.", "Choose the shipment and event; enter the actual date and relevant notes; save.", "Use the date the event occurred. Check prior events before duplicating a milestone."],
    ["Sevkiyat dönüm noktalarını tarihleriyle kaydedin.", "Sevkiyatı ve olayı seçin; gerçekleşen tarih ve ilgili notu girip kaydedin.", "Olayın gerçekleştiği tarihi kullanın. Yeni kayıt öncesi geçmişi kontrol edin."], ["shipment-summary-form"]
  ],
  "shipment-summary-form": [
    ["Summarise the packages, volume and weight of a shipment.", "Select a shipment; show the summary; reconcile metrics against the package records.", "Incomplete package records produce incomplete totals."],
    ["Sevkiyatın paket, hacim ve ağırlığını özetleyin.", "Sevkiyatı seçip özeti açın; değerleri paket kayıtlarıyla karşılaştırın.", "Eksik paket kayıtları eksik toplam verir."], []
  ],
  "fx_rates-form": [
    ["Record a dated exchange rate with its source.", "Choose different source and target currencies; wait for the reference or refresh it; confirm the date and source; save the rate.", "Reference rates are suggestions. For a bank or negotiated rate, edit the value and record its evidence before saving."],
    ["Tarihli döviz kurunu kaynağıyla kaydedin.", "Farklı kaynak ve hedef para birimleri seçin; kur önerisini bekleyin veya yenileyin; tarih ve kaynağı doğrulayıp kaydedin.", "Referans kur öneridir. Banka veya anlaşma kurunu elle girerken kaynağını ve kanıt referansını da yazın."], ["cost_conversions-form","cost-report-form","finance-form"]
  ],
  "cost_entries-form": [
    ["Record original-currency project costs.", "Select a project; choose cost type and estimated or actual basis; enter transaction date, currency and amount; save.", "Use the original amount and retain the source reference. Currency conversion is a separate record."],
    ["Proje maliyetini özgün para biriminde kaydedin.", "Projeyi seçin; gider türü ve tahmini veya gerçekleşen tutarı belirleyin; tarih, para birimi ve tutarı girip kaydedin.", "Özgün tutarı ve kaynak referansını koruyun. Kur dönüşümü ayrı bir kayıttır."], ["cost_conversions-form","cost-report-form"]
  ],
  "cost_conversions-form": [
    ["Link a cost to a recorded historical conversion rate.", "Choose the cost and target currency; select the matching dated rate; save the conversion.", "The rate must match the transaction date and currency direction. Do not substitute the latest reference rate."],
    ["Maliyeti kayıtlı tarihsel kura bağlayın.", "Maliyet ve hedef para birimini seçin; tarihle eşleşen kuru seçip dönüşümü kaydedin.", "Kur işlem tarihi ve para birimi yönüyle eşleşmelidir. Güncel referansı geçmiş işlemin yerine kullanmayın."], ["cost-report-form","finance-form"]
  ],
  "fx-lookup-form": [
    ["Look up a published historical CAD reference rate.", "Select currency and date; run the lookup; inspect the source; copy it to the rate form if appropriate.", "A lookup does not save a rate. Some dates or currencies may have no published observation."],
    ["Yayımlanmış geçmiş CAD referans kurunu sorgulayın.", "Para birimi ve tarihi seçip sorgulayın; kaynağı kontrol edin; uygunsa kur formuna aktarın.", "Sorgulama kayıt oluşturmaz. Bazı tarihler veya para birimleri için yayımlanmış kur bulunmayabilir."], ["fx_rates-form"]
  ],
  "cost-report-form": [
    ["Review recorded cost subtotals for one project.", "Choose the project and reporting currency; show the report; inspect estimate, actual and missing conversion counts.", "Resolve missing conversions before using the report as a total."],
    ["Bir projenin kayıtlı maliyet ara toplamlarını inceleyin.", "Proje ve rapor para birimini seçin; raporu açın; bütçe, gerçekleşen ve eksik dönüşümleri kontrol edin.", "Raporu toplam olarak kullanmadan önce eksik dönüşümleri tamamlayın."], []
  ],
  "executive-dashboard": [
    ["View counts and operational indicators from authorised records.", "Refresh the indicators; check the date basis; investigate unusual counts in the source modules.", "Counts depend on captured records and visible permissions."],
    ["Yetkili kayıtlardan sayıları ve operasyon göstergelerini görün.", "Göstergeleri yenileyin; tarih esasını kontrol edin; beklenmedik sayıları ilgili modülde inceleyin.", "Göstergeler girilmiş kayıtlara ve erişim yetkilerine bağlıdır."], ["performance-report","finance-form"]
  ],
  "performance-report": [
    ["Review project and supplier activity indicators.", "Refresh the report; inspect overdue activity and unresolved documents; follow up in the source records.", "Activity counts measure recorded work, rather than supplier quality."],
    ["Proje ve tedarikçi faaliyet göstergelerini inceleyin.", "Raporu yenileyin; gecikmeleri ve eksik belgeleri kontrol edin; ilgili kayıtları inceleyin.", "Faaliyet sayıları, kayıtlı işlemleri ölçer."], ["shipments-form"]
  ],
  "finance-form": [
    ["Review consolidated financial subtotals.", "Choose the reporting currency and dates; generate the report; check unresolved conversions before exporting.", "An exported CSV has the same completeness limits as the on-screen report."],
    ["Konsolide finansal ara toplamları inceleyin.", "Rapor para birimi ve tarihleri seçin; raporu oluşturun; dışa aktarmadan önce eksik dönüşümleri kontrol edin.", "CSV, ekrandaki raporla aynı kapsam sınırlarına sahiptir."], []
  ],
  "approval-check-form": [
    ["Check quotation record readiness before independent review.", "Select the quotation; run the check; address missing lines, costs or evidence.", "A passed readiness check does not release the quotation."],
    ["Bağımsız inceleme öncesi teklif kayıtlarını kontrol edin.", "Teklifi seçip kontrolü çalıştırın; eksik kalem, masraf veya kanıtı tamamlayın.", "Hazırlık kontrolünden geçmek nihai onay vermez."], ["review-query","final-approval-query"]
  ],
  "audit-center": [
    ["Inspect recent access events your role permits.", "Refresh the history; filter by resource, action or person; inspect the recorded outcome.", "An access event can record permission without proving the requested business action completed."],
    ["Rolünüzün izin verdiği son erişim olaylarını inceleyin.", "Geçmişi yenileyin; kaynak, işlem veya kişiyle filtreleyin; sonucu inceleyin.", "Erişim kaydı, işlemin tamamlandığını tek başına kanıtlamaz."], []
  ],
  "review-query": [
    ["Inspect evidence for independent technical and financial reviews.", "Load the selected quotation; if authorised, record the appropriate evidence and outcome; check for stale reviews after edits.", "Changed quotation data can make earlier evidence stale. Technical and financial reviews must remain independent."],
    ["Bağımsız teknik ve mali inceleme kanıtlarını kontrol edin.", "Teklifi yükleyin; yetkiniz varsa uygun kanıt ve sonucu girin; teklif değişince eski kanıtları kontrol edin.", "Teklif değişikliği önceki kanıtı geçersiz kılabilir. Teknik ve mali incelemeler bağımsız kalmalıdır."], ["final-approval-query"]
  ],
  "final-approval-query": [
    ["Check whether an administrator is eligible to give independent final approval.", "Select a reviewed quotation; run the eligibility check; resolve the displayed reasons.", "This check does not grant final approval or unlock order creation."],
    ["Yöneticinin bağımsız nihai onaya uygun olup olmadığını kontrol edin.", "İncelenmiş teklifi seçin; uygunluğu kontrol edin; gösterilen eksikleri giderin.", "Sorgu nihai onay vermez ve sipariş kilidini açmaz."], ["order-preview-form"]
  ],
  "users-create": [
    ["Manage authorised accounts and roles.", "Review current users; create a disabled account with its verified identity; assign permitted roles before activation.", "Use verified identity details. Only administrators can access this section."],
    ["Yetkili hesapları ve rolleri yönetin.", "Mevcut kullanıcıları inceleyin; doğrulanmış kimlikle pasif hesap oluşturun; etkinleştirmeden önce izin verilen rolleri atayın.", "Doğrulanmış kimlik kullanın. Bu bölüme yalnızca yöneticiler erişir."], []
  ],
  "order-preview-form": [
    ["Check an order draft against its quotation and order number.", "Select the quotation; enter an order number; run the draft check and review the result.", "The draft check does not create a purchase order. Final release is locked."],
    ["Sipariş taslağını teklif ve sipariş numarasıyla kontrol edin.", "Teklifi seçin; sipariş numarasını girin; taslak kontrolünü çalıştırıp sonucu inceleyin.", "Taslak kontrolü sipariş kaydı oluşturmaz. Nihai sipariş kilitli kalır."], ["shipments-form"]
  ],
  "jobs-center": [
    ["Track background jobs submitted from supported forms.", "Find the job number; check the state and timestamp; review any error before resubmitting.", "Where available, a job number can be entered as the next request’s prerequisite."],
    ["Desteklenen formlardan gönderilen arka plan işlerini izleyin.", "İş numarasını bulun; durumu ve zamanı kontrol edin; tekrar göndermeden önce hata açıklamasını okuyun.", "Kullanılabiliyorsa önceki iş numarasını sonraki talebin ön koşulu olarak girebilirsiniz."], []
  ]
};
