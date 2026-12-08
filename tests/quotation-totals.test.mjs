import test from "node:test";
import assert from "node:assert/strict";
import {quotationTotals} from "../worker/quotation-totals.js";
const q={currency:"CAD"};
test("exact decimal multiplication",()=>assert.equal(quotationTotals(q,[{quantity_decimal:"3",unit_price_decimal:"0.1"}],[]).amounts.CAD,"0.30"));
test("included costs are not counted twice",()=>assert.equal(quotationTotals(q,[{quantity_decimal:"2",unit_price_decimal:"100"}],[{currency:"CAD",amount_decimal:"50",included_in_price:1}]).amounts.CAD,"200.00"));
test("different currencies remain separate",()=>{const r=quotationTotals(q,[{quantity_decimal:"1",unit_price_decimal:"100"}],[{currency:"USD",amount_decimal:"20",included_in_price:0}]);assert.deepEqual(r.amounts,{CAD:"100.00",USD:"20.00"});assert.equal(r.requiresFx,true)});
test("missing costs are not assumed complete",()=>assert.equal(quotationTotals(q,[],[]).complete,false));
test("negative amounts rejected",()=>assert.throws(()=>quotationTotals(q,[{quantity_decimal:"1",unit_price_decimal:"-2"}],[])));

test("project-scoped quotation totals reject a quotation from another project",async()=>{
 const {quotationsApi}=await import("../worker/quotations-api.js");
 const prepare=sql=>({bind:(...args)=>({sql,args})});
 const DB={prepare,batch:async()=>[{results:[{project_id:"project-a",currency:"CAD"}]},{results:[]},{results:[]}]};
 const address="https://staging.invalid/api/admin/quotation_totals?id=quote-a&project_id=";
 assert.equal((await quotationsApi(new Request(address+"project-a"),{DB},"synthetic")).status,200);
 assert.equal((await quotationsApi(new Request(address+"project-b"),{DB},"synthetic")).status,404);
});
