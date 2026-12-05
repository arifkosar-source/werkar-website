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

  const mismatched = await reviewEvidenceApi(new Request("https://werkar.example/api/admin/review_evidence", {
    method: "POST", headers: { origin: "https://werkar.example", "content-type": "application/json" }, body
  }), {}, user("finance"));
  assert.equal(mismatched.status, 403);
});

test("final approval readiness is restricted to active administrators and remains read-only", async () => {
  for (const actor of [null, user("auditor"), user("project_manager"), user("administrator", "disabled")]) {
    const response = await finalApprovalApi(request("final_approval"), {}, actor);
    assert.equal(response.status, 403);
  }
  const allowed = await finalApprovalApi(request("final_approval"), {}, user("administrator"));
  assert.equal(allowed.status, 400);\n  const response = await finalApprovalApi(request("final_approval", "POST"), {}, user("administrator"));\n  assert.equal(response.status, 405);
});
