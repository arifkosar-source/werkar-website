# WERKAR GLOBAL PLATFORM — Shared project status

Updated: 2026-12-07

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
- Latest PR head: `6901f5d333b00feb649b51f0e871a55a302790ae`.
- The public Pages workflow excludes `management.html`, `image-manager.html`, `inquiries.html`, `js/management.js` and `js/inquiries-admin.js` from the public artifact.
- `.assetsignore` also excludes the inquiry admin page/script and backend/configuration files from static asset publication.
- Production `wrangler.jsonc` is preserved as the original `werkar-website` configuration with the production `werkar-inquiries` D1 binding.
- A separate `wrangler.staging.jsonc` targets `werkar-management-staging` and its isolated D1 binding. `worker/deploy-staging.mjs` explicitly passes this config to Wrangler.
- Regression tests now assert that production and staging Worker names and D1 IDs remain separate.
- GitHub Actions run #218 succeeded on the latest PR head: https://github.com/arifkosar-source/werkar-website/actions/runs/47892840704.
- This CI result verifies automated tests, JavaScript/Worker syntax checks, SQL migration parsing and database integrity. It does not prove that Cloudflare staging has been deployed.

## Next verification gates
1. Configure GitHub Environment `werkar-management-staging` with Cloudflare API token/account ID and Google OAuth client ID/secret; set the bootstrap administrator email as an environment variable. Never place secrets in source files or chat.
2. Confirm the Google OAuth authorized redirect URI matches `https://werkar-management-staging.arifkosar.workers.dev/auth/google/callback`.
3. Confirm the staging D1 database exists and that its ID matches the staging config before applying remote migrations.
4. Run the manual staging deployment workflow and verify its Worker and remote D1 migration state.
5. Verify Google identity, session creation/revocation, role assignment and API authorization using synthetic records only.
6. Test browser workflows, mobile/desktop usability, technical/financial review separation and purchase-release safeguards.
7. Review PR #6, obtain owner approval, and only then consider merge or production release.

## Not yet verified
Live staging Worker deployment, remote D1 migration state, real Google OAuth configuration, bootstrap administrator identity, role assignments, end-to-end browser workflows and production readiness. Do not enter real customer or financial data until these gates pass.

## Previous maintenance
- PR #5 removed the unused byte-identical `images/werkar-logo.png` duplicate from `main`; the root `werkar-logo.png` required by the static deployment workflow remains.
- Remaining duplicate SVG logo aliases and Windows image paths are retained because they may serve distinct page/theme references; no speculative deletion.
- Production `main` has not been modified by the latest Stage 4 hardening commits.
