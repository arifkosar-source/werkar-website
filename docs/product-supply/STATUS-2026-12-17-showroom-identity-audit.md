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