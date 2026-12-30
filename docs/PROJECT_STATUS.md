# WERKAR GLOBAL PLATFORM — Ortak Proje Durumu

Tarih: 2026-12-04

## Yönetim kuralları
- Depo sahibi arifkosar-source ve mevcut yayın adresi korunur.
- İki ChatGPT hesabı aynı depoda çalışır; her oturum önce güncel kaynakları ve commit geçmişini kontrol eder.
- Çalışan özellikler, geçmiş ve yayın sistemi korunur; gereksiz dosya silinmez.
- Doğrulanmış kaynak kodu bulguları ile canlı işlev testleri ayrı tutulur.
- Onaylanmış mimari ve tasarım korunur; önemli değişiklikler kullanıcı onayına sunulur.

## Bu oturumda doğrulananlar
- main dalına okuma/yazma erişimi mevcut.
- 1-index.html, index.html, de-index.html, fr-index.html ve catalogues.html kaynakları erişilebilir.
- Dört dilde ana sayfa ve ortak katalog sayfası bağlantıları mevcut.
- Katalog sayfasında Enderpen ve Kleidco için dört katalog bağlantısı mevcut.

## Doğrulama bekleyenler
- Stage 3.2.3: dört dilde katalog ve flipbook çalışma testleri.
- Dil seçimi: Türkçe ana sayfa statik HTML içinde English aktif; çalışma anındaki davranış test edilmeli.
- Cloudflare API ve GitHub Pages canlı yayın doğrulaması.
- Önceki commit ve PR durumlarının güncel geçmişten teyidi.
- İletişim telefon numarası örnek değer içeriyor; gerçek bilgi kullanıcıdan teyit edilmeli.

## Sıradaki işler
1. Stage 3.2.3 işlevsel doğrulama ve gerekli küçük düzeltmeler.
2. Stage 3.3 Resource Center kapsamının onaylı yol haritasıyla karşılaştırılması.
3. Sonraki aşamalar, onaylı yol haritasına göre.

## Yayın
https://arifkosar-source.github.io/werkar-website/1-index.html

Bu belge kaynak incelemesi kaydıdır; canlı tarayıcı testlerinin tamamlandığı anlamına gelmez. Bu oturumda uygulama kodu değiştirilmemiştir.

## Stage 3.2.3 — Panorama pilot (2026-12-04)
- Commit `72c6e3d619fbe1c75bdcd52aeefc696665b5b80a`: footer EN/FR/DE/TR buttons synchronized with existing selector and active language state.
- Embedded catalogue image strings unchanged in pre-commit comparison.
- Live browser interaction and deployment verification pending; do not mark Stage 3.2.3 complete.
- Next: verify Panorama in four languages, then inspect and adapt remaining readers.


## Güncelleme — 2026-12-07 (GitHub doğrulaması)

### Yayın ve erişim
- Depo: `arifkosar-source/werkar-website`, varsayılan dal: `main`.
- GitHub bağlantısında `admin/maintain/pull/push` izinleri doğrulandı.
- Son kaynak commit'i: `9f583f5c47edbe0b7fc7c90c34188cda5f660b2f` — `fix: publish only public website assets`.
- GitHub Actions run `47893225482`, 2026-12-07 18:39–18:40 UTC: `success`. Deploy job içindeki Checkout, Setup Pages, Prepare public website, Upload artifact ve Deploy to GitHub Pages adımlarının tamamı başarılı.
- Bu kayıt GitHub Pages iş akışının başarılı olduğunu kanıtlar; gerçek kullanıcı tarayıcısında tüm sayfaların ve etkileşimlerin test edildiğini tek başına kanıtlamaz.

### Yayın güvenliği
- `.github/workflows/static.yml` artık yalnızca genel web varlıklarını `_site` içine kopyalıyor.
- `management.html`, `image-manager.html`, `inquiries.html`, `js/management.js` ve `js/inquiries-admin.js` yayın çıktısına alınmıyor; bunlar için açık dışlama kontrolleri var.
- Katalog okuyucu dosyaları `catalogs/` altında, katalog görselleri `images/catalogue-covers/` altında bulunuyor; iş akışı bu dizinleri yayın paketine dahil ediyor.
- Kaynak dosyalar korunmuştur; bu kontrolde yönetim paneli veya veri dosyaları silinmemiştir.

