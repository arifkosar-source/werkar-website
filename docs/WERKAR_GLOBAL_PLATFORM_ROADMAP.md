# WERKAR Global Platform — integrated roadmap
Status: OWNER APPROVED — 2026-12-03. Approved roadmap, not a deployed application.

## Roadmap
- Stage 1–2: preserve corporate website and global partner network.
- Stage 3.2.3: centralized EN/FR/DE/TR catalogue localization; English default; preserve originals and technical data; identify missing translations.
- Stage 3.3: Global Resource Center: portfolios, brochures, technical catalogues, tests, certificates, innovation and installation resources; country/manufacturer/document filters; lazy PDF loading.
- Stage 4: product master and technical comparison; WK-ALU/PVC/SLD/DOR/FAC/PRG/RAL/SHD codes proposed.
- Stage 5: Canadian compliance and evidence tracking; no unverified compliance claims.
- Stage 6: centralized product, supplier and document administration; publication rights and OEM permissions.
- Stage 7: trends and innovation.
- Proposed Stage 8: authenticated project management center; pilot residential window and door project (private records only).
- Proposed Stage 9: procurement and multi-currency finance.
- Proposed Stage 10: logistics, export, installation.
- Proposed Stage 11: reporting and performance.

## Project workflow
Initiation → RFQ → comparison → customer approval → order/manufacture → shipment/delivery → installation → closure.
Modules: customers, projects, quantities, products, suppliers, quotations, orders, finance, exchange rates, logistics, certificates, documents, approvals, issues, schedule, users, reporting.
Allow drafts; block transitions when mandatory fields or approvals are missing. Unknown/not applicable requires justification where permitted. Issues record owner, due date, resolution and history.
Track product/model, supplier, origin, specifications, original inch measurements and cm conversion, quantity, evidence, quote validity, delivery terms and approvals. Verify field measurements before production.

## Finance
CAD base budget; preserve original currency and amount, transaction date, rate source/date, approved historical rate, current comparison rate and actual payment rate separately. Support CAD, TRY, USD and additional currencies. Bank of Canada primary candidate; TCMB/ECB supplementary candidates; verify coverage and rate conventions. Historical approved rates immutable except audited corrections. Handle partial payments, cash flow, FX differences and charts. Separate product, crating, insurance, freight, customs, Canadian delivery and installation. Compare DAP/DDP under Incoterms 2020 without double counting.

## Architecture and security
Public GitHub Pages website and authenticated project center share branding, responsive UI, locale and product identifiers. Private records, customer addresses, supplier quotes, costs and credentials must never be committed to public static files. Backend, database, authentication, role/project access, audit logs and backups required before real data entry. Cloudflare Workers/D1 candidate only; not verified or selected. Separate customer and supplier permissions. Preserve original manufacturer documents and obtain publication/OEM rights.

## Release gates
Preserve existing files and main branch; review changes in development branch; test all four languages, mobile/desktop, links, security and data validation; verify deployment. This document records requirements, not implementation. Detailed prior roadmap not fully recovered; validate remaining technical decisions before implementation.

## Governance
Owner approved the integrated roadmap on 2026-12-03. Use this as the baseline for subsequent development. Record changes, tests, blockers and release status. Material scope changes require owner approval. Current implementation priority: Stage 3.2.3; later stages remain planned.
