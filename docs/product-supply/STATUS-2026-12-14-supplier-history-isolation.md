## 2026-12-14 — Supplier history isolation

One targeted synthetic SQLite test passed against fb2e159. History is filtered by supplier, unknown suppliers return 404, and audit rows reject updates and deletions. Next: verify authorized history display in the staging panel. No runtime code, remote data or deployment changed.
