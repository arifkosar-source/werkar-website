## 2026-12-13 — Project lifecycle order eligibility

One focused SQLite test passed, based on staging candidate #16 at bc83c75. Inactive, cancelled and archived projects fail the 0021 order trigger even when their legacy project status is active. Existing orders and another active project remain unaffected. Restoring active state removes this specific trigger block. Next: verify lifecycle in the authorized staging panel after the rollout gates, without creating real orders. No remote DB or deployment operations.
