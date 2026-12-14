# WERKAR Product & Supply Center
Preserve, enhance, expand. Extend existing public pages and management modules; no replacement or production deployment.
## Gates
1. Inventory routes, schema, tests, deployment configuration; reconcile staging Worker and D1 before any deployment.
2. Local Windows clone, clean working tree, isolated local D1, backups and restore drill.
3. Add product master, variants, source provenance, approved public projection, supplier offers and inventory ledger through additive migrations after schema review.
4. Import PDF/CSV/XLSX/XML/JSON into review queue; validate, deduplicate, approve before publishing.
5. Extend existing public product/activity/catalog pages with searchable cards, technical details and alternatives; preserve URLs, branding and languages.
6. Authenticated customer project workspace with invitations, project-scoped authorization, notes and selections; no retail checkout.
7. Connect existing procurement, quotations, costs, certification and orders; approval required.
8. Supplier portal and optional authorized external connectors including Amazon Business; no paid services without approval.
9. Regression, authorization, local and staging acceptance; explicit production approval.
## Security
Public repository: never commit real customer records, quotes, credentials or private catalogs. Separate public product DTO from internal costs and stock. No automatic production sync. Existing completed tests and migrations are not repeated unnecessarily; run targeted regression for changed behavior.
## Acceptance
Existing URLs and languages remain functional; anonymous users cannot access private projects or costs; product selections are project scoped; local tests cannot modify remote stock; rollback documented. No deployment until staging target verified.

## 2026-12-13 — Next gates
1. Verify staging Build account against Worker and D1 owner, read logs, branch, runtime bindings, preview isolation and remote ledger. Verify recovery point. Reconcile any legacy 0018 collision and review only missing migrations including 0022/23.
2. Review #13, stage only after gates, test authenticated routes, roles, archive/restore, variant selection and PDF revisions. Verify production Google callback and build command separately. Check website mail secrets and sender verification without real customer mail.
3. Catalogue ingestion, immutable PDF assets, version-to-supplier/product links and explicit public projection remain open. Expand loaded supplier impact into server totals. Continue canonical identity, technical equivalence, stock reservations, secure customer areas, imports and notifications. Reconcile original PRs without duplicate merges.

## 2026-12-14 — Integrated showroom execution overlay
Read the approved integrated door/window direction in DECISIONS.md. This is an extension of existing gates, not a second roadmap. Continue existing release blockers and PR reconciliation; in parallel inventory public routes, exact brand assets, existing catalogue images/model references and publication permissions. Prepare four review mockups (home, doors, windows, product detail) using existing brand and verified assets; obtain visual approval. At gates 3–5 reuse canonical product/variant and supplier identities, add collection/media/sample relationships only where missing, and extend existing pages with catalogue-to-product links and approved public projections. At gates 6–8 integrate project selection, sample requests, quote workflow and scoped manufacturer portal. Commercial workstream prepares agreements and Turkey–Canada pilot without binding commitments. Gate 9 remains mandatory. No production changes authorized. Exact pilot counts, fees and visual layouts pending approval.
