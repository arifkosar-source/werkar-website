## 2026-12-13 — Project lifecycle order eligibility

One focused SQLite test passed, based on staging candidate #16 at bc83c75. Inactive, cancelled and archived projects fail the 0021 order trigger even when their legacy project status is active. Existing orders and another active project remain unaffected. Restoring active state removes this specific trigger block. Next: verify lifecycle in the authorized staging panel after the rollout gates, without creating real orders. No remote DB or deployment operations.

## 2026-12-20 — Technical and financial evidence

[Targeted test commit](https://github.com/arifkosar-source/werkar-website/commit/933b6d6e126178b4fb8a99837a35a8a177f827e1). Local `node --test tests/review-authorization.test.mjs`: 4/4 passed with a synthetic quote and mocked D1. Either review alone leaves the quote ineligible. Both independent reviews make it eligible for final approval while writes remain disabled. Changing a quote line makes the prior reviews stale. This covers the read-only readiness endpoint. Next: check the readiness-to-order transition in an isolated integration fixture. No deployment or remote database operation.
