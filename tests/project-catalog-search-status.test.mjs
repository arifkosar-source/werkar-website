import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";

test("catalogue result status follows filtering and active project", () => {
  const element = () => ({
    children: [], attributes: {}, options: [], value: "",
    append(...children) { this.children.push(...children); },
    replaceChildren() { this.children = []; },
    get childElementCount() { return this.children.length; },
    setAttribute(name,value) { this.attributes[name] = value; },
    add(option) { this.options.push(option); },
    close() {},
    addEventListener() {}
  });
  const form = element(), select = element();
  let view;
  form.before = root => { view = root; };
  select.closest = () => ({after() {}});
  const link = {...element(), elements: {product_id: select}};
  const document = {
    createElement: element, body: element(), documentElement: {lang: "en"},
    getElementById: id => id === "products-form" ? form : link
  };
  const window = {werkarCatalog: [{id:"door-1", brand:"Pilot", series:"Door", code:"D1", sku:"D1"}]};
  vm.runInNewContext(readFileSync(new URL("../js/project-catalog.js",import.meta.url),"utf8"), {
    document, window, URLSearchParams, location:{search:""}, Option: function(text) {this.text=text;}
  });
  const [filters,status,grid] = view.children;
  const [search] = filters.children;
  window.werkarCatalogUI.update({products:[]}, null, [], () => {});
  assert.equal(status.attributes.role, "status");
  assert.equal(status.textContent, "1 / 1");
  search.value = "no match";
  search.oninput();
  assert.equal(grid.childElementCount, 0);
  assert.equal(status.textContent, "0 / 1");
  search.value = "";
  window.werkarCatalogUI.update({products:[]}, {id:"a",name:"Pilot project"}, [], () => {});
  assert.equal(status.textContent, "Pilot project · 1 / 1");
});
