import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

test("each specification group has a distinct localized legend", () => {
 const element = tag => ({
  tag, children: [], dataset: {}, value: "",
  append(child){this.children.push(child)},
  replaceChildren(){this.children=[]},
  get childElementCount(){return this.children.length},
  querySelectorAll(){return this.children.flatMap(child=>child.children).flatMap(label=>label.children).filter(input=>input.dataset.key==="qty")}
 });
 const form=element("form");
 form.elements={quantity:element("input"),product_id:element("select")};
 form.elements.product_id.addEventListener=()=>{};
 const events={};
 form.addEventListener=(name,listener)=>{events[name]=listener};
 let rows,add;
 form.querySelector=()=>({before:(container,button)=>{rows=container;add=button}});
 vm.runInNewContext(readFileSync("js/project-variants.js","utf8"),{
  document:{getElementById:()=>form,createElement:element,documentElement:{lang:"tr"}},
  location:{search:""},URLSearchParams,window:{}
 });
 add.onclick();
 add.onclick();
 assert.deepEqual(rows.children.map(row=>row.children[0].tag),["legend","legend"]);
 assert.deepEqual(rows.children.map(row=>row.children[0].textContent),["Varyant 1","Varyant 2"]);
 events.reset();
 add.onclick();
 assert.equal(rows.children[0].children[0].textContent,"Varyant 1");
});
