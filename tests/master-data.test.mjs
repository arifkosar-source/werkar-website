import test from "node:test";
import assert from "node:assert/strict";
import {masterDataApi} from "../worker/master-data-api.js";
import {relationshipsApi} from "../worker/relationships-api.js";
const req=(path,body)=>new Request("https://example.com/api/admin/"+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const env={DB:{prepare(){throw Error("Invalid requests must not reach database")}}};
test("supplier requires authorization",async()=>assert.equal((await masterDataApi(req("suppliers",{}),env,null)).status,401));
test("supplier requires name and country",async()=>assert.equal((await masterDataApi(req("suppliers",{}),env,"admin")).status,400));
test("product rejects unsafe catalogue URL",async()=>assert.equal((await masterDataApi(req("products",{sku:"A",name:"A",category:"A",catalogue_url:"javascript:alert(1)"}),env,"admin")).status,400));
test("compliance rejects malformed market",async()=>assert.equal((await masterDataApi(req("product_compliance",{product_id:"1",market_country:"Canada",requirement:"test"}),env,"admin")).status,400));
test("relationships require authorization",async()=>assert.equal((await relationshipsApi(req("project_products",{}),env,null)).status,401));
test("project quantity must be positive",async()=>assert.equal((await relationshipsApi(req("project_products",{project_id:"1",product_id:"2",quantity:0,unit:"pcs"}),env,"admin")).status,400));
test("supplier reference must be text",async()=>assert.equal((await relationshipsApi(req("supplier_products",{supplier_id:"1",product_id:"2",supplier_reference:42}),env,"admin")).status,400));

test('product and selected certificate requirements are created in one unverified batch',async()=>{
 const prepare=sql=>({bind:(...args)=>({sql,args})});
 let statements;
 const DB={prepare,batch:async rows=>{statements=rows}};
 const request=new Request('https://example.com/api/admin/products',{method:'POST',body:JSON.stringify({
  sku:'TEST-W',name:'Test window',category:'PVC Fenestration Systems',certificate_market:'CA',
  certificate_requirements:JSON.stringify([{name:'NAFS'},{name:'Customer test',description:'Synthetic scope'}])
 })});
 const result=await masterDataApi(request,{DB},'synthetic');
 assert.equal(result.status,201);
 const {id}=await result.json();
 assert.equal(statements.length,3);
 assert.match(statements[0].sql,/INSERT INTO products/);
 assert.deepEqual(statements[1].args.slice(1),[id,'CA','NAFS',null]);
 assert.deepEqual(statements[2].args.slice(1),[id,'CA','Customer test — Synthetic scope',null]);
 assert.doesNotMatch(statements[1].sql,/status|verified/i);
});

test('compliance multi-select rejects malformed selections and retains a separate requirement',async()=>{
 let statements;
 const DB={prepare:sql=>({bind:(...args)=>({sql,args,first:async()=>({id:'test-product'})})}),batch:async rows=>{statements=rows}};
 const request=(value)=>new Request('https://example.com/api/admin/product_compliance',{method:'POST',body:JSON.stringify({
  product_id:'test-product',market_country:'EU',requirement:'Customer specification',
  certificate_requirements:value
 })});
 assert.equal((await masterDataApi(request('[null]'),{DB},'synthetic')).status,400);
 const result=await masterDataApi(request('[{"name":"CE — EN 14351-1"}]'),{DB},'synthetic');
 assert.equal(result.status,201);
 assert.deepEqual(statements.map(x=>x.args.slice(1)),[
  ['test-product','EU','CE — EN 14351-1',null],
  ['test-product','EU','Customer specification',null]
 ]);
});

test('certificate market is derived from the saved project', async () => {
 let inserted;
 const DB={prepare(sql){return {bind(...args){
  if(sql.startsWith("SELECT country_code")){
   assert.deepEqual(args,["project-test"]);
   return { first:async()=>({country_code:"CA"}) };
  }
  if(sql.startsWith("SELECT id FROM products"))return {first:async()=>({id:"p"})};
  return {sql,args};
 }}},batch:async rows=>{inserted=rows}};
 const response=await masterDataApi(req("product_compliance",{
  product_id:"p",market_country:"US",certificate_project_id:"project-test",
  certificate_requirements:JSON.stringify([{name:"NAFS"}])
 }),{DB},"test");
 assert.equal(response.status,201);
 assert.equal(inserted[0].args[2],"CA");
});


test("supplier creation and its initial audit record are committed together", async () => {
 const statements=[];
 const DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>{statements.push(...rows)}};
 const response=await masterDataApi(req("suppliers",{
  name:"Example Supplier",country_code:"CA",city:"Toronto",status:"pending"
 }),{DB},"actor-1");
 assert.equal(response.status,201);
 assert.equal(statements.length,2);
 assert.match(statements[0].sql,/INSERT INTO suppliers/);
 assert.match(statements[1].sql,/supplier_change_history/);
 assert.deepEqual(statements[1].args.slice(1),["actor-1",JSON.stringify({
  name:"Example Supplier",country_code:"CA",city:"Toronto",website:null,
  contact_name:null,email:null,phone:null,status:"pending"
 }), (await response.clone().json()).id]);
});

test("supplier archive requires a reason and records an immutable lifecycle event", async () => {
 const statements=[];
 const old={id:"supplier-1",name:"Example",status:"approved"};
 const DB={prepare:sql=>({bind:(...args)=>({
  first:async()=>sql.startsWith("SELECT * FROM suppliers")?old:null,
  sql,args
 })}),batch:async rows=>{statements.push(...rows)}};
 const response=await masterDataApi(req("suppliers",{operation:"archive",id:"supplier-1",reason:"Contract ended"}),{DB},"actor-1");
 assert.equal(response.status,200);
 assert.equal(statements.length,2);
 assert.match(statements[0].sql,/INSERT INTO supplier_archives/);
 assert.match(statements[1].sql,/supplier_change_history/);
 assert.match(statements[1].sql, /'archive'/);
 assert.equal(statements[1].args[3],"Contract ended");
});

test("supplier restore records history before removing the archive marker", async () => {
 const statements=[];
 const old={id:"supplier-1",name:"Example",status:"inactive"};
 const DB={prepare:sql=>({bind:(...args)=>({
  first:async()=>sql.startsWith("SELECT * FROM suppliers")?old:({supplier_id:"supplier-1"}),
  sql,args
 })}),batch:async rows=>{statements.push(...rows);return rows.map(()=>({meta:{changes:1}}))}};
 const response=await masterDataApi(req("suppliers",{operation:"restore",id:"supplier-1",reason:"Reactivated after review"}),{DB},"actor-1");
 assert.equal(response.status,200);
 assert.equal(statements.length,2);
 assert.match(statements[0].sql,/supplier_change_history/);
 assert.match(statements[1].sql,/DELETE FROM supplier_archives/);
});

test("supplier audit history is available only after authorization", async () => {
 const history=[{id:"event-1",action:"create"}];
 const DB={prepare:sql=>({bind:()=>({
  first:async()=>({id:"supplier-1"}),
  all:async()=>({results:history})
 })})};
 const url="https://example.com/api/admin/suppliers?history=supplier-1";
 assert.equal((await masterDataApi(new Request(url),{DB},null)).status,401);
 const response=await masterDataApi(new Request(url),{DB},"auditor");
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).items,history);
});
