# 17 Aralık 2026 — Showroom ürün kimliği denetimi

Şema ve varyant işlevi Stage 4 kaynak sürümü 89169ea üzerinden incelendi. Katalog adaylarının kaynağı cf098f3 sürümündeki `js/catalogue-cards.js` dosyasıdır.

| Kimlik | Mevcut kaynak | Showroom eşleştirmesi |
|---|---|---|
| Ürün | `products.id`, benzersiz `sku` | Katalog model etiketi, panel ürün kimliğiyle eşleştirilmeli |
| Tedarikçi | `suppliers.id`, `supplier_products` ve `supplier_reference` | Ürün birden fazla tedarikçiyle ilişkilendirilebilir |
| Üretici | İncelenen ürün kaydında ayrı üretici anahtarı yok | Katalogdaki marka adı üretici eşleştirmesi için adaydır |
| Varyant | `project_product_specs` ve `variantIds` | Kimlik ürün ve ölçü/özelliklere bağlıdır. Adet ayrı değerlendirilir |
| Katalog | `catalogue_revisions` tablosunda slug ve revizyon | Katalog görselini paneldeki ürün veya varyanta bağlayan doğrulanmış kayıt bekliyor |

Üç sentetik Node kontrolü geçti. Aynı ürün ve ölçülerde adet ve alan sırası değişse de kimlik sabit kaldı. Ürün veya ölçü değiştiğinde kimlik değişti.

Pencere ekranındaki Enderpen Highline Classic mevcut katalogda PVC profil olarak kayıtlı. Tam pencere konfigürasyonu ve yayın izni açık. Sıradaki adım, tam model kaynağı bulunduğunda panel ürünü ve üreticiyle teyitli eşleşmeyi kaydetmek.

## SQL kısıtları

Stage 4 dalındaki 0003, 0018, 0022 ve 0023 dosyaları okundu. Yerel bellek içi SQLite deneyi tedarikçi-ürün ve proje-ürün yabancı anahtarlarını doğruladı. Katalog revizyonu tablosunda ürün FK'si yok. Teklif varyantı NULL veya 64 karakter küçük harfli hex kabul ediyor, seri adı reddediliyor. Proje ve teklif tabloları testte asgari şemayla temsil edildi. Canlı/staging D1 incelenmedi. Sonraki adım PKS 002 ve URB DV 1001 için yetkili okuma ortamında mevcut ürün ID/SKU eşleşmesini doğrulamak ve PR #13 ile örtüşmeyi kontrol etmek.

## 21 Aralık 2026 — Staging ürün adayları

Cloudflare üzerinden `werkar-management-staging` Worker'ının DB bağının aynı adlı staging D1'e ait olduğu doğrulandı. 16ad9fe sürümündeki tek salt okunur sorgu iki pilot için de `no_candidate` döndürdü. Tam SKU veya model etiketi eşleşmesi bulunmadı. D1 meta verisi sıfır değişiklik ve sıfır yazılan satır bildirdi. Farklı kayıt adlarıyla saklanmış olabilecek ürünler hakkında sonuç çıkarılmadı. Sırada yetkili ürün listesinde tedarikçi referansı ve katalog sayfası üzerinden adayları karşılaştırmak var. Yeni kayıt oluşturulmadı veya yayın yapılmadı.

## 21 Aralık 2026 — Tedarikçi ve katalog kaynağıyla çapraz kontrol

Bağı doğrulanmış staging D1 üzerinde tek salt okunur sorgu çalıştırıldı. PEKSAN PKS 002 ve Kent Kapı URB DV 1001 için boşluk ve harf farkları giderilmiş model/ad araması, tam tedarikçi referansı, katalog URL'si veya bilinen görsel adı ve katalog revizyonu slug araması ayrı ayrı sıfır aday döndürdü. Yazılan satır sayısı sıfır. Farklı adlandırma ve kaynakla girilmiş kayıtlar bu sorguyla kapsamlı olarak elenmiş sayılmaz. Sırada yetkili üretici/model kaynağına dayanan, mükerrer kayıt kontrolü içeren ürün oluşturma veya eşleme taslağını yerelde doğrulamak var. Yayın yapılmadı.
