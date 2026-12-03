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
