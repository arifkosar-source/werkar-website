## 2026-12-13 — Project lifecycle order eligibility

One focused SQLite test passed, based on staging candidate #16 at bc83c75. Inactive, cancelled and archived projects fail the 0021 order trigger even when their legacy project status is active. Existing orders and another active project remain unaffected. Restoring active state removes this specific trigger block. Next: verify lifecycle in the authorized staging panel after the rollout gates, without creating real orders. No remote DB or deployment operations.

## 2026-12-20 — Technical and financial evidence

[Targeted test commit](https://github.com/arifkosar-source/werkar-website/commit/933b6d6e126178b4fb8a99837a35a8a177f827e1). Local `node --test tests/review-authorization.test.mjs`: 4/4 passed with a synthetic quote and mocked D1. Either review alone leaves the quote ineligible. Both independent reviews make it eligible for final approval while writes remain disabled. Changing a quote line makes the prior reviews stale. This covers the read-only readiness endpoint. Next: check the readiness-to-order transition in an isolated integration fixture. No deployment or remote database operation.

## 2026-12-20 — Quote acceptance and order boundary

[Targeted test](https://github.com/arifkosar-source/werkar-website/commit/368c9b0480f79fb1046f7d44e565bc341b78bd74) passed 2/2 in local in-memory SQLite. The purchase API rejects final acceptance of a reviewed quote (409), the preview reports release disabled, and order creation returns 409 without writing an event or order. The previous readiness evidence does not advance quote status. Next: review the specification for a separate, audited manual acceptance transition before any implementation. No remote operations.

## 2026-12-20 — Manual acceptance review criteria (proposal)

The current `worker/final-approval-api.js` reports readiness via GET, and `worker/purchase-api.js` rejects the final acceptance write. The existing decision event records actor, reason and statuses. It does not identify the exact quote revision and review evidence evaluated when accepting it.

- Require an explicit manual action by an active administrator independent of the reviewers, with a reason. Reuse the current completeness and review policies. Evaluate the latest quote, lines, costs and both independent passed reviews for the same revision.
- Apply the transition from reviewed to accepted and record the decision together. Bind the decision to the exact quote revision and review evidence. A concurrent edit, changed review or competing acceptance must leave no partial decision or duplicate event.
- Leave order creation as a separate manual operation with the accepted-quote, active-project and unique-order-number checks. Acceptance itself must create no order, shipment, payment or external message.
- Pilot acceptance criteria: eligible unchanged quote produces exactly one decision and zero orders. Missing or stale evidence, a non-independent administrator, and concurrent edits leave status and event count intact. Test explicitly whether later edits are blocked or require a new review before release once that policy is settled.

Open design decision: confirm post-acceptance edit and reapproval behavior before implementing the write. Next: inspect existing quote mutation guards and event schema to determine what can be reused. Documentation-only source review. No new runtime test or deployment. The inspected review SHA had no recorded push workflow run.

## 2026-12-20 — Accepted quotation revision recommendation

Source review at e987b5b: `quotations-api.js` exposes creation and reads, with no quotation header update route. `quotation-items-api.js` permits line and cost writes only in draft or received status, and checks the status again in the INSERT. `purchase-api.js` provides no transition out of accepted. Its decision event writes the quote ID, former and new status, actor and reason.

Proposed pilot policy: preserve the accepted quote and its decision. If terms, quantity, product or costs change, create a linked draft revision and require fresh technical and financial reviews before accepting that draft. Existing orders retain their original quote link. Before enabling the revision workflow, define when a replacement supersedes the old offer for new orders, including how already-issued orders are handled. The existing status guards support preserving the original. Revision linkage and supersession still require design and tests. In-place editing with reapproval would require additional controls to preserve the historical terms visible from existing orders.

Evidence: source inspection only. No runtime or schema verification in this step. Next: verify the schema relationship for quote revisions and specify a synthetic acceptance test covering supersession and historical order references.

## 2026-12-20 — Revision schema baseline

The existing 0004 and 0005 migrations keep supplier references unique per supplier and bind each order to its original quotation ID. The quotation table has no parent revision column in 0004. Local in-memory SQLite using these exact two migrations verified that an independent draft cannot generate an order, the existing order remains linked to the accepted original, and foreign keys pass inspection. The accepted state was seeded solely in the local fixture. This verifies the baseline, not supersession. Next: check later migrations for reusable revision relationships before introducing a link, then test that replacement acceptance blocks new orders against the original without moving historical orders.
