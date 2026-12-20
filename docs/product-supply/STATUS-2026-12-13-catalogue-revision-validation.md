## 2026-12-13 — Catalogue request validation

Based on draft #13 at cf57a39. Validate revision and editorial state before querying D1. The SQLite catalogue test passed, including malformed revisions, unsupported publication state and stale revision conflict. Next: review with #13 and verify the authorized staging editorial flow after the release gates. No deployment or remote data changes.
