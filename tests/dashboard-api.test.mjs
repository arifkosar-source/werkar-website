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

test("finance reports recorded CAD costs without inventing completeness",async()=>{
 const DB={prepare:sql=>({bind:()=>sql}),batch:async()=>[{results:[{id:"a",currency:"CAD",amount_decimal:"100",cost_basis:"estimated",cost_type:"product"},{id:"b",currency:"CAD",amount_decimal:"120",cost_basis:"actual",cost_type:"product"}]},{results:[]}]};
 const r=await dashboardApi(new Request("https://example.com/api/admin/dashboard?view=finance"),{DB},"admin");
 assert.equal(r.status,200);const b=await r.json();assert.equal(b.rows[0].variance,"20.00");assert.equal(b.complete,false);
});

test("project performance excludes overdue shipments on cancelled orders",async t=>{
 const {DatabaseSync}=await import("node:sqlite");
 const db=new DatabaseSync(":memory:");
 t.after(()=>db.close());
 db.exec(`CREATE TABLE projects(id,code,name,status);
 CREATE TABLE suppliers(id,name,country_code);
 CREATE TABLE quotations(id,project_id,supplier_id,valid_until,status);
 CREATE TABLE purchase_orders(id,quotation_id,status);
 CREATE TABLE shipments(id,purchase_order_id,planned_arrival,planned_departure,status);
 CREATE TABLE shipment_events(shipment_id,event_type,event_date);
 CREATE TABLE shipment_documents(status);
 INSERT INTO projects VALUES('p','P1','Synthetic','active');
 INSERT INTO quotations VALUES('q','p','s',NULL,'accepted');
 INSERT INTO purchase_orders VALUES('o1','q','cancelled'),('o2','q','issued');
 INSERT INTO shipments VALUES
 ('s1','o1','2020-01-01',NULL,'planned'),
 ('s2','o2','2020-01-01',NULL,'planned'),
 ('s3','o2','2020-01-01',NULL,'delivered');`);
 const DB={prepare:sql=>db.prepare(sql),batch:statements=>statements.map(statement=>({results:statement.all()}))};
 const response=await dashboardApi(new Request("https://example.com/api/admin/dashboard?view=performance"),{DB},"admin");
 assert.equal((await response.json()).projects[0].overdue_count,1);
});
