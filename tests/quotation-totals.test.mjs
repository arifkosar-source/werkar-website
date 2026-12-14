import test from "node:test";
import assert from "node:assert/strict";
import {quotationTotals} from "../worker/quotation-totals.js";
const q={currency:"CAD"};
test("exact decimal multiplication",()=>assert.equal(quotationTotals(q,[{quantity_decimal:"3",unit_price_decimal:"0.1"}],[]).amounts.CAD,"0.30"));
test("included costs are not counted twice",()=>assert.equal(quotationTotals(q,[{quantity_decimal:"2",unit_price_decimal:"100"}],[{currency:"CAD",amount_decimal:"50",included_in_price:1}]).amounts.CAD,"200.00"));
test("different currencies remain separate",()=>{const r=quotationTotals(q,[{quantity_decimal:"1",unit_price_decimal:"100"}],[{currency:"USD",amount_decimal:"20",included_in_price:0}]);assert.deepEqual(r.amounts,{CAD:"100.00",USD:"20.00"});assert.equal(r.requiresFx,true)});
test("missing costs are not assumed complete",()=>assert.equal(quotationTotals(q,[],[]).complete,false));
test("negative amounts rejected",()=>assert.throws(()=>quotationTotals(q,[{quantity_decimal:"1",unit_price_decimal:"-2"}],[])));

test("currency must be a string in both quote lines and additional costs",()=>{
 const line={quantity_decimal:"1",unit_price_decimal:"100"};
 const cost={currency:["CAD"],amount_decimal:"20",included_in_price:0};
 assert.throws(()=>quotationTotals({currency:["CAD"]},[line],[]),/Invalid currency/);
 assert.throws(()=>quotationTotals(q,[line],[cost]),/Invalid currency/);
});
