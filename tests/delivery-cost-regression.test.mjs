import test from "node:test";
import assert from "node:assert/strict";
import {quotationTotals} from "../worker/quotation-totals.js";
const lines=[{quantity_decimal:"3",unit_price_decimal:"100.25"}];
const cost=(amount,included=0,currency="CAD")=>({amount_decimal:amount,included_in_price:included,currency});
test("DDP included freight is not charged twice",()=>assert.deepEqual(quotationTotals({currency:"CAD",incoterm:"DDP"},lines,[cost("50",1)]).amounts,{CAD:"300.75"}));
test("DAP additional costs are added explicitly",()=>assert.deepEqual(quotationTotals({currency:"CAD",incoterm:"DAP"},lines,[cost("50"),cost("12.25")]).amounts,{CAD:"363.00"}));
test("mixed currencies are not silently summed",()=>{const r=quotationTotals({currency:"CAD"},lines,[cost("50",0,"USD")]);assert.equal(r.requiresFx,true);assert.deepEqual(r.amounts,{CAD:"300.75",USD:"50.00"})});
test("fractional quantities use exact arithmetic",()=>assert.deepEqual(quotationTotals({currency:"CAD"},[{quantity_decimal:"0.3",unit_price_decimal:"0.1"}],[]).amounts,{CAD:"0.03"}));
