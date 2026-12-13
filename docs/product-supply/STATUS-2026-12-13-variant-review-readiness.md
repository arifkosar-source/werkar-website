## 2026-12-13 — Variant changes and review readiness

One targeted regression test passed against draft PR #16 at bc83c75. Using synthetic variant identities, it verifies that changing only the variant invalidates both prior reviews, with price and quantity held constant. Next: verify the same workflow in the authorized staging panel after release gates. No deployment or remote data changes.
