## 2026-12-13 — Supplier order eligibility

A targeted in-memory SQLite test passed on draft PR #13 at 9a7bcdf. The 0020 trigger blocks inserts when a supplier is archived, preserves existing orders and allows inserts through that trigger once approved supplier eligibility is restored. No application code, remote data or deployment changed. Next: verify archive and restore in the authorized staging panel after release gates.
