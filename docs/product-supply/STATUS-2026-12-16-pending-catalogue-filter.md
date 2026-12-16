# 2026-12-16 — Pending catalogue filter regression

Based on qa/catalogue-reader-browser-tests at 8d277a5. The branch's push workflow reported success. Added a DOM simulation test that exercises filtering with both a published reader and a pending card without a link. Five targeted tests passed. This review checks the existing fix without changing public page code.

Next: verify PEKSAN in a real browser and review the filter fix before integration.
