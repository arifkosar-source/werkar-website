## 2026-12-14 — Management dry-run isolation

One targeted test passed against fb2e159. A synthetic local Wrangler stub accepted exactly one management-config dry run. It received no Google build inputs, and those values did not appear in output. No real Wrangler, D1 or deployment operation occurred. Next: check the production build and deploy phases separately during authorized release review.
