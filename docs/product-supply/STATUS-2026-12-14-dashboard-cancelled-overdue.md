# 2026-12-14 — Project performance overdue shipments

Review base: fb2e159. The per-project performance report excludes shipments on cancelled orders from the overdue arrival count, matching the existing departure metric treatment of cancelled orders. Two focused performance tests and git diff --check passed. The regression uses synthetic in-memory SQLite data. No deployment or remote data writes.

Next: after integration, verify the project performance count in authorized staging with synthetic shipments. The separate global summary metric was outside this change.
