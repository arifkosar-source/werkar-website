import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
const env={ASSETS:{fetch:async()=>new Response("public asset")}};
test("management routes fail closed without verified identity",async()=>{for(const path of ["/management.html","/management","/management/"]){const r=await worker.fetch(new Request("https://example.test"+path),env);assert.equal(r.status,401,path);assert.equal(r.headers.get("cache-control"),"no-store")}});
test("management API fails closed without identity",async()=>{for(const path of ["session","projects","users","final_approval","review_evidence"]){const r=await worker.fetch(new Request("https://example.test/api/admin/"+path),env);assert.equal(r.status,401,path)}});
test("public website remains accessible",async()=>{const r=await worker.fetch(new Request("https://example.test/index.html"),env);assert.equal(r.status,200);assert.equal(await r.text(),"public asset")});
