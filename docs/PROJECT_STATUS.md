# WERKAR GLOBAL PLATFORM — Ortak Proje Durumu

Son güncelleme: 2026-12-11

## Yönetim kuralları
- Depo sahibi arifkosar-source ve mevcut yayın adresi korunur.
- İki ChatGPT hesabı aynı depoda çalışır; her oturum önce güncel kaynakları ve commit geçmişini kontrol eder.
- Çalışan özellikler, geçmiş ve yayın sistemi korunur; gereksiz dosya silinmez.
- Kaynak kodu bulguları ile canlı işlev testleri ayrı tutulur.
- Onaylanmış mimari ve tasarım korunur; önemli değişiklikler kullanıcı onayına sunulur.
- Değişiklikler önce ayrı bir çalışma dalında hazırlanır; ana dala ve canlı yayına test edilmeden alınmaz.

## Depo ve yayın durumu
- Depo: `arifkosar-source/werkar-website`, varsayılan dal: `main`.
- Son doğrulanan ana dal commit'i: `8d277a5579010a0a9a66deab71773d96917ab28b`.
- Bu commit için GitHub Pages deploy job'u ve `Deploy to GitHub Pages` adımı başarıyla tamamlanmış.
- Bu, GitHub Pages iş akışının başarılı olduğunu gösterir; tüm sayfaların tarayıcıda ve tüm etkileşimlerin gerçek kullanımda test edildiğini kanıtlamaz.
- Yayın adresi: https://arifkosar-source.github.io/werkar-website/1-index.html
- Sonraki inceleme çalışması için `chore/werkar-readiness-audit-20261211` dalı açıldı. Bu dal henüz ana dala birleştirilmedi.

## Mevcut kaynak yapısı
- Ana sayfalar: TR `1-index.html`, EN `index.html`, DE `de-index.html`, FR `fr-index.html`.
- Katalog sayfası: `catalogues.html`.
- Resource Center: `resource-center.html`, `css/resource-center.css`, `js/resource-center-data.js`, `js/resource-center.js`.
- Cloudflare Worker: `worker/index.js`.
- Cloudflare yapılandırması: `wrangler.jsonc`.
- D1 migration: `database/0001_create_inquiries.sql`.
- GitHub Pages iş akışı: `.github/workflows/static.yml`.

## 2026-12-11 kaynak kodu denetimi

### Katalog ve dil sistemi
- Dört dilde ana sayfa kaynakları mevcut.
- Katalog sayfası ve okuyucu bağlantıları kaynakta mevcut; gerçek tarayıcı etkileşim testi hâlâ gerekli.
- Dil başlatıcısı URL'deki `lang` parametresini, kayıtlı dili ve ana sayfa dosyasını dikkate alıyor. Dört dilde sayfa geçişleri canlı tarayıcıda doğrulanmalı.

### Resource Center
- Ülke, üretici ve belge türü filtreleri ile arama alanının kaynak kodu mevcut.
- Veri dosyasında 4 üretici kayıtlı: Kleidco, Saray, Enderpen ve Kompen. Dördünün durumu `evaluation`.
- `documents` dizisi şu anda boş. Bu nedenle Resource Center belge kütüphanesi içerik bakımından tamamlanmış değil.
- Kod yalnızca doğrulanmış statüde, kaynak ve belge URL'si güvenli olan ve geçerli üretici/kategoriye bağlı belgeleri listeliyor. Gerçek belgeler ve doğrulama tarihleri olmadan örnek kayıt eklenmemeli.

### İletişim API'si ve yönetim
- Worker kaynak kodunda `POST /api/inquiries`, yönetici başvuru listeleme ve durum güncelleme uçları mevcut.
- Yönetici uçları en az 32 karakterli `ADMIN_TOKEN` ve Bearer yetkilendirmesi bekliyor.
- E-posta bildirimi için `RESEND_API_KEY`, `MAIL_FROM` ve `MAIL_TO` ortam değişkenleri gerekiyor.
- D1 migration dosyası başvuru tablosunu ve durum/bildirim alanlarını oluşturuyor.
- Kod ve yapılandırma dosyalarının mevcut olması, Cloudflare'da Worker dağıtımının, D1 migration'ının veya gizli değişkenlerin kurulduğunu kanıtlamaz. Bu kontroller Cloudflare hesabında yapılmalı.
- `wrangler.jsonc` statik varlık dizinini depo kökü (`.`) olarak tanımlıyor. Worker dağıtımı öncesinde bu ayarın yönetim HTML/JS dosyalarını istemeden statik olarak sunmadığı ayrıca güvenlik açısından doğrulanmalı.
- GitHub Pages iş akışı yönetim HTML/JS dosyalarını yayın paketinden dışlıyor. Bu koruma GitHub Pages içindir; Cloudflare Worker varlık ayarının ayrıca denetlenmesi gerekir.

### Kullanıcıdan teyit bekleyen bilgi
- İletişim telefon numarası için gerçek numara teyidi gerekli.
- Resource Center'a eklenecek gerçek üretici dokümanları ve bunların herkese açık URL'leri gerekli.
- Cloudflare hesabında Worker, D1 ve e-posta servisinin mevcut dağıtım/ayar durumu doğrulanmalı.

## Bitirme sırası
1. Dört dilde katalog/flipbook okuyucularının ve dil seçiminin tarayıcı testleri.
2. Resource Center arama ve filtrelerinin testleri; ardından doğrulanmış üretici belgelerinin eklenmesi.
3. İletişim formunun Worker API'ye bağlanması ve gerçek gönderim testi.
4. Cloudflare D1 migration, Worker deployment ve e-posta değişkenlerinin doğrulanması.
5. Worker statik varlık kapsamı ve yönetim uçları için güvenlik kontrolü.
6. Yönetim panelinde giriş, listeleme ve durum güncelleme testleri.
7. Telefon/e-posta bilgilerinin teyidi, son regresyon testi ve yayın.
8. Bu dosyayı test sonuçlarıyla güncelle ve yalnızca başarılı kontrollerden sonra ana dala birleştir.

## Test kaydı
- 2026-12-11: GitHub kaynak dosyaları ve son Pages workflow job'u incelendi.
- 2026-12-11: Worker, Wrangler yapılandırması, D1 migration ve Resource Center veri/arayüz kodu statik olarak incelendi.
- 2026-12-11: Gerçek tarayıcı testi yapılmadı.
- 2026-12-11: Cloudflare hesabına doğrudan erişim mevcut değil; gerçek Worker/D1 durumu doğrulanmadı.
- 2026-12-11: Bu denetim sırasında canlı siteye veya Cloudflare altyapısına değişiklik yapılmadı.


## 2026-12-11 ek güvenlik düzeltmesi
- Worker artık `/inquiries.html`, `/js/inquiries-admin.js`, `/wrangler.jsonc` yollarını ve `/docs/`, `/database/`, `/worker/`, `/.github/` dizinlerini statik varlık katmanına iletmeden önce 404 ile engelliyor. Bu, Wrangler varlık dizini depo kökü olduğu sürece yönetim arayüzü ve proje kaynak dosyalarının yanlışlıkla herkese sunulmasını önleyen ek bir korumadır.
- Düzeltme yalnızca çalışma dalında hazırlandı; Cloudflare'a dağıtılmadı ve canlıda doğrulanmadı.
