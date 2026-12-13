## 2026-12-13 — Quotation variant input

Based on draft PR #13 at cf57a39. Unconfigured products reject malformed variant values. A targeted SQLite test passed, covering wrong-project variant IDs, malformed input and legacy lines with no variant. Next: review alongside #13 and verify selection in authorized staging after the release gates.
