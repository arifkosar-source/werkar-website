import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { quotationDocumentsApi } from "../worker/quotation-documents-api.js";

test("project PDF upload, comparison, private preview and summary editing",async()=>{
  const database=new DatabaseSync(":memory:");
  try{
    for(const migration of ["0002_create_projects","0003_create_suppliers_products","0004_create_quotations","0019_quotation_documents"])
      database.exec(readFileSync("database/"+migration+".sql","utf8"));
    database.exec(`INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible)
      VALUES('p','DEMO','Demo','CA','Toronto','residential','CAD','Demo'),('other','OTHER','Other','CA','Toronto','residential','CAD','Demo');
      INSERT INTO suppliers(id,name,country_code,city) VALUES('s','Synthetic','TR','Istanbul');
      INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place)
      VALUES('q','p','s','DEMO-1','2026-12-08','CAD','DAP','Toronto');`);
    const objects=new Map();
    const env={DB:{prepare(sql){
      const statement=database.prepare(sql);
      function wrap(args=[]){return {bind:(...values)=>wrap(values),first:async()=>statement.get(...args),all:async()=>({results:statement.all(...args)}),run:async()=>statement.run(...args)};}
      return wrap();
    }},QUOTE_DOCUMENTS:{
      async put(key,stream){objects.set(key,await new Response(stream).arrayBuffer());},
      async get(key){return objects.has(key)?{body:objects.get(key)}:null;},
      async delete(key){objects.delete(key);}
    }};
    const role={status:"active",roles:["project_manager"]};
    const base="https://staging.invalid/api/admin/quotation_documents?project_id=";
    const req=(query,body)=>new Request(base+query,body?{method:"POST",body,headers:{origin:"https://staging.invalid"}}:{});
    const data=new FormData();
    for(const [key,value] of Object.entries({supplier_id:"s",reference:"DEMO-1",quote_date:"2026-12-08",valid_until:"2026-12-15",amount:"125.50",currency:"CAD",incoterm:"DAP",lead_days:"15",status:"review",notes:"Test"}))data.set(key,value);
    data.set("pdf",new Blob(["%PDF-1.4\n%%EOF"],{type:"application/pdf"}),"demo.pdf");
    assert.equal((await quotationDocumentsApi(req("p"),env,{status:"active",roles:["auditor"]})).status,403);
    const created=await quotationDocumentsApi(req("p",data),env,role);
    assert.equal(created.status,201);
    const {id}=await created.json();
    assert.equal((await quotationDocumentsApi(req("p",data),env,role)).status,409);
    assert.equal(objects.size,1);
    const list=await (await quotationDocumentsApi(req("p"),env,role)).json();
    assert.equal(list.items[0].converted,"125.50");
    assert.equal(list.items[0].quotation_id,"q");
    const preview=await quotationDocumentsApi(req("p&id="+id),env,role);
    assert.equal(preview.headers.get("content-type"),"application/pdf");
    assert.match(await preview.text(),/^%PDF-/);
    assert.equal((await quotationDocumentsApi(req("other&id="+id),env,role)).status,404);
    data.delete("pdf");data.set("status","approved");
    assert.equal((await quotationDocumentsApi(req("p&id="+id,data),env,role)).status,200);
    assert.equal(database.prepare("SELECT status FROM quotations WHERE id='q'").get().status,"draft");
  }finally{database.close();}
});
