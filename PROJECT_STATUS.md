# WERKAR GLOBAL PLATFORM — Shared project status

Updated: 2026-12-08

## Owner decisions
- The integrated WERKAR Global Platform roadmap is owner-approved. Canonical roadmap: `docs/WERKAR_GLOBAL_PLATFORM_ROADMAP.md`.
- Catalogue PDF translation remains on hold until further owner instruction. Existing PDFs are single-language; preserve originals and existing translation infrastructure. Do not remove website language support.
- Continue the existing Stage 4 project-management implementation, not a replacement module.
- Preserve repository ownership, history, working features and publishing system. Do not delete existing files or conversations as part of technical work.

## Active development source
- Repository: `arifkosar-source/werkar-website`.
- Active branch: `stage-4-project-management`.
- Management entry: `management.html`; client: `js/management.js`.
- Stage 4 database migrations: `database/0001_create_inquiries.sql` through `database/0015_google_management_sessions.sql` (15 files).
- Stage 4 automated test suite: 20 files under `tests/`.
- PR #4 merged `main` into Stage 4, bringing catalogue language-control changes into the active development branch. This did not merge Stage 4 into `main` or publish Stage 4.
- The approved global roadmap is retained at `docs/WERKAR_GLOBAL_PLATFORM_ROADMAP.md`.

## Stage 4 release candidate — PR #6
- PR #6 remains OPEN and DRAFT; it must not be merged or treated as a production release.
- Latest verified application commit: `459b358b327482f254b4a37588936e79f261e84f`.
- The public Pages workflow excludes `management.html`, `image-manager.html`, `inquiries.html`, `js/management.js` and `js/inquiries-admin.js` from the public artifact.
- `.assetsignore` also excludes the inquiry admin page/script and backend/configuration files from static asset publication.
- Production `wrangler.jsonc` is preserved as the original `werkar-website` configuration with the production `werkar-inquiries` D1 binding.
- A separate `wrangler.staging.jsonc` targets `werkar-management-staging` and its isolated D1 binding. `worker/deploy-staging.mjs` explicitly passes this config to Wrangler.
- Regression tests now assert that production and staging Worker names and D1 IDs remain separate.
- GitHub Actions run #233 passed for the verified application commit: https://github.com/arifkosar-source/werkar-website/actions/runs/47967237470.
- On 2026-12-08, the `/js/management.js` asset served by the staging Worker matched that commit byte for byte.
- The owner confirmed the staging Google administrator sign-in and all four interface languages.
- The verified application commit includes fixes for independent module loading and for stale responses in quotation comparisons, review evidence and final approval eligibility.

## Next verification gates
1. Verify the quotation comparison, technical and financial review, and final eligibility flows in an authenticated staging browser using synthetic records only.
2. Verify desktop/mobile usability and role separation for the supported workflows.
3. Review PR #6, obtain owner approval, and only then consider merge or production release.

## Not yet verified
Authenticated end-to-end browser verification of the quotation, review and approval workflow after the latest panel changes, and production readiness. Keep real customer and financial data out of these checks.

## Previous maintenance
- PR #5 removed the unused byte-identical `images/werkar-logo.png` duplicate from `main`; the root `werkar-logo.png` required by the static deployment workflow remains.
- Remaining duplicate SVG logo aliases and Windows image paths are retained because they may serve distinct page/theme references; no speculative deletion.
- Production `main` has not been modified by the latest Stage 4 hardening commits.

## WERKAR değişmez dil seçici standardı — 30.12.2026
- Arif KOŞAR'ın yönetim ilkesi: mevcut ve gelecekteki WERKAR dil seçicileri **ülke bayrağı ve tam dil adı** ile gösterilir: 🇹🇷 Türkçe, 🇨🇦 English, 🇩🇪 Deutsch, 🇫🇷 Français. Yalnızca TR/EN/DE/FR harfleri kullanılmaz. Açılır menüde bayrak ve isim birlikte; yönetimde seçili dil de bayrak ve isimle görünür. Mobilde menü taşmaz, klavye/Escape çalışır.
- Ortak `js/language-picker.js` ve `js/language-picker.css` bileşenini kullan; yönetim ana menüsü `.management-language`, sayfa içi dil değişimi `select[data-wk-language-select]` üzerinden mevcut işleyişi korur. Dil seçimi ülke/pazar yayın yetkisini değiştirmez; yalnız arayüz dilini ve URL'deki `lang` bilgisini günceller. Rapor/belge dili ile arayüz dili ayrı tutulur. Yeni modülde bu görünümü otomatik kullan; yalnız harfli yeni özel dil menüsü oluşturma.
- Her sürümde dört dil, mobil/masaüstü, bayrak varlıkları, seçili dil, geri dönüş bağlantısı ve dil değişiminde kullanıcı verilerinin korunması test edilmelidir. Fiyat ve firma görünürlüğü kuralları değişmez.
- Genel işlev devamlılığı ilkesi (Arif KOŞAR, 08:36 TRT): aksi söylenmedikçe yeni özellik tüm uygun tedarikçi ve ürün tiplerine uygulanır. Önceden çalışan işlevler açık kullanıcı talimatı olmadan kaldırılmaz. Geriye dönük işlev testleri bir yayın şartıdır; teknik uyumsuzluk, veri/izin eksikliği veya güvenlik nedeniyle bir özellik sunulamıyorsa bunun nedeni açıkça belirtilir, sahte işlev veya ürün bilgisi gösterilmez.
