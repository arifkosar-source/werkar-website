## 2026-12-14 — Concurrent supplier restore

Based on fb2e159. Restore history is written only if the archive marker exists in the same batch. A second simultaneous restore gets 409 and creates no duplicate audit row. Fifteen targeted tests passed, including the new synthetic SQLite regression. Next: review for integration, then verify restore in an authorized staging session. No database schema or deployment changes.
