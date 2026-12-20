# WERKAR — Ortak proje devir dosyası
## Başlangıç
Mevcut WERKAR platformunu koru, geliştir, genişlet. Ana depo arifkosar-source/werkar-website. Mevcut Stage 4 dalı stage-4-project-management; yeni çalışma dalı stage-4-product-supply-foundation. ROADMAP.md dosyasını oku. Her oturumda güncel commit, açık işler ve mevcut kodu kontrol et; sohbet hafızasına güvenme.
## Onaylanan yön
Profesyonel mimarlık, mühendislik, müteahhit ve proje geliştiricilerine B2B çözüm ve tedarik platformu; perakende değil. Mevcut müşteri sitesi, faaliyet alanları, markalar, kataloglar, URL'ler, logo, diller (İngilizce varsayılan), yönetim paneli ve kayıtlar korunacak. Görsel ürün kütüphanesi, teknik detay, alternatifler, ortak müşteri proje alanı ve güvenli davetler eklenecek. Merkezi ürün kimliği, tedarikçi teklifleri, stok/rezervasyon, konfigürasyon, PDF/Excel/XML/JSON aktarımı, mevcut maliyet/sertifika/sipariş entegrasyonu. Kendi katalogları ve yetkili harici API/ERP/Amazon bağlantıları; bağımsız çekirdek. Özel alış fiyatları ve marjlar müşteriye açılmaz.
## Ortamlar
Mevcut Windows ana klasörü ve GitHub aynı kaynak kodunu kullanır. Yerel, staging ve production verileri ayrıdır. Yerel değişiklikleri silme; güvenli Git senkronizasyonu, yedek ve geri dönüş. Kataloglar ve ticari veriler özel depolamada; açık GitHub'a sır veya müşteri verisi koyma. Ücretli işlem ve canlı yayın için onay gerekir.
## Mevcut doğrulanmış durum
Yeni dal ve ROADMAP.md oluşturuldu. Uygulama modülleri henüz kodlanmadı. Stage 4 Wrangler dosyasında Worker/D1 hedefi beklenen staging ile uyuşmuyor; deploy öncesi doğrula. Yerel bilgisayar erişimi ve kurulum doğrulanmadı. Tamamlanan 84 test ve migration işlemlerini gereksiz tekrarlama; değişen davranış için regresyon testi yap.
## Her oturum sonunda
Bu dosyanın durum bölümünü veya ayrı tarihli durum kaydını güncelle: commit, değişen dosyalar, test kanıtı, açık engeller, sonraki görev. Paralel çalışmada aynı dosyaları eşzamanlı değiştirme; ayrı dal ve inceleme kullan. Main'e izinsiz merge etme.

## 2026-12-12 — Local synchronization status
Reviewed AGENTS.md, DECISIONS.md, HANDOVER.md and ROADMAP.md on foundation branch. Observed initial head caccd1e6d9bfa1101721d715f6e980607b88c77e. Local update authorized, but Windows working copy is not accessible in this session. No local comparison, backup, conflict check, installation, synchronization or tests performed; pending local access. No application code, main or production changes, no paid operations. Next: inspect local Git status and remote, back up working tree including untracked files privately, fetch foundation branch, review divergence and conflicts, prepare isolated local D1 and targeted tests, then configure safe fetch-only automation with review before integration. Verify staging mismatch before any deployment. This entry records status only, not completion.

