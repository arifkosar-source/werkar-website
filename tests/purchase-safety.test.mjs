import test from "node:test";
import assert from "node:assert/strict";
import {purchaseApi} from "../worker/purchase-api.js";
import {permits} from "../worker/access-policy.js";
test("reviewed quotation cannot be accepted before release",async()=>{
 const DB={prepare:()=>({bind:()=>({first:async()=>({id:"q",status:"reviewed"})})})};
 const request=new Request("https://example.com/api/admin/quotation_decisions",{method:"POST",body:JSON.stringify({quotation_id:"q",status:"accepted",reason:"Review complete"})});
 assert.equal((await purchaseApi(request,{DB},"actor")).status,409);
});
test("order issuance blocked for every defined role",()=>{
 for(const role of ["administrator","project_manager","procurement","logistics","finance","auditor"])assert.equal(permits({status:"active",roles:[role]},"purchase_orders","POST"),false);
});

test("only administrators and procurement can check an order draft",()=>{
 for(const role of ["administrator","project_manager","procurement","logistics","finance","auditor"]){
  const user={status:"active",roles:[role]};
  assert.equal(permits(user,"purchase_order_preview","POST"),["administrator","procurement"].includes(role));
  assert.equal(permits(user,"purchase_order_preview","GET"),false);
 }
 assert.equal(permits({status:"disabled",roles:["administrator"]},"purchase_order_preview","POST"),false);
});

test("checking an order draft validates input and never inserts an order",async()=>{
 const request=(body)=>new Request("https://example.com/api/admin/purchase_order_preview",{method:"POST",body:JSON.stringify(body)});
 const reads=[];
 const DB={prepare(sql){
  assert.match(sql,/^SELECT /);
  return {bind(value){reads.push(value);return {first:async()=>sql.includes("FROM quotations")?{id:"test-quote",status:"reviewed"}:null}}};
 }};
 const response=await purchaseApi(request({quotation_id:"test-quote",order_number:" TEST-ORDER "}),{DB},"actor");
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{quotationAccepted:false,releaseEnabled:false});
 assert.deepEqual(reads,["test-quote","TEST-ORDER"]);
 assert.equal((await purchaseApi(request({quotation_id:"test-quote",order_number:" "}),{DB},"actor")).status,400);
});

test("purchase order API blocks inactive projects before insertion",async()=>{
 let inserts=0;const DB={prepare(sql){return{bind(){return{first:async()=>({id:"q",status:"accepted",project_status:"inactive"}),run:async()=>{inserts++;return{meta:{changes:1}}}}}}}};
 const request=new Request("https://example.com/api/admin/purchase_orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({quotation_id:"q",order_number:"PO-1"})});
 const response=await purchaseApi(request,{DB},"actor");assert.equal(response.status,409);assert.equal(inserts,0);assert.match((await response.json()).error,/inactive/);
});
