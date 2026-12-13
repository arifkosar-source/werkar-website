import test from "node:test";
import assert from "node:assert/strict";
import {variantIds} from "../worker/project-variants.js";
import {quotationSnapshot} from "../worker/quotation-snapshot.js";
import {reviewReadiness} from "../worker/review-readiness.js";

test("changing only the quoted variant requires both independent reviews again", async () => {
  const variants = [{width: 900, finish: "Oak", qty: 1}, {width: 900, finish: "Ash", qty: 1}];
  const [oak, ash] = await variantIds("synthetic-door", variants);
  const quotation = {id: "synthetic-quote", currency: "CAD"};
  const line = {id: "line", quantity_decimal: "1", unit_price_decimal: "100"};
  const fingerprint = variant_id => quotationSnapshot(quotation, [{...line, variant_id}], []);
  const original = await fingerprint(oak);
  const evidence = ["technical", "financial"].map(review_type => ({
    id: review_type,
    review_type,
    reviewer_id: "synthetic-" + review_type,
    quotation_snapshot_hash: original,
    created_at: "2026-12-13T12:00:00Z",
    outcome: "passed"
  }));
  assert.equal(reviewReadiness(original, evidence).currentReviewsPassed, true);
  const updated = reviewReadiness(await fingerprint(ash), evidence);
  assert.equal(updated.currentReviewsPassed, false);
  assert.equal(updated.staleCount, 2);
  assert.deepEqual(updated.issues, ["TECHNICAL_REVIEW_REQUIRED", "FINANCIAL_REVIEW_REQUIRED"]);
  assert.equal(updated.approvalEnabled, false);
});
