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

## P2A — 24 Aralık 2026: Native Excel şablonu ve güvenli yerel önizleme

**Hazır, inceleme dalında. Staging/production'a dağıtılmadı.**

- Mevcut yönetim kataloğundaki 93 ayrı SKU beş firma için ayrı native `.xlsx` dosyasıdır (PEKSAN 52, KLEIDCO 26, Kent Kapı 7, Enderpen 5, TALI 3 donanım). `PriceList` tablosunda B–E kimlik, F–V veri girişi, 7. satır makine alanları, ilk veri satırı 8. `Guide` tabında TR/EN/DE/FR talimat ve alan sözlüğü; `Catalogue` tabında aynı SKU ve kaynak katalog URL'si (özgün URL metni). İlk beş sütun ve 7 satır dondurulur; birim, Incoterm ve kapsam alanları açılır listedir.
- Gerçek fiyat veya ticari koşul girilmemiştir; fiyat alanları boş kalır. Üretici kodu tekrar edebilir, WERKAR SKU benzersizdir; PEKSAN PKS 012 iki ayrı satırda uyarılı. Tedarikçi kodu metin (başta sıfır korunur), fiyat ve miktar numerik, geçerlilik tarihleri ISO. Marka adı tedarikçi kimliği değildir.
- `scripts/export-supplier-price-workbooks.mjs` yalnızca yönetilen artifact-tool JS çalışma ortamında çalışan çevrimdışı şablon üreticisidir. Çalıştırmak için geçici klasöre kopyala, o klasörde yönetilen Node modülleri için `node_modules` bağlantısı oluştur; `node export-supplier-price-workbooks.mjs <repo root> <output directory>`. İsteğe göre `RENDER_PREVIEWS=1` görsel kontrol çıkarır. Projeye üretilmiş çalışma kitapları veya gerçek fiyatlar commit edilmez.
- `scripts/read-supplier-price-workbook.py <girdi.xlsx> <yeni özel çıktı.json>`: Python standart kütüphanesiyle yalnız değer okur. Sıkıştırma/dosya/satır limitleri; tam sütun sözleşmesi; görünür 3 sayfa; güvenli XML, formül hücresi, makro, haricî ilişki ve ek kodlu içerik reddi. Tarih ve ondalık esasen Excel'in depoladığı türden dönüştürülür; metin kimliği sayısal kaydedilmişse veya belirsiz virgüllü fiyat varsa manuel inceleme gerekir. Çıktıya orijinal dosya SHA-256, Excel satır numarası ve hücre sorunları eklenir. Kesin ondalığı float'a yuvarlamaz. Microsoft Excel masaüstü üzerinde fiziksel çalışma testi henüz yapılmadı; kontrollü .xlsx yeniden yazma ve okuma testi yapıldı.
- `previewParsedPriceWorkbook` yalnız güvenilen okuyucunun çıktısını, sunucu tarafından belirlenen yetkili tedarikçi ve ürün bağı ile birleştirir. Ham dosyadaki id, tedarikçi ve varyant iddiası yetki vermez. Hücre sorunu ve mükerrer kayıt varsa eşleşmiş fiyat gösterilmez. Bu aşama önizleme; DB, sipariş, RFQ veya dış gönderim yoktur.
- Örnek sentetik round-trip: tedarikçi kodu `00045`, birim fiyat `123.456789`, tarih `2026-12-01`; 52 satırın biri doğrulanmış sentetik bağıyla önizlemede eşleşti, diğer 51 fiyat boş (sıfır değil). Beş orijinal şablonun tümü güvenli okuyucudan geçti; 93 SKU tam benzersiz ve gerçek fiyat sıfır adet. 211 Node testi, 4 Python test grubu (formül/makro/dış ilişki, tarih, hücre türü, sütun, satır), DB bütünlüğü. 5 xlsx arşiv/format/formül kontrolü, 6 veri doğrulama alanı ve dondurulmuş başlık/sütunlar korunuyor.
- **P2B sırada:** panelden yetkili tedarikçi seçimi ve şablon indirme; tarayıcıda/Worker'da sınırlandırılmış aynı değer-okuma politikası ile dosya içe alımı (Python CLI'yi tarayıcı/Worker çalıştırmaz); doğrulanmış tedarikçi–ürün ve varyant bağı için ayrı inceleme; yalnız önizleme endpoint'i ve dört dil gerekçeler. P3 onaylı/sürümlü yazma ayrı. Gerçek fiyat dosyaları özel alanda kalır.
