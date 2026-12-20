import test from "node:test";
import assert from "node:assert/strict";
import { reviewEvidenceApi } from "../worker/review-evidence-api.js";
import { finalApprovalApi } from "../worker/final-approval-api.js";

import { quotationSnapshot } from "../worker/quotation-snapshot.js";

const request = (path, method = "GET") => new Request("https://werkar.example/api/admin/" + path, { method });
const user = (role, status = "active") => ({ id: "user-1", status, roles: [role] });

test("review evidence rejects inactive and unrelated roles before database access", async () => {
  for (const actor of [null, user("auditor", "disabled")]) {
    const response = await reviewEvidenceApi(request("review_evidence"), {}, actor);
    assert.equal(response.status, 401);
  }
  for (const actor of [user("logistics"), user("procurement")]) {
    const response = await reviewEvidenceApi(request("review_evidence"), {}, actor);
    assert.equal(response.status, 403);
  }
});

test("review evidence accepts only the matching technical or financial reviewer role", async () => {
  const body = JSON.stringify({});
  const technical = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body
  }), {}, user("project_manager"));
  assert.equal(technical.status, 400);

  const financialBody = body;
  const financial = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body: financialBody
  }), {}, user("finance"));
  assert.equal(financial.status, 400);

  const validTechnical = JSON.stringify({ quotation_id: "q-1", review_type: "technical", outcome: "passed", evidence_reference: "e-1", notes: "Checked" });
  const mismatched = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body: validTechnical
  }), {}, user("finance"));
  assert.equal(mismatched.status, 403);
});

test("final approval readiness is restricted to active administrators and remains read-only", async () => {
  for (const actor of [null, user("auditor"), user("project_manager"), user("administrator", "disabled")]) {
    const response = await finalApprovalApi(request("final_approval"), {}, actor);
    assert.equal(response.status, 403);
  }
  const allowed = await finalApprovalApi(request("final_approval"), {}, user("administrator"));
  assert.equal(allowed.status, 400);
  const response = await finalApprovalApi(request("final_approval", "POST"), {}, user("administrator"));
  assert.equal(response.status, 405);
});


test("final approval readiness requires both reviews for the current synthetic quote", async () => {
  const quote = { id: "pilot", status: "reviewed", currency: "CAD", valid_until: "9999-12-31", named_place: "Vancouver", incoterm: "DAP" };
  const lines = [{ id: "door-1", quantity_decimal: "2", unit_price_decimal: "100" }];
  const costs = ["packing", "insurance", "freight", "customs", "tax", "local_delivery"].map(type => ({
    id: type, cost_type: type, currency: "CAD", amount_decimal: "1", included_in_price: 0
  }));
  const snapshot = await quotationSnapshot(quote, lines, costs);
  const technical = { id: "technical", review_type: "technical", reviewer_id: "reviewer-technical", quotation_snapshot_hash: snapshot, outcome: "passed" };
  const financial = { ...technical, id: "financial", review_type: "financial", reviewer_id: "reviewer-financial" };
  const readiness = async evidence => {
    const DB = {
      prepare: sql => ({ bind: id => {
        assert.equal(id, quote.id);
        return sql;
      } }),
      batch: statements => {
        assert.equal(statements.length, 5);
        assert.ok(statements.every(sql => sql.startsWith("SELECT ")));
        return [[quote], lines, costs, evidence, []].map(results => ({ results }));
      }
    };
    const response = await finalApprovalApi(request("final_approval?quotation_id=pilot"), { DB }, user("administrator"));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.approvalEnabled, false);
    return result;
  };

  for (const [review, missing] of [[technical, "FINANCIAL_REVIEW_REQUIRED"], [financial, "TECHNICAL_REVIEW_REQUIRED"]]) {
    const result = await readiness([review]);
    assert.equal(result.eligible, false);
    assert.ok(result.issues.includes(missing));
  }
  assert.equal((await readiness([technical, financial])).eligible, true);

  lines[0].quantity_decimal = "3";
  const changed = await readiness([technical, financial]);
  assert.notEqual(changed.snapshot, snapshot);
  assert.equal(changed.eligible, false);
  assert.ok(changed.issues.includes("TECHNICAL_REVIEW_REQUIRED"));
  assert.ok(changed.issues.includes("FINANCIAL_REVIEW_REQUIRED"));
});