## 2026-12-19 — E-katalog tedarikçi araması
- Kod: `fae638ae11e2a7311e9cf7e072d08466d2856451`. Yalnızca review dalındaki tarayıcı senaryosu güncellendi.
- Kanıt: [GitHub Actions #50483937794](https://github.com/arifkosar-source/werkar-website/actions/runs/50483937794) tarayıcı adımı başarılı. Sentetik Işık Tedarik ilişkisiyle ASCII arama 390 ve 1280 pikselde yalnızca PEKSAN kataloğunu buldu.
- Açık: Kimlik doğrulamalı staging Worker üzerinde doğrulama bekliyor. Sonraki adım: katalog listesini ve tedarikçi aramasını yetkili staging oturumunda salt okunur doğrula.

## 2026-12-19 — Birleşik e-katalog araması ve marka filtresi
- Test commit’i `0f56a7f39df60f6137ac668f837af351da1f73b5`, [başarılı Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50489713709). Sentetik tedarikçi araması TALI DOORS filtresinde boş sonuç, PEKSAN filtresinde tek eşleşme verdi (390 ve 1280 px).
- Sonraki adım: Yetkili staging oturumuyla salt okunur kontrol veya erişim yoksa mevcut marka varlıklarıyla showroom inceleme taslağı.

## 2026-12-19 — E-katalog boş sonuçtan dönüş

`fb4eadcd9dd221bcc55f75d1e3d8386ebcc66880`: [Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50519773595) 390 ve 1280 px'de geçti. Sentetik tedarikçi araması ve TALI filtresi boş sonuç mesajını üretti. Aramayı temizlemek TALI kartını geri getirdi ve marka seçimini korudu. Sıradaki adım yetkili staging oturumuyla salt okunur kabul kontrolü.

## 2026-12-19 — PEKSAN kartının katalog ve PDF hedefleri

`353e329ecfb802e1a9bbc386e5733932c72e0206`: [Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50526579933) 390 ve 1280 px'de geçti. PEKSAN kartı Türkçe okuyucuya ve ilgili PDF'ye bağlanıyor. Test bağlantı hedeflerini doğruladı. Sıradaki adım yetkili staging oturumunda okuyucu ve PDF bağlantılarını salt okunur açarak doğrulamak.

## 2026-12-19 — PEKSAN okuyucu kaynak kontrolü

[PEKSAN masaüstü okuyucu kaynağı](https://github.com/arifkosar-source/werkar-website/blob/main/catalogs/turkey/peksan/index.html) ve [mobil okuyucu kaynağı](https://github.com/arifkosar-source/werkar-website/blob/main/catalogs/turkey/peksan/index-mobile.html) GitHub üzerinden okundu. Masaüstü HTML'si dokunmatik veya dar ekranda, `classic` parametresi yoksa, sorgu parametrelerini ve sayfa çapasını koruyarak mobil okuyucuya yönlendiriyor. İncelenen panel review dalında bu katalog dosyaları bulunmadı. Web aracı kamuya açık okuyucu ve PDF adreslerini açamadı. PDF içeriği ve yayın erişilebilirliği bu turda doğrulanmadı. [Panel bağlantı testi](https://github.com/arifkosar-source/werkar-website/actions/runs/50526579933) ayrı kanıttır. Sıradaki adım tarayıcıda gerçek okuyucu ve PDF teslimini, ardından yetkili staging panelinden bağlantı geçişini kontrol etmek.

## 19 Aralık 2026 — PEKSAN canlı okuyucu tarayıcı kontrolü

[Türkçe okuyucu](https://arifkosar-source.github.io/werkar-website/catalogs/turkey/peksan/index.html?lang=tr) Chrome'da açıldı. Türkçe kontroller ve 31 sayfa görüldü. Sonraki sayfa düğmesi sayacı ve sayfa görseli etiketini 1'den 2'ye taşıdı. PDF indirme bağlantısı görüldü. PDF içeriği, mobil yönlendirme ve yetkili staging panelinden geçiş ayrı doğrulama bekliyor. Sıradaki adım PDF'nin açılmasını ve yetkili paneldeki bağlantı geçişini salt okunur doğrulamak.

## 20 Aralık 2026 — PEKSAN PDF tarayıcı kontrolü

[Kamuya açık PEKSAN PDF](https://arifkosar-source.github.io/werkar-website/catalogs/turkey/peksan/peksan.pdf) Chrome PDF görüntüleyicisinde açıldı. Kapak ve sonraki sayfadaki PEKSAN tanıtım bölümü görüntülendi. Önceki bağlantı testini tamamlayan bu salt okunur kontrol PDF'nin doğrudan teslimini doğruladı. Yetkili staging panelinden geçiş ve mobil okuyucu yönlendirmesi açık. Sıradaki adım mobil okuyucunun Türkçe parametresini koruduğunu tarayıcıda doğrulamak.

## 20 Aralık 2026 — PEKSAN Türkçe mobil okuyucu

[Doğrudan mobil adres](https://arifkosar-source.github.io/werkar-website/catalogs/turkey/peksan/index-mobile.html?lang=tr) Chrome'da açıldı. Dil seçimi TR, toplam sayfa sayısı 31 ve Sonraki düğmesinden sonra sayaç 2 olarak görüldü. Katalog listesi ve klasik görünüm bağlantıları `lang=tr` içeriyor. Doğrudan mobil adres doğrulandı. Sıradaki adım dar ekran girişinden otomatik yönlendirmeyi ve yetkili staging panelinden geçişi doğrulamak.

## 20 Aralık 2026 — PEKSAN otomatik mobil yönlendirmesi

`3ac3c6aad9defa1655ab57c93223c61dcc761b70`: [Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50556379744) 390 px genişlikte kamuya açık ana okuyucudan mobil okuyucuya yönlendirmeyi doğruladı. `lang=tr`, URL çapasının metni ve TR dil seçimi korundu. Çapanın ilgili sayfaya kaydırma davranışı test edilmedi. Yetkili staging panelinden bağlantı geçişi açık; sıradaki adım salt okunur kabul kontrolü.

## 20 Aralık 2026 — Mobil okuyucudan klasik görünüme dönüş

`5816e58e20604e871ef2353fe11633e8204a8dec`: [Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50561673176) 390 px genişlikte PEKSAN mobil okuyucusundan Klasik görünüm bağlantısına tıklamayı doğruladı. Klasik okuyucu `classic=1&lang=tr` adresinde açıldı ve Türkçe Sonraki sayfa düğmesi görünür kaldı. Sıradaki adım yetkili staging panelinden katalog ve PDF geçişinin salt okunur doğrulaması.

## 20 Aralık 2026 — Katalog inceleme dalının entegrasyon kapsamı

[Stage 4 karşılaştırması](https://github.com/arifkosar-source/werkar-website/compare/89169ea8eb3becfb81dd95976d1e6be39a141b58...22d8818aab76dcaee111d4b264fe2bac467d8ef8) yalnızca e-katalog tarayıcı iş akışını ve bu devir dosyasını gösterdi. Panel veya Worker kod farkı bulunmadı. Son inceleme SHA'sının [Chrome CI sonucu](https://github.com/arifkosar-source/werkar-website/actions/runs/50561779525) başarılı. Bu turda yeni test çalıştırılmadı. Staging için sonraki adım birleştirme veya yayın yerine yetkili oturumla mevcut katalog kartından okuyucu ve PDF'ye geçişi salt okunur doğrulamaktır.

## 20 Aralık 2026 — PEKSAN okuyucusundan Türkçe katalog listesine dönüş

`280051d34d29896f067fba802bf3f41d8e447cef`: [Chrome CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50572676167) 390 px'de klasik okuyucunun Kataloglar bağlantısına tıklayınca `catalogues.html?lang=tr` adresine dönüldüğünü ve PEKSAN 2026 kartının göründüğünü doğruladı. Yetkili staging panelinden kataloğa geçiş açık. Sıradaki bağımsız iş Kent Kapı ve TALI katalog kaynaklarını görsel izin envanteriyle karşılaştırmak.