### Kaynak incelemesi
- Dört ana dil dosyası mevcut: TR `1-index.html`, EN `index.html`, DE `de-index.html`, FR `fr-index.html`.
- `catalogues.html` içinde dört katalog bağlantısı ve dört katalog kapak görseli mevcut.
- `resource-center.html`, `css/resource-center.css`, `js/resource-center-data.js` ve `js/resource-center.js` kaynakları mevcut.
- Ana sayfalar ve Resource Center için yapılan statik yerel dosya referansı taramasında eksik dosya bulunmadı. Katalog sayfasındaki dil bazlı logo yolu dinamik oluşturulduğundan ayrıca dört dil logo dosyası doğrulandı.
- Katalog sayfasının başlık ve meta açıklaması yanlışlıkla “About Werkar / Vancouver” içeriğini gösteriyordu. Bu güncellemede katalog kütüphanesine uygun başlık ve açıklama düzeltildi.

### Hâlâ doğrulanması gerekenler
1. Stage 3.2.3: Panorama ve diğer katalog okuyucularında dört dilde gerçek tarayıcı etkileşim testi; bu nedenle aşama henüz tamamlandı sayılmaz.
2. Stage 3.3 Resource Center: arama, ülke/üretici/kategori filtreleri ve mobil kullanımın canlı testleri.
3. Cloudflare Worker: `wrangler.jsonc` içinde D1 veritabanı kimliği ve `database/0001_create_inquiries.sql` migration dosyası mevcut; ancak migration'ın uzak D1'e uygulandığı, Worker'ın dağıtıldığı ve gerekli gizli değişkenlerin ayarlandığı bu GitHub Pages run'ından doğrulanamaz.
4. İletişim telefon numarası örnek değer konusu kullanıcı teyidi bekliyor.

### Sıradaki işlem sırası
1. Bu metadata düzeltmesinin yayınını doğrula.
2. Stage 3.2.3 katalog/flipbook testlerini sürdür.
3. Stage 3.3 Resource Center testlerini tamamla.
4. Cloudflare Worker + D1 + e-posta bildirimini ayrı bir dağıtım ve API testiyle doğrula.
5. Sonuçları bu ortak proje kaydına ekle.

## 2026-12-12 — İletişim ve katalog kontrolleri

- GitHub Pages iletişim formu e-posta taslağı açar. Gönderimi ziyaretçi tamamlar. Dört ana sayfadan örnek telefon kaldırıldı. Gerçek numara ile info@werkar.ca ve infowerkar@gmail.com adreslerinin kullanım amacı teyit bekliyor.
- Yerel Chromium'da 390 piksel genişlikte TR, EN, DE ve FR için Enderpen 2027, Icon 75 D, Kleidco 2026 ve Panorama okuyucuları açıldı. Her birinde ikinci sayfaya geçildi.
- Kaynak Merkezi bu dört mevcut okuyucuyu listeler. Harici belge doğrulaması ayrı kalır. Panorama araması, ülke, üretici, kategori ve sıfırlama dört dilde yerel testten geçti.
- Node.js 24 ile `node --test tests/*.mjs` çalıştırın. Talep testi gerçek migration dosyasını bellekteki SQLite üzerinde kullanır. Uzak D1, Worker dağıtımı ve e-posta teslimini sınamaz.
- Açık konular arasında uzak hizmetin bağlantı ve teslim testi, gizlilik ve kullanım metinlerinin işletme tarafından teyidi ve docs/catalogue-source-status.md içindeki üç kataloğun önceden yüklenmiş PDF dosyalarına erişim var.
- PEKSAN 2026, TALI DOORS ve KENT KAPI Urban Seri için proje sahibi önceki yayın onayını 12 Aralık 2026 tarihinde teyit etti.

## 2026-12-12 — Katalog güncellemesi
Üç kaynak temin edildi. Önceki dosya bekleme kaydı kapatıldı. Kaynaklar ve sürüm bilgileri docs/catalogue-source-status.md içinde.

## 2026-12-12 — Mobil kataloglar ve müşteri talepleri

- Yedi katalog ve 214 sayfa için mobil okuyucu yayında. Proje sahibi iPhone’da sayfa geçişlerinin düzeldiğini doğruladı. Okuyucu oluşturma sırası scripts/build-readers.py ve scripts/build-mobile.py.
- Proje sahibi talepler için info@werkar.ca adresini seçti. Werkar iletişim numarası şimdilik yayımlanmayacak.
- GitHub Pages formu e-posta taslağı ve kopyalama sunar. Çevrimiçi form werkar-website.arifkosar.workers.dev/contact adresindedir. Yönetim panelinin test ortamı ayrıdır.
- Tek izinli canlı denemede Worker HTTP 201 ve kayıt numarası döndürdü. notificationSent false idi. Bildirim sorununun nedeni teyit edilmedi. Güncel Worker yapılandırması ve Resend teslim kayıtları kontrol edilmeli. Yeni bir test kaydı açılmadı.
- Gizlilik ve kullanım metinleri taslaktır. Sorumlu tüzel kişilik, saklama süreleri, yetkili yargı alanı ve nihai metinler henüz teyit edilmedi.

