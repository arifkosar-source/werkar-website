import test from "node:test";
import assert from "node:assert/strict";
import {approvalChecks} from "../worker/approval-checks.js";
const q={status:"reviewed",valid_until:"2027-01-01",named_place:"Vancouver",incoterm:"DDP",currency:"CAD"};
const lines=[{quantity_decimal:"1",unit_price_decimal:"100"}];
const costs=["packing","insurance","freight","customs","tax","local_delivery"].map(cost_type=>({cost_type,amount_decimal:"0",currency:"CAD",included_in_price:1}));
test("missing costs are not assumed zero",()=>assert.equal(approvalChecks(q,lines,[],"2026-12-04").issues.filter(x=>x.startsWith("MISSING_COST:")).length,6));
test("expired quotation blocked",()=>assert.ok(approvalChecks(q,lines,costs,"2027-01-02").issues.includes("VALIDITY_MISSING_OR_EXPIRED")));
test("record checks alone cannot authorize purchase",()=>{const r=approvalChecks(q,lines,costs,"2026-12-04");assert.equal(r.recordChecksPassed,true);assert.equal(r.approvalEnabled,false)});
