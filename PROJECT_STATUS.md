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

## Stage 4 pilot evidence — 2026-12-08

- Commit `1af0431`: the Maple Leaf Residence local fixture passed DAP/DDP totals, certificate evidence visibility, independent technical and financial review, stale review invalidation after a price edit, and a purchase preview that created zero orders.
- Local Chromium with synthetic API responses: the supplier catalogue opened through its direct route at 1280 px (administrator), 390 px (procurement), and 360 px (auditor), without horizontal page overflow. Administrators and procurement could select the pilot project and calculate an estimate. The auditor could see the catalogue without the simulator. The branding tab appeared only for the administrator.
- Authenticated staging browser interactions and catalogue writes against staging D1 still require verification. None of these local checks exercised a Google session or wrote to staging D1.

## Stage 4 authenticated pilot seed — 2026-12-08

- In the staging management panel, the administrator created Maple Leaf Residence (`WRK-2026-CA01`) and linked one synthetic supplier and two products. The project cockpit showed one supplier, two products, and zero orders.
- Six certificate requirements were present as unverified records. The cockpit showed missing verified evidence for NAFS and CSA A440S1 on both products.
- DAP and DDP demo quotations were saved with two lines each. Four estimated export expenses had zero missing conversions and a cockpit total of CAD 9,453.94.
- Staging quotation comparison, technical and financial review, order eligibility and catalogue price persistence still need verification. TRY/CAD and catalogue list prices were outside this data entry pass.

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
