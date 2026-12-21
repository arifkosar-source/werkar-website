# Teklif pilotu ve PR #13 — 21 Aralık 2026

- [Taslak PR #13](https://github.com/arifkosar-source/werkar-website/pull/13) başı: d8dc7b2d0fbf52ec08ea1ffd75fe2d32c6074086. Pilot ile teklif satırı API dosyası ve 0022 migrasyonu içerik SHA'ları birebir eşleşiyor.
- PR #13 testi, mevcut varyant yarışına ek olarak yazmadan hemen önce teklifin başka projeye taşınmasını ve ürünün projeden çıkarılmasını kapsıyor. PR başından alınan dosyalarla, yerel Node ve bellek içi SQLite üzerinde `node --test tests/quotation-variants.test.mjs` 1/1 geçti.
- Bu PR başı için GitHub, pull_request iş akışı veya birleşik commit durum kaydı döndürmedi. Pilot dalındaki yeşil CI ayrı bir commit'i doğruluyor.
- Teklif düzeltmesini yeniden taşımaya gerek yok. Sonraki adım: PR başına ait dağıtımsız CI kanıtını ve staging Worker/D1 hedefi, geçiş kaydı, kurtarma noktası ve yetkili oturum koşullarını doğrula. Bu incelemede birleştirme, dağıtım ve uzak veri işlemi yapılmadı.
