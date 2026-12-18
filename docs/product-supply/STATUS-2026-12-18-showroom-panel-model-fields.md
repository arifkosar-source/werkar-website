# Katalog modeli ve panel kaydı — 18 Aralık 2026

[Önceki teklif varyantı doğrulaması](STATUS-2026-12-18-showroom-quote-variant.md) · [PR #13](https://github.com/arifkosar-source/werkar-website/pull/13)

Yerel yönetim paneli inceleme kaynağı e2a4f14551a6ac88ae535cc1c660d5cfc75366fc. PEKSAN PKS 002 ve Kent Kapı URB DV 1001 kodları `js/project-catalog-data.js` içindeki katalog adaylarında ve tarayıcı test verisinde görüldü. Gerçek panel ürün kimliği ve SKU doğrulaması açık.

Yetkili salt okunur karşılaştırmada `products.model` alanını katalog koduyla karşılaştır. Aynı üretici/model için `products.id`, `products.sku` ve varsa `products.catalogue_url` değerini doğrula. `supplier_products.supplier_reference` tedarikçiye bağlı bir referanstır ve ayrı kontrol edilir. Tekil doğrulanmış eşleşme bulunana kadar katalog adayı eşleştirilmemiş kalır.

İlgili yerel `node --test tests/catalogue-revisions.test.mjs` testi geçti (1/1). Yönetici yetkisi, kaynak, yol ve revizyon kontrollerini kapsar. Canlı veya staging ürün kaydı sorgulanmadı.
