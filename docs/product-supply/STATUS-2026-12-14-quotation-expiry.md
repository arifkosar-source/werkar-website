# 2026-12-14 — Supplier quotation expiry validation

Review base: fb2e159. The optional expiry date accepts an omitted field, null or an empty string, or a valid date on or after the quotation date. False and zero are rejected rather than silently becoming no expiry. The focused API test covers nine inputs with a database stub and passed along with git diff --check.

Next: after integration, confirm expiry handling using a synthetic quote in an authorized staging session. No rollout or remote data writes.
