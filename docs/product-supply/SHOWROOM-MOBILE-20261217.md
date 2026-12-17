# 17 Aralık 2026 — Showroom mobil inceleme taslağı

Dar ekranlarda ana aksiyonlar ve ürün kartları tek sütuna geçer. Aksiyonların dokunma yüksekliği en az 44 CSS pikselidir. WERKAR marka varlıkları, dört bölüm ve katalog yönlendirmeleri için hedefli Node testleri geçti (2/2).

Tarayıcı yürütücüsü bu ortamda bulunamadı. Sonraki adım 320 ve 390 piksel genişlikte ve masaüstünde gerçek tarayıcıyla gezinme, kaydırma ve görsel kontrol.

## Mobil regresyon kontrolü

`node --test tests/showroom-preview.test.mjs` — 3/3 geçti. Yeni kontrol, mobil viewport bildirimini, kapı ve pencere bağlantılarını, 44 px minimum düğme yüksekliğini ve dar ekranda tek sütun kuralını doğrular. Bu kontroller statiktir. Gerçek tarayıcıda 320 px, 390 px ve masaüstü kabul kontrolü açık.
