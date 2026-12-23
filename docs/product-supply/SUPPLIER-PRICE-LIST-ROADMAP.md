# Tedarikçi fiyat listesi — P1 inceleme paketi

Arif KOŞAR'ın 23 Aralık 2026 talebi: üretici fiyat listelerini ürün koduyla eşleştir; orijinal katalogda olmayan fiyatı uydurma. Her tedarikçi kendi ürünlerini içeren Excel şablonunu doldurabilmeli.

## Kimlik ve şablon

- Üretici marka adı, WERKAR SKU, gerçek üretici kodu ve seri/yüzey ayrı alanlardır. SKU sabittir; tedarikçi kodu ayrıca girilir. PEKSAN PKS 012 iki ayrı seride görülür; yalnızca koda bakarak eşleştirme yapılmaz.
- Her firma için ayrı şablon; 93 katalog kartı: PEKSAN 52, KLEIDCO 26, Kent Kapı 7, Enderpen 5, TALI 3 (donanım). Henüz tüm kartlar veritabanında kayıtlı/tedarikçiye bağlı değildir. Marka bir tedarikçi kimliği değildir.
- `worker/supplier-price-list.js`: `templateRows(catalogue,brand)` ve UTF-8 BOM Excel-uyumlu CSV. Fiyat, miktar, para birimi, varyant/boyut, geçerlilik, teslimat, vergi dahil/haric ve diğer ticari koşullar bilerek boştur. Katalog görseli bir varyant/ölçü garantisi değildir.
- Makine kolon adları değişmez. Kullanıcı arayüzü ve şablon talimatları TR/EN/DE/FR, üretici tarafından doldurulan özgün açıklamalar korunur. Yerel ondalık virgül Excel içe alma adımında kontrollü dönüşüm gerektirir; doğrulayıcı yalnızca kesin noktalı metin ondalığı kabul eder.

## İş akışı ve durum

P1 — **incelenebilir, üretim dışı:** sabit sütunlar, katalogdan tedarikçi/marka başına oluşturulan şablon, saf fiyat eşleştirme önizlemesi ve testler.
1. Kullanıcı yetkili tedarikçiyi seçer; yalnızca o tedarikçi için şablon oluşturulur. Kimlikler ve yetkili bağlantılar sunucudan gelir, dosyadan değil.
2. Dosya alındığında kaynak dosyanın sürümü/hash'i ve satır numaraları saklanır; formüller ve makrolar çalıştırılmaz. Fiyat boşsa fiyat yok, sıfır fiyat değil. Tekrarlanan SKU veya tedarikçi referansı, bilinmeyen SKU, seri uyuşmazlığı, belirsiz varyant, eksik fiyat/para birimi/birim/geçerlilik/teslim kapsamı incelemeye gider.
3. Yetkili tedarikçi–ürün bağlantısı, benzersiz üretici ve tedarikçi kodu, doğrulanmış varyant/boyut kapsamı, pozitif altı ondalıklı fiyat, ISO para birimi, miktar ve teslim süresi, Incoterm ve teslim yeri, cam/montaj/navlun/vergi kapsamı, belge referansı gerekir. Mevcut `supplier_products` tablosunda doğrulanmış varyant alanı yoktur; bu paket gerçek kayıtları kendiliğinden eşleşmiş saymaz.
4. `matched_preview` fiyatın kaydedildiğini veya teknik uygunluğun onaylandığını göstermez. İnsan onayı ve kaynak kanıtı gerekli; tedarikçi bazlı ve tarihli fiyat listesi/kalem sürümlerine hazırlık. Geçmiş fiyatı ezmek yok.

P2 — gerçek .xlsx şablon ve Excel içe alma güvenliği, dört dil talimatlar, yetkili ilişki/varyant eşleştirme ekranı ve önizleme API. Kayıt yok.
P3 — incelenmiş ayrı D1 şema ve sürüm geçmişi, rol kontrolü, aynı kaynak hash'i çakışma önleme, işlem bütünlüğü, audit, geçerlilik tarihi ve yalnızca kullanıcı onayıyla kayıt.
P4 — proje ve teklif maliyet simülasyonu bağlantısı; kesin ölçü, malzeme ve ticari kapsam farkı açıkça gösterilir. Fiyat listesinden otomatik sipariş veya tedarikçiye mesaj yok.

Mevcut kataloglar, kayıtlı ürünler, test paneli ve canlı panel P1 ile değişmez. Gerçek fiyat listeleri özel alanda tutulmalı; GitHub deposuna yüklenmemelidir.
