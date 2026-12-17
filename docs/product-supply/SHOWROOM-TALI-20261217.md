# 17 Aralık 2026 — TALI DOORS showroom kaynak kaydı

- Kaynak: Kullanıcı tarafından sağlanan TALI kataloğunun depodaki kopyası `catalogs/china/tali-doors/tali-doors.pdf`. Yerel PDF incelemesi iki geniş sayfa gösterdi. Metin çıkarımı boş döndü, bu nedenle model adı bu yöntemle doğrulanamadı.
- Mevcut okuyucu ve sayfa görselleri: `catalogs/china/tali-doors/index.html` ve `catalogs/china/tali-doors/index-mobile/`. `js/catalogue-cards.js` aynı kaynaktan üç kilit seçeneği (Seamless, Lever, Flat) listeliyor. Bu üç satır doğrulanmış kapı modeli veya varyantı olarak kullanılmamalı.
- İzin: `docs/catalogue-source-status.md` önceki katalog yayınına proje sahibinin onay verdiğini kaydediyor. Bu incelemede showroom kartında model bazında görsel kullanımı için ayrı üretici izni doğrulanmadı.
- Test: `node --test tests/catalogue-library.test.mjs` 8/8 geçti. TALI için filtreleme, okuyucu ve PDF varlığı kapsandı.
- Sonraki adım: Katalog sayfasında kapı model kodunu ve görsel eşleşmesini görsel olarak doğrulamak, ardından kullanım kapsamını izin kaydıyla eşleştirmek. Showroom taslağına yeni TALI modeli eklenmedi.
