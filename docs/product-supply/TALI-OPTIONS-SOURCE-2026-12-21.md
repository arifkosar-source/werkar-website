# TALI DOORS kaynak denetimi — 21 Aralık 2026

| Aile | Üreticinin güncel sayfası (mm) | WERKAR JS (mm) | Sonuç |
|---|---|---|---|
| Alüminyum-ahşap | 40, 45, 55, 72 | 40, 45, 55, 72 | Aile düzeyinde eşleşiyor. |
| WPC | 40, 45, 55, 72 (genel liste) | Yüzeyli 35/38/40/45, boşluklu 40/45, montajlı 42/44 | Farklı kapsamda listeler. Güncel sayfa alt tip ve model eşleşmesini açıklamıyor. Bu listeler birleştirilmemeli. |

Kaynaklar: [Alüminyum-ahşap](https://www.talidoors.com/alu-wood-doors/), [WPC](https://www.talidoors.com/wpc-doors/), [incelenen katalog kodu](https://github.com/arifkosar-source/werkar-website/blob/ee7791f71fc477c5f1bfa8416fa2c8c1c2bf293d/js/catalogue-products.js).

Kontrol: iki üretici sayfasının kalınlık ve yüzey bölümleri incelendi. Ürün koduna göre kalınlık, renk, yüzey ve cam uyumluluğu ve WERKAR’da görsel/PDF yayın izni bu kaynaklardan doğrulanamadı. Kod veya yayın değişikliği yapılmadı.

Sonraki adım: tarihli WPC teknik tablosunu model kodu ve yapı tipiyle eşleştir. Üreticinin WERKAR’a verdiği yazılı yayın izninin kapsamını ayrı kaydet.

## 21 Aralık — Teknik tabloyla doğrulama

[Üreticinin WPC sayfasındaki teknik tablo](https://www.talidoors.com/wpc-doors/) ile Türkçe WERKAR ekran kaydı üç yapı tipinde eşleşiyor: WPC yüzeyli 35/38/40/45 mm, boşluklu 40/45 mm ve montajlı 42/44 mm. Önceki bulgu genel tanıtım bölümü ile sınırlıydı. Aynı sayfanın genel bölümünde 40/45/55/72 mm yazıyor; bu satır alt tiplere veya ürün kodlarına bağlanmıyor.

Kontrol sonucu: 3/3 yapı tipi eşleşti. Model kodu, renk, yüzey ve cam kombinasyonları ile WERKAR yayın izni açık. Sonraki adım: üreticiden alınmış model matrisi ve yazılı yayın izni kapsamını doğrula. Uygulama değişikliği olmadığı için tarayıcı testi tekrar edilmedi.
