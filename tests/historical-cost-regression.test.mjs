import test from "node:test";
import assert from "node:assert/strict";
import {costReport} from "../worker/cost-report.js";
const entry={id:"a",currency:"TRY",transaction_date:"2026-12-01",amount_decimal:"50000",cost_type:"product",cost_basis:"actual"};
const rate={id:"r",source_currency:"TRY",target_currency:"CAD",rate_date:"2026-12-01",rate_decimal:"0.03"};
test("historical conversion uses recorded transaction date",()=>assert.equal(costReport([entry],new Map([["a",rate]]),"CAD").rows[0].actual,"1500.00"));
test("wrong date is missing, not converted at current rate",()=>{const r=costReport([entry],new Map([["a",{...rate,rate_date:"2026-12-04"}]]),"CAD");assert.deepEqual(r.missing,["a"]);assert.equal(r.rows[0].variance,null)});
test("actual and estimated amounts remain separate",()=>{const e={...entry,id:"b",currency:"CAD",amount_decimal:"1400",cost_basis:"estimated"};const r=costReport([entry,e],new Map([["a",rate]]),"CAD");assert.equal(r.rows[0].variance,"100.00")});
