import test from "node:test";
import assert from "node:assert/strict";
import {dashboardApi} from "../worker/dashboard-api.js";
const req=(method="GET")=>new Request("https://example.com/api/admin/dashboard",{method});
test("rejects anonymous access",async()=>assert.equal((await dashboardApi(req(),{},null)).status,401));
test("read only",async()=>assert.equal((await dashboardApi(req("POST"),{},"admin")).status,405));
test("missing database",async()=>assert.equal((await dashboardApi(req(),{},"admin")).status,503));
test("aggregate response does not fabricate financial totals",async()=>{
 const DB={prepare:sql=>sql,batch:async statements=>{assert.equal(statements.length,8);return statements.map(()=>({results:[{count:2}]}))}};
 const r=await dashboardApi(req(),{DB},"admin");assert.equal(r.status,200);const b=await r.json();assert.equal(b.metrics.projects[0].count,2);assert.equal(b.financial_totals,null);assert.equal(b.date_basis,"UTC");
});
