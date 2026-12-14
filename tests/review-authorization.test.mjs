import test from "node:test";
import assert from "node:assert/strict";
import { reviewEvidenceApi } from "../worker/review-evidence-api.js";
import { finalApprovalApi } from "../worker/final-approval-api.js";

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

test("review history and readiness are read in one database batch", async () => {
 const evidence={id:"e1"};
 const DB={
  prepare(sql){return {bind(id){return {sql,id}}}},
  async batch(statements){
   assert.equal(statements.length,5);
   assert.ok(statements.every(statement=>statement.id==="q1"));
   assert.match(statements[4].sql,/ORDER BY created_at DESC,id DESC LIMIT 200/);
   return [[{id:"q1"}],[],[],[evidence],[evidence]].map(results=>({results}));
  }
 };
 const request=new Request("https://example.test/review?quotation_id=q1");
 const response=await reviewEvidenceApi(request,{DB},{status:"active",roles:["auditor"]});
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).items,[evidence]);
});
