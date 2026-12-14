# 2026-12-14 — Exchange-rate queue input

Review base: fb2e159. Queue submission rejects non-string currency codes before creating a rate lookup job. Two targeted tests passed against in-memory SQLite, covering malformed input with no queued rows and transient provider failure for valid input. git diff --check passed. No environment or remote data writes.

Next: after integration, confirm valid lookup and malformed-input feedback in authorized staging with synthetic data.
