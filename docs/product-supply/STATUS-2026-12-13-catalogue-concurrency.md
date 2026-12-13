# 2026-12-13 — Catalogue approval concurrency

Review branch `review/catalogue-concurrent-approval-20261213`, based on draft PR #13 (`cf57a39`). A new SQLite regression test synchronizes two editorial approvals after both read the same draft. One succeeds, the other receives HTTP 409, and the published file path is preserved in the internal revision history. Both targeted catalogue tests passed. Application code, schema, live data and deployment are unchanged.

Next: verify the editorial workflow with authorized staging access after the existing release gates are satisfied.
