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

test("performance report separates activity from risk",async()=>{
 const DB={prepare:sql=>sql,batch:async statements=>{assert.equal(statements.length,4);return [{results:[{code:"P1",overdue_count:1}]},{results:[{name:"Supplier",quotation_count:2}]},{results:[{count:3}]},{results:[{count:4}]}]}};
 const response=await dashboardApi(new Request("https://example.com/api/admin/dashboard?view=performance"),{DB},"admin");
 assert.equal(response.status,200);const b=await response.json();assert.equal(b.projects[0].overdue_count,1);assert.equal(b.expired_quotations,3);assert.equal(b.unresolved_document_records,4);
});
test("unknown report rejected",async()=>assert.equal((await dashboardApi(new Request("https://example.com/api/admin/dashboard?view=unknown"),{DB:{}},"admin")).status,400));
