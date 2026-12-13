import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {variantIds} from "../worker/project-variants.js";

test("order alternatives use the server variant identity for otherwise equal terms", async () => {
  const window = {};
  vm.runInNewContext(readFileSync(new URL("../js/order-costing.js", import.meta.url), "utf8"), {window});
  const variants = [{width: 900, finish: "Oak", qty: 2}, {width: 900, finish: "Ash", qty: 2}];
  const ids = await variantIds("door", variants);
  const source = {project_id: "pilot", supplier_id: "a", currency: "CAD", incoterm: "DAP", named_place: "Vancouver"};
  const records = {
    project_products: [{project_id: "pilot", product_id: "door", unit: "pcs", variants, variant_ids: ids}],
    supplier_products: [{supplier_id: "b", product_id: "door"}],
    suppliers: [{id: "b", status: "approved"}],
    quotations: [{...source, id: "quote", supplier_id: "b", status: "reviewed", quote_date: "2026-12-01", valid_until: "2026-12-31"}],
    quotation_lines: [undefined, ...ids].map((variant_id, index) => ({
      id: String(index), quotation_id: "quote", product_id: "door", unit: "pcs",
      quantity_decimal: "2", unit_price_decimal: String(10 + index), variant_id
    }))
  };
  const compare = variant => window.werkarCosting.alternatives(records, source, "door", "pcs", "2", "2026-12-13", variant);
  assert.equal(compare().length, 0);
  assert.equal(compare("0".repeat(64)).length, 0);
  assert.equal(compare(ids[0]).length, 1);
  assert.equal(compare(ids[0])[0].line.id, "1");
  assert.equal(compare(ids[1])[0].line.id, "2");
});
