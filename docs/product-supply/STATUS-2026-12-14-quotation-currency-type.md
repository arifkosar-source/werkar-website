# 2026-12-14 — Quotation totals currency type

Review base: fb2e159. Quote and additional cost totals require a currency string before grouping amounts, preventing coerced values from being treated as currency codes. The regression test covers quote lines and additional costs. Nine targeted quotation totals and approval tests passed, as did `git diff --check`.

Next: review the branch and verify quotation totals with mixed currencies in an authorized staging session after integration. No rollout or remote data writes.