## Cloudflare yayın kontrolü

Yönetim araçları statik paketten çıkarılır. Worker, yönetim dosyalarına doğrudan erişimi engeller. PEKSAN PDF yönlendirmesi ve form bildirim durumu korunur.

## Zorunlu ürün renk / yüzey paneli — 30.12.2026
- Arif KOŞAR'ın talimatı: mevcut ve gelecekte eklenecek **tüm ürünlerde**, üreticinin belgeli renk/yüzey seçenekleri varsa WERKAR ürün kartı bunları otomatik göstermelidir; rutin renk paneli için ayrıca onay istenmez.
- Yeni ürün alımında model/seri kimliğiyle renk ve yüzey seçeneklerini eşleştir; seçenek adı/kodu, kaynak kapsamı ve doğrulama durumunu kaydet. Üretici katalog renkleri ile stok/sipariş uygunluğu aynı şey değildir. Modeli doğrulanmamış seçenekler ayrı aile bilgisi olarak gösterilir. Renk verisi yoksa kartta "renk kartelası henüz doğrulanmadı" yazılır, renk uydurulmaz.
- Yalnızca gerçek, eşleşen ve yayın izni olan varyant görseli varsa katalog fotoğrafını değiştir. Yaklaşık renk çipleri gerçek numune veya ürün fotoğrafı değildir ve açıkça etiketlenir. Fiyatlı/erişilemeyen kaynak bağlantıları müşteri arayüzünde gizli kalır; bu kural firma görünürlüğü, belge yayın izni ve fiyat onayından bağımsızdır.
- Kapı stüdyosu model kartı ve detayında mevcut `colourVariants`, `referenceColours`, `surfaceVariants`, `codedVariants` ve doğrulanmış Dortek model renkleri otomatik işlenir. ENDERPEN HIGHLINE/KLASLINE seri kartlarında üreticinin 2026 belgeli gövde renkleri ve 19 laminasyon rengi gösterilir; KLEIDCO için üreticinin genel RAL/yüzey işlem seçenekleri proje teyidi olarak sunulur. TALI aile yüzeyleri modele özel uyumluluk iddiası içermez. PEKSAN ve diğer kartlarda doğrulanmamış model renkleri talep/teyit gerektirir.
- Yeni ürünleri eklerken bu veri alanlarını doldur, dört dilde ve mobil/masaüstü ürün kartında `tests/showroom-colour-panels.py` ile eşleşen örneği test et. Renk seçimi fiyat/sipariş/uyumluluk garantisi değildir. Kaynak fiyat kapısını ve üretici görüntü izinlerini değiştirme.

### Model kartı özelliklerinin korunması — yönetim kuralı (30.12.2026)

- Aksi açıkça istenmedikçe, çalışan ürün kartı özellikleri sonraki sürümlerde kaldırılamaz. Yeni ürün kartı özelliği tüm uyumlu tedarikçi ve modellere ortak davranış olarak uygulanır. Yeni ürün veya firma eklenirken aynı davranışın varlığı ve işlevi test edilir.
- Kapı kartında **Standart modeli incele** ve **Kendi kapınızı özelleştirin** iki ayrı eylem olarak korunur; renk/yüzey, ölçü, temsili 3B, ölçü çizimi ve oda önizlemesi seçenekleri mevcut veri kapsamına göre çalışır. Belgesiz ölçü, renk, geometrik uyum ve tedarik durumu üretici verisi gibi sunulmaz.
- Firma, kaynak, fiyat ve yayın izinleri farklı kontrollerdir. Dortek'in 17 mevcut onaylı görseli için tasarım, ölçü ve renk seçimi yalnız kişisel, temsili görünüm sağlar; fiyatlı dış kaynak, teklif ve sipariş açılmaz. TALI aile düzeyinde veriler model bazlı üretim konfigürasyonu olarak sunulmaz.
- Her canlı paket öncesi dört dilde masaüstü ve telefon boyutunda ürün kartları, renk, özelleştirme, geri dönüş, mevcut teklif akışı ve firma görünürlüğü test edilir. `tests/showroom-customization.py` tarayıcı regresyonu bu kuralı gerçek statik giriş noktasında doğrular.
