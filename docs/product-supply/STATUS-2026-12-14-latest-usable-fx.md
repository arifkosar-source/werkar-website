# 2026-12-14 — Latest usable reference exchange rate

Review base: fb2e159. Cost and expense screens now select the newest valid row for the requested currency pair even if the provider returns invalid or unordered rows. Four targeted tests passed using simulated provider responses, and `git diff --check` passed. No deployment or remote data writes.

Next: review the change and verify the displayed reference date in an authorized staging session after integration.
