## 2026-12-13 — Variant assignment rollback

Both targeted project variant tests passed against draft staging candidate #16 at bc83c75. In local SQLite, a forced failure writing variant details rolls back the product assignment, and retry succeeds after removing the test-only failure. Next: verify the normal assignment flow in authorized staging after release gates. No remote data or deployment changes.
