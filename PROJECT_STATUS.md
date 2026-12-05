# WERKAR GLOBAL PLATFORM — Shared project status

Updated: 2026-12-05

## Owner decisions
- The integrated WERKAR Global Platform roadmap is owner-approved. Canonical roadmap: `docs/WERKAR_GLOBAL_PLATFORM_ROADMAP.md`.
- Catalogue PDF translation remains on hold until further owner instruction. Existing PDFs are single-language; preserve originals and existing translation infrastructure. Do not remove website language support.
- Continue the existing Stage 4 project-management implementation, not a replacement module.
- Preserve repository ownership, history, working features and publishing system. Do not delete existing files or conversations as part of technical work.

## Active development source
- Repository: `arifkosar-source/werkar-website`.
- Active branch: `stage-4-project-management`.
- Management entry: `management.html`; client: `js/management.js`.
- Stage 4 database migrations: `database/0001_create_inquiries.sql` through `database/0014_purchase_release_lock.sql` (14 files).
- Stage 4 automated test suite: 17 files under `tests/`.
- Latest Stage 4 integration commit before current documentation updates: `306d619a71681772b4a077b7447d2bad37268737`.
- PR #4 merged `main` into Stage 4, bringing the latest catalogue language-control changes and shared project-status notes into the active development branch. This did not merge Stage 4 into `main` or publish Stage 4.
- The approved global roadmap has been restored to this branch at `docs/WERKAR_GLOBAL_PLATFORM_ROADMAP.md`.

## CI evidence
- Prior Stage 4 CI run #160 succeeded on commit `c41e112e36d1a37a45dfedf36c7dafc4806e676f`: https://github.com/arifkosar-source/werkar-website/actions/runs/47359596578
- Integration commit `306d619a71681772b4a077b7447d2bad37268737` triggered Stage 4 CI run #161: https://github.com/arifkosar-source/werkar-website/actions/runs/47507877929
- Documentation update after integration may trigger another run. Verify the latest run before claiming current branch tests pass.
- CI success is not evidence of live Worker deployment or remote database migration status.

## Next verification gates
1. Confirm latest branch CI after integration and documentation updates.
2. Verify isolated staging D1 binding and remote migration state without exposing secrets.
3. Verify Cloudflare Access identity, audience and user-role assignments.
4. Test migrations, API authorization and browser workflows using synthetic records only.
5. Verify independent technical/financial review, final approval and purchase-release controls before enabling purchasing.
6. Verify mobile/desktop usability and reconcile records before production onboarding.
7. Review deployment and merge readiness; do not publish private project records in the public repository.

## Not yet verified
Live Worker deployment, remote D1 migration state, real identity-provider configuration and role assignments, end-to-end browser workflows, and production readiness. No claim of live readiness is made.

See `docs/private-project-onboarding.md` for private data handling.

## Maintenance verification — 2026-12-05
- Removed the unused, byte-identical `images/werkar-logo.png` copy from `main` through PR #5. The root `werkar-logo.png` required by the static deployment workflow remains. Main deployment run #14 succeeded: https://github.com/arifkosar-source/werkar-website/actions/runs/47519631373.
- Audited exact duplicate blobs. Remaining duplicate SVG logo aliases and the two Windows image paths are retained because they may serve distinct theme/page references; no speculative deletion.
- On the active Stage 4 branch, excluded `wrangler.staging.jsonc.example` from Worker static assets and added a deployment-config regression assertion.
- Latest Stage 4 CI run #187 passed all automated tests, JavaScript/Worker syntax checks, all 14 SQL migrations in SQLite, and database integrity checks: https://github.com/arifkosar-source/werkar-website/actions/runs/47519682039.
- Still not verified: live Cloudflare Worker deployment, remote D1 migration state, Cloudflare Access issuer/audience configuration, real user-role assignments, and end-to-end browser workflow. Do not enter real customer or financial data until these gates pass.
