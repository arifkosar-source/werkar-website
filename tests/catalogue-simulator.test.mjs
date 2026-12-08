import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { simulate } from "../js/management-simulator.js";
import { column, csv, importDecimal } from "../js/management-catalogue-import.js";
import { supplierCatalogueApi } from "../worker/supplier-catalogue-api.js";

test("landed cost uses Incoterm scope and reconciles distributed cents and gross margin",()=>{
  const scenario={lines:[
    {unit_price:"100",quantity:"2",rate:"1.5",unit:"each"},
    {unit_price:"50",quantity:"2",rate:"1",unit:"each"}
  ],expenses:[
    {kind:"packing",mode:"percent",amount:"5"},
    {kind:"freight",mode:"fixed",amount:"20.01"},
    {kind:"import_customs",mode:"fixed",amount:"99"}
  ],term:"CIF",markup:"25",allocation:"value"};
  const result=simulate(scenario);
  assert.equal(result.base,"400.00");
  assert.equal(result.extra,"40.01");
  assert.equal(result.landed,"440.01");
  assert.equal(result.sale,"550.01");
  assert.equal(result.margin,"20.00");
  assert.equal(result.rows[0].extra,"30.01");
  assert.equal(result.rows[1].extra,"10.00");
  assert.deepEqual(result.excluded,["import_customs"]);
  assert.equal(simulate({...scenario,term:"DDP"}).extra,"139.01");
  assert.equal(simulate({...scenario,allocation:"quantity",lines:[scenario.lines[0],{...scenario.lines[1],unit:"m"}]}),null);
  assert.equal(simulate({...scenario,expenses:[null]}),null);
});

test("CSV preserves quoted rows and mapping handles Turkish headers",()=>{
  const rows=csv('Ürün Kodu;Tanım;Birim Fiyat\r\nWK-1;"Kapı; pencere";"4.800,00"\r\nWK-2;"iki\nsatır";10');
  assert.deepEqual(rows[1],["WK-1","Kapı; pencere","4.800,00"]);
  assert.equal(rows[2][1],"iki\nsatır");
  assert.equal(column(rows[0],"sku","Ürün Kodu"),0);
  assert.equal(importDecimal(rows[1][2]),"4800.00");
});

function fixture(){
  const db=new DatabaseSync(":memory:");
  for(const file of readdirSync("database").filter(file=>/^\d{4}.*\.sql$/.test(file)).sort())
    db.exec(readFileSync("database/"+file,"utf8"));
  db.exec(`INSERT INTO suppliers (id,name,country_code,city) VALUES ('supplier','Synthetic','TR','Istanbul');
    INSERT INTO projects (id,code,name,country_code,city,project_type,base_currency,responsible)
    VALUES ('project','TEST','Synthetic','CA','Toronto','residential','CAD','Synthetic');`);
  function prepare(sql,values=[]){
    const statement=db.prepare(sql);
    return {bind:(...args)=>prepare(sql,args),all:async()=>({results:statement.all(...values)}),
      first:async()=>statement.get(...values),run:()=>statement.run(...values),read:statement.columns().length>0};
  }
  return {db,env:{DB:{prepare,async batch(statements){db.exec("BEGIN");try{
    const out=[];for(const statement of statements)out.push(statement.read?await statement.all():statement.run());
    db.exec("COMMIT");return out;
  }catch(error){db.exec("ROLLBACK");throw error;}}}}};
}
const request=(body)=>new Request("https://staging.invalid/api/admin/supplier_catalogue",body?
  {method:"POST",headers:{origin:"https://staging.invalid"},body:JSON.stringify(body)}:{});
const actor=role=>({id:role,roles:[role],status:"active"});

test("imports only valid catalogue rows, redacts prices, transfers project products and a draft",async()=>{
  const {db,env}=fixture();
  try{
    const valid={sku:"TEST-01",name:"Window",category:"08 - Openings",origin_country:"TR",unit_price:"100",currency:"CAD",unit:"each"};
    const body={action:"import",supplier_id:"supplier",rows:[valid,{...valid,sku:"BAD",currency:"ZZZ"}]};
    assert.equal((await supplierCatalogueApi(request(body),env,actor("project_manager"))).status,403);
    const imported=await (await supplierCatalogueApi(request(body),env,actor("procurement"))).json();
    assert.equal(imported.saved,1);assert.equal(imported.errors[0].index,1);
    const hidden=await (await supplierCatalogueApi(request(),env,actor("auditor"))).json();
    assert.equal(hidden.items[0].unit_price,null);
    const visible=await (await supplierCatalogueApi(request(),env,actor("project_manager"))).json();
    assert.equal(visible.items[0].unit_price,"100");
    const transfer={action:"project",key:"first",project_id:"project",term:"EXW",markup:"25",allocation:"value",expenses:[],
      lines:[{supplier_id:"supplier",product_id:visible.items[0].product_id,quantity:"2",unit:"each",currency:"CAD",unit_price:"100"}]};
    assert.equal((await supplierCatalogueApi(request(transfer),env,actor("project_manager"))).status,201);
    assert.equal((await supplierCatalogueApi(request(transfer),env,actor("project_manager"))).status,200);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM project_products").get().n,1);
    const order={...transfer,action:"order",key:"order",named_place:"Toronto"};
    assert.equal((await supplierCatalogueApi(request(order),env,actor("project_manager"))).status,403);
    assert.equal((await supplierCatalogueApi(request(order),env,actor("procurement"))).status,201);
    assert.equal(db.prepare("SELECT status FROM quotations").get().status,"draft");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM purchase_orders").get().n,0);
  }finally{db.close();}
});
