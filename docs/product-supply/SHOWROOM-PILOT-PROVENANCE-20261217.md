# 17 Aralık 2026 — Pilot kapı kaynak eşleşmesi

Kaynak: kamuya açık ürün kartı verisi `js/catalogue-cards.js`. Aşağıdaki yerel dosyalar ve JPEG biçimleri doğrulandı.

| Pilot model | Kart görseli (`images/catalogue-products/`) | Kartta kayıtlı kaynak sayfa |
| --- | --- | --- |
| PEKSAN PKS 002 | `peksan-1.jpg` | `catalogs/turkey/peksan/index-mobile/3.jpg` |
| Kent Kapı URB DV 1001 | `kent-53.jpg` | `catalogs/turkey/kent-kapi-urban/2.jpg` |

Kaynak sayfa SHA-256: PEKSAN `50527f8c76f86560044a6f460207c04058ab741fc94e20925db069b6b18dffbf`, Kent Kapı `ad4d16e3782046db35f022a083be9dee9999a30b908172dffd9a2e2bd955de32`.

Hedefli katalog kartı testi 1/1 geçti. Bu kontrol depodaki kart ve kaynak sayfa bağını doğrular. Panel ürün ID/SKU, katalog revizyonu ve showroom görsel kullanım izni teyidi açık. Sonraki adım yetkili salt okunur panelde ürün eşleşmesini kontrol etmek ve kullanım iznini ilgili görsele bağlamak. Bu çalışmada görsel, kod veya D1 verisi eklenmedi.

## 20 Aralık 2026 — Dosya bazlı izin envanteri

Ana sayfa kaynak sürümü `e85e069` üzerindeki katalog kartları ve yerel dosyalar incelendi. İncelenen depo kayıtlarında aşağıdaki kullanım kapsamlarını doğrulayan dosya bazlı izin kanıtı bulunamadı.

| Üretici | Doğrulanan kaynak / dosya | Bekleyen izin kapsamı |
| --- | --- | --- |
| PEKSAN | PKS 002, katalog s. 3, `images/catalogue-products/peksan-1.jpg` | Ürün kartında bu görselin kullanımı |
| Kent Kapı | URB DV 1001, Urban Diva s. 2, `images/catalogue-products/kent-53.jpg` | Ürün kartında bu görselin kullanımı |
| TALI | `catalogs/china/tali-doors/tali-doors.pdf`, geçerli iki sayfalık PDF. s. 2 kartları Seamless, Lever ve Flat lock donanımlarıdır. | PDF'yi barındırma ve ilgili sayfadan görsel alma kapsamı. Showroom kapı modeli ayrıca belirlenmeli. |
| Enderpen | Highline Classic profil serisi, `WERKAR_Enderpen_2027-mobile/6.jpg`, kart görseli `catalog-63.jpg` | Profil serisi görselinin showroom kullanımı |

Sonraki adım: her üreticiden alınan yazılı teyidi ilgili dosya ve izin kapsamıyla eşleştirmek. Bu turda yalnızca kaynak ve dosya incelemesi yapıldı. Üreticilere mesaj gönderilmedi, ürün kimlikleri doğrulanmadı, uygulama veya yayın değişmedi.

## 21 Aralık 2026 — Yayın paketindeki tam görsel referansları

Ana dal 31c187b sürümündeki `showroom.html` dört benzersiz katalog görsel yoluna başvuruyor. [Pages yayını](https://github.com/arifkosar-source/werkar-website/actions/runs/50723565355) başarılı.

| Ürün | Sayfada kullanılan dosya |
| --- | --- |
| PEKSAN PKS 002 | `catalogs/turkey/peksan/index-mobile/3.jpg` |
| Kent Kapı URB DV 1001 | `catalogs/turkey/kent-kapi-urban/2.jpg` |
| Enderpen Highline Classic | `catalogs/turkey/enderpen/WERKAR_Enderpen_2027-mobile/6.jpg` |
| Enderpen Klasline Classic | `catalogs/turkey/enderpen/WERKAR_Enderpen_2027-mobile/12.jpg` |

Görsel izninin bu sayfa dosyalarını ve showroom kullanımını açıkça kapsaması bekleniyor. Klasline Classic ayrı profil serisi olarak envantere eklendi. Bağlantılar kaynak kodda kontrol edildi, çalışma zamanı tarayıcı testi yapılmadı. Sırada dosya bazlı teyitleri bu tabloyla eşleştirmek var. Yayın veya ana dal değişikliği yapılmadı.
