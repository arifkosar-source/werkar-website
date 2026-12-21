# TALI DOORS katalog entegrasyonu — 21 Aralık 2026

- İncelenen main commit'i: ee7791f71fc477c5f1bfa8416fa2c8c1c2bf293d.
- feature/tali-door-options dalının karşılaştırmasında görünen iki dosya, main ile aynı içerikte: `catalogues.html` (182e766df533e03a7a6a13998ffe7f674d1e0a6d) ve `js/catalogue-products.js` (1679682c2025d2c5536e702e1025ae437f740d60). Entegrasyon için bu dalı yeniden birleştirmeye gerek yok.
- Katalog kodu alüminyum-ahşap ve WPC kapı ailelerini donanımdan ayrı listeliyor. Seçenekler model bazında sipariş edilebilir varyant envanteri olarak doğrulanmadı.
- Sabit main SHA'sından okunan JavaScript üzerinde `node --check` başarılı. Bu kontrol tarayıcı davranışını, katalog yayın iznini veya gerçek stok durumunu doğrulamaz.
- Sonraki adım: izole Pages paketinde TALI filtreleri ve detay panelini mobil/masaüstü tarayıcıyla doğrula. Birleştirme veya dağıtım yapılmadı.
