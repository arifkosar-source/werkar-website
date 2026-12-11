import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
const env={ASSETS:{fetch:async()=>new Response("public asset")}};
test("management routes fail closed without verified identity",async()=>{for(const path of ["/management.html","/management","/management/"]){const r=await worker.fetch(new Request("https://example.test"+path),env);assert.equal(r.status,401,path);assert.equal(r.headers.get("cache-control"),"no-store")}});
test("management API fails closed without identity",async()=>{for(const path of ["session","projects","users","final_approval","review_evidence"]){const r=await worker.fetch(new Request("https://example.test/api/admin/"+path),env);assert.equal(r.status,401,path)}});
test("public website remains accessible",async()=>{const r=await worker.fetch(new Request("https://example.test/index.html"),env);assert.equal(r.status,200);assert.equal(await r.text(),"public asset")});

test("staging allows cross-origin quote submissions only from the configured site", async () => {
  const origin = "https://arifkosar-source.github.io";
  const staging = { ...env, INQUIRY_ALLOWED_ORIGIN: origin };
  const request = (method, source, path = "/api/inquiries") => new Request("https://example.test" + path, {
    method,
    headers: { origin: source, "access-control-request-method": "POST" }
  });

  const preflight = await worker.fetch(request("OPTIONS", origin), staging);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal(preflight.headers.get("access-control-allow-methods"), "POST");
  assert.equal(preflight.headers.get("access-control-allow-headers"), "content-type");
  assert.equal(preflight.headers.get("vary"), "Origin");

  const unavailable = await worker.fetch(request("POST", origin), staging);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get("access-control-allow-origin"), origin);

  const denied = await worker.fetch(request("POST", "https://other.example"), staging);
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("access-control-allow-origin"), null);

  const admin = await worker.fetch(request("OPTIONS", origin, "/api/admin/session"), staging);
  assert.equal(admin.status, 401);
  assert.equal(admin.headers.get("access-control-allow-origin"), null);
});
