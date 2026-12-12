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
