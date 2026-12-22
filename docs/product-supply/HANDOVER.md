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

## 22 December 2026 — Website enquiries (local review)
Panel 8979098, website reader 6cc7b1d on ee7791f, resource centre acc656d. No production changes. 146 panel and 35 website tests passed, plus 16 UI scenarios. Local Miniflare test with synthetic data confirmed same-origin POST, D1 storage, read-only service binding and active admin access, with auditor denied. Pending production approval. Publish the reader before enabling the panel binding, then verify authenticated access. No D1 migration required.

## 2026-12-22 — Approved release
Website acc656d published and both catalogue data copies verified. Production panel change 8979098 approved for rollout. Rechecked 35 website tests, 146 panel tests and a synthetic two-Worker flow including auditor denial. After deployment verify the service binding and perform a signed-in administrator smoke check without exporting customer information.
