# WERKAR decision register

| Date | Decision | Status |
|---|---|---|
| 2026-12-12 | Preserve existing website, features, records and multilingual identity; extend rather than replace | Approved |
| 2026-12-12 | Professional B2B architectural project and procurement platform, not retail | Approved direction |
| 2026-12-12 | GitHub and local working copy; separate local/staging/production data | Approved direction |
| 2026-12-12 | Maintain latest decisions in GitHub and remind agents to read them | Approved |
| 2026-12-12 | Foundation branch isolated from main; verify staging configuration before deploy | Active safeguard |

Append dated decisions with scope, approval status and superseded decision references. Never publish private commercial or personal information. Do not treat proposals as approved. Read HANDOVER.md and ROADMAP.md for implementation status. Update after every material decision and task; if GitHub write fails, report pending synchronization.

## 2026-12-12 — Local synchronization approval
Approved: update the existing local working copy after backup and conflict review; preserve local changes and working features; prepare isolated local tests and safe automated synchronization. No main changes, production deployment or paid operations. Implementation pending local access. Automatic fetch-only with manual review before integration is a proposed safe default, not an installed configuration.

## 2026-12-23 — Doğrama saha ölçümü ve çizimli RFQ
Onaylanan yön: mevcut yönetim paneline bağımsız saha ölçümü ve üretici talebi modülü eklemek. Projeye bağlı pozlar, çoklu üreticilere aynı talep, ölçü türlerinin açık ayrımı, imalat ölçülerinin üretici teyidi. Geliştirme onaylı, canlı dağıtım ve gerçek üretim onaylı değil. Ayrı çalışma planı: FIELD-SURVEY-RFQ-ROADMAP.md.

## 2026-12-23 — Tedarikçi iletişim rehberi
Onaylanan yön: özel yönetim panelindeki firmalar ve çoklu kişileri kapsayan bağımsız rehber; gelecekte telefon/e-posta uygulamalarıyla erişim. Satın alma yetkisi, rehber statüsü ve kişi erişim yetkileri ayrı. Canlı dağıtım ve e-posta/telefon entegrasyonu onaylanmış değildir. SUPPLIER-DIRECTORY-ROADMAP.md.

| 2026-12-23 | Private supplier resource library attached to directory company, including prospective firms; explicit links/references only | Approved direction; local prototype, no public publication or external fetch |

| 2026-12-23 | Kartvizit ön mükerrer incelemesi: isim/firma ve çelişmeyen doğrulanabilir kişisel e-posta veya açık uluslararası mobil kanıtı; yalnız isim veya ortak santral kesin kişi değildir. Kesin mevcut kişi atlanır, belirsiz kişi ayrı incelenir | Approved direction; protected local test |
| 2026-12-23 | Korumalı ortak staging telefon/bilgisayar erişimi için onaylıdır; üretim ayrı ve onaysızdır. Migration, yedek/ledger ve oturum kontrolleri ayrı release adayında tutulur | Approved staging scope; no production |
| 2026-12-23 | QR güvenli HTTPS veya katalog referansı yalnız kullanıcının açıkça seçtiği rehber firmasına, ayrı başlık/tür/baskı kontrolü ve kaynak kaydı onayıyla eklenebilir; bağlantı açma, otomatik firma atama veya kişi kaydı yok | Approved local direction |
| 2026-12-23 | Kartvizit mükerrerinde belirgin 'Mükerrer kayıt, kaydedilmedi' uyarısı ve isteğe bağlı kısa yerel ses; toplu işlemlerde tek sonuç penceresi | Approved local direction; no automatic save |
| 2026-12-23 | Yönetim menüleri ve kayıtlı projeler üst şeritte; tek aktif proje bağlamı korunur. Kişi rehberinde aynı veri üzerinde varsayılan sıkı alfabetik kartlar ve ayrı Excel tipi ayarlanabilir sütunlar. R35 kart taramasıyla birlikte ayrı korumalı test yayını | Approved staging scope; no production or data migration |

| 2026-12-27 | PDF teklif testi: talep pozisyonlarına göre tanım, ölçü, adet, birim fiyat, pozisyon toplamı ve toplam teklif tutarı; aynı tedarikçi ek belgesi ayrı kaynak olarak incelenir | User requested position presentation; grouped attachment is local review proposal only; no unapproved staging/production release |

| 2026-12-29 | PDF teklif incelemesi: kullanıcı geri bildirimiyle pozisyon odaklı, tek talep kalemi ve yan yana tedarikçi karşılıkları; önceki/sonraki ve seçim; ayrıntılar varsayılan kapalı | Test yönü; üretim onayı yok |

| 2026-12-29 | PDF karşılaştırması önce belge üzerindeki tedarikçi kimliğini, talep pozisyonunu, tanım, ölçü, adet, malzeme, cam ve ticari şartları karşılaştırır; fiyatlar ayrı, kesin uygunluk/onay değildir | Kullanıcı geri bildirimi; korumalı test, üretim onayı yok |

| 2026-12-29 | Önce pozisyon teknik şartı ve belgelenebilir performans, sonra ticari şartlar, yalnız uygun belgeli kapsama fiyat incelemesi. Kaynak tutarları ayrı belge ayrıntısında; NFRC alan/NAFS referansı tam ürün onayı değildir | Kullanıcı test yönünü onayladı; üretim onayı yok |
