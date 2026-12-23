# WERKAR protected shared staging — local release candidate
User approved protected shared staging (phone/laptop), not production. This branch contains source from local R27 commit 9d37dab88c99b7172278106d6da4b116e885b993 plus exact reviewed SQL copies in database for staging only. No remote operation performed by this preparation. Current staging ledger through 0024 and no 0025–0028 objects was independently reported by root; re-check read-only immediately before any actual release.

| Migration | SHA-256 |
|---|---|
| 0025_supplier_contact_directory.sql | 7340d3c5d93a50584104afaa9503ecdd9ae01c163bbd8121d4a4e886c69836c9 |
| 0026_field_survey_revisions.sql | cbde7be01ef64f2015eae0e703bc6948d4b334c0b705d2d8c593bc8ff213c471 |
| 0027_field_rfq_snapshots.sql | d6bf3fc74076182ea4e4b8013de58a1c50a3b8310de5704431be94006014e118 |
| 0028_supplier_directory_resources.sql | 654b8c21e3ebe4b1b4b28836d014ee06f64f9d67f6d0a129c917960236659b60 |

Original reviewed SQL retained byte-identically under docs/product-supply/pending-migrations. Production manifest and production release guards unchanged; production must refuse these extra files. No public Pages change beyond prior private asset exclusion. Stage worker configuration, account/DB binding, OAuth and existing secret handling preserved byte-identically from R27.

## Separate release sequence
1. Verify exact authorized staging Worker/D1 binding, source branch, credentials/authorized actor and read-only ledger; verify production is a separate target. Back up staging and confirm restore procedure before applying any reviewed migration.
2. Apply only reviewed 0025, 0026, 0027 and 0028 to the verified **staging** D1, in order, with checkpoint audits and no production access. No automatic migrations from Worker deployment script: staging deployment refuses if any migrations pending or ledger mismatched.
3. Deploy exact staging source after database audit, verifying private assets and authenticated login, role views and synthetic data across two authenticated devices. No live customer contact, supplier messages, real quotations, or external OCR/QR/fetch. Confirm cleanup of explicitly marked synthetic fixtures.
4. Preserve Git prior version and staging backup; if deployment fails, stop and review rather than blind rollback or destructive migration reversal. Production remains separately gated and needs separate approval.

## Local checks
196/196 Node tests. Full 28 migrations execute in disposable SQLite with integrity_check=ok and no foreign_key_check rows. Private packagePanel 155 files: manifest SHA256 `8f9f1b7644a9580cdafa4f4a2644f303182da20d64da2c503d05af6c665ec89d`; OCR 15 and QR 5 private runtime files included, public Pages exclusions unchanged. Full SQLite migration integrity, release locks, foreign keys and lifecycle guards; mock ledger through 0024 to 0028 with existing synthetic project and prior ledger unchanged; production guard rejects each of 0025–0028 independently, wrong binding/branch, changed SQL or missing identity. R27 base synthetic four-locale first save/duplicate, verified new-ID/false 201 guard, high contrast 320/390px, same-file session and 8-card mixed/duplicate scenarios passed. Additional staging-candidate browser regressions to be reported with artifact; physical iPhone and actual authenticated shared staging database not verified in this preparation. No private photo, contacts, credentials or customer data committed.
