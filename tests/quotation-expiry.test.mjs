import test from "node:test";
import assert from "node:assert/strict";
import {quotationsApi} from "../worker/quotations-api.js";

test("quotation expiry accepts a date or an empty field and rejects invalid values", async () => {
 const saved=[];
 const DB={
  prepare(){return {bind(...values){return {
   first:async()=>({id:values[0]}),
   run:async()=>{saved.push(values[5])}
  }}}}
 };
 const submit=valid_until=>quotationsApi(new Request("https://example.test/api/quotations",{
  method:"POST",
  body:JSON.stringify({
   project_id:"p",supplier_id:"s",reference:"Q1",named_place:"Toronto",
   quote_date:"2026-12-14",valid_until,currency:"CAD",incoterm:"EXW"
  })
 }),{DB},"admin");
 for(const value of [false,0,"2026-12-13","2026-12-32"]){
  assert.equal((await submit(value)).status,400);
 }
 for(const value of [undefined,null,"","2026-12-14","2026-12-15"]){
  assert.equal((await submit(value)).status,201);
 }
 assert.deepEqual(saved,[null,null,null,"2026-12-14","2026-12-15"]);
});
