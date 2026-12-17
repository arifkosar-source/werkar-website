# 17 Aralık 2026 — Pilot kaynak testi ve GitHub CI

İnceleme tabanı e86bcea. Test, HTML, kart verisi, dört JPEG ve yayın workflow dosyası yerelde GitHub blob SHA'larıyla eşleşti. `node --test tests/showroom-pilot-sources.test.mjs` 1/1 geçti. Bu commit için push tetiklemeli Actions kaydı yok. static.yml push olayında yalnızca main'i dinler ve GitHub Pages yayını yapar. Yayın akışı tetiklenmedi. Sonraki adım güvenli, dağıtımsız bir CI yolu değerlendirmek ve yetkili panelde pilot SKU eşleşmesini doğrulamak.
