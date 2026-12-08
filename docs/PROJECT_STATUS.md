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

## Katalog dil envanteri — 2026-12-08

| Okuyucu | EN, FR, DE ve TR arayüzü | Dil parametresi verilmezse | Gömülü görsel başvurusu |
|---|---|---|---:|
| Enderpen 2027 | Kaynakta var | İngilizce | 68 |
| Kleidco Icon 75 D | Kaynakta var | Kayıtlı dil veya İngilizce | 4 |
| Kleidco 2026 | Kaynakta var | İngilizce | 73 |
| Kleidco Panorama | Kaynakta var | Kayıtlı dil veya İngilizce | 4 |
| Archiline V3.0 | Kaynakta var | Kayıtlı dil veya İngilizce | 70 |
| Archiline V2.3 (eski sürüm) | Dört dilli seçim kaynağı bulunamadı | Türkçe sayfa | 70 |

- Beş güncel katalog bağlantısının hedef dosyası mevcut. Dil değişince bağlantıların çalışma anında nasıl güncellendiği bu kaynak incelemesinde test edilmedi.
- Gömülü görseller için dile özel belge sürümü saptanmadı. Görsel başvurusu sayısı teknik envanterdir. PDF ve üretici içeriği çevirisi mevcut karar uyarınca beklemede.
- Sonraki kontrol, katalog listesinden beş güncel okuyucuya dil aktarımı ve Kaynak Merkezi kapsamıdır.
