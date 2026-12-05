import test from "node:test";
import assert from "node:assert/strict";
import { reviewEvidenceApi } from "../worker/review-evidence-api.js";
import { finalApprovalApi } from "../worker/final-approval-api.js";

const request = (path, method = "GET") => new Request("https://werkar.example/api/admin/" + path, { method });
const user = (role, status = "active") => ({ id: "user-1", status, roles: [role] });

test("review evidence rejects inactive and unrelated roles before database access", async () => {
  for (const actor of [null, user("logistics"), user("procurement"), user("auditor", "disabled")]) {
    const response = await reviewEvidenceApi(request("review_evidence"), {}, actor);
    assert.equal(response.status, actor ? 403 : 401);
  }
});

test("review evidence accepts only the matching technical or financial reviewer role", async () => {
  const body = JSON.stringify({
    quotation_id: "quotation-1",
    review_type: "technical",
    outcome: "passed",
    evidence_reference: "evidence-1",
    notes: "Reviewed"
  });
  const technical = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body
  }), {}, user("project_manager"));
  assert.equal(technical.status, 503);

  const financialBody = body.replace('"technical"', '"financial"');
  const financial = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body: financialBody
  }), {}, user("finance"));
  assert.equal(financial.status, 503);

  const mismatched = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body
  }), {}, user("finance"));
  assert.equal(mismatched.status, 403);
});

test("final approval readiness is restricted to active administrators and remains read-only", async () => {
  for (const actor of [null, user("auditor"), user("project_manager"), user("administrator", "disabled")]) {
    const response = await finalApprovalApi(request("final_approval"), {}, actor);
    assert.equal(response.status, actor ? 403 : 403);
  }
  const response = await finalApprovalApi(request("final_approval", "POST"), {}, user("administrator"));
  assert.equal(response.status, 405);
});
