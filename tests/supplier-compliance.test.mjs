import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {supplierComplianceApi} from "../worker/supplier-compliance-api.js";
import {permits} from "../worker/access-policy.js";

function fixture(){
 const db=new DatabaseSync(":memory:");
 const dir=new URL("../database/",import.meta.url);
 for(const file of readdirSync(dir).filter(x=>x.endsWith(".sql")).sort())db.exec(readFileSync(new URL(file,dir),"utf8"));
 db.exec(`INSERT INTO suppliers(id,name,country_code,city) VALUES ('a','Alpha','CA','Vancouver'),('b','Beta','CA','Vancouver');
 INSERT INTO products(id,sku,name,category) VALUES ('p','DOOR','Door','doors'),('other','OTHER','Other','doors');
 INSERT INTO supplier_products(supplier_id,product_id) VALUES ('a','p'),('b','p'),('a','other');`);
 return {db,env:{DB:{prepare(query){const s=db.prepare(query);return {bind:(...args)=>({
   all:async()=>({results:s.all(...args)}),run:async()=>({meta:s.run(...args)})
 })}}}}};
}
const doc={product_id:"p",market_country:"CA",title:"Assembly report",reference:"REPORT-A",
 issuer:"Lab",maker:"Factory",configuration:"Exact assembly dimensions",evidence_url:"https://example.test/report.pdf"};
const req=(supplier,body)=>new Request("https://example.test/api/admin/supplier_compliance?supplier_id="+supplier,
 body?{method:"POST",body:JSON.stringify(body)}:{});
test("shared product does not share evidence, and profile cannot verify the assembly",async()=>{
 const {db,env}=fixture();
 assert.equal((await supplierComplianceApi(req("a",{...doc,scope:"finished_assembly"}),env,"admin")).status,201);
 const get=async id=>(await (await supplierComplianceApi(req(id),env,"admin")).json()).items;
 assert.deepEqual(await get("b"),[]);
 assert.equal((await supplierComplianceApi(req("b",{...doc,title:"Profile reference",reference:"PROFILE-B",scope:"profile",
   status:"verified",expires_on:"2000-01-01"}),env,"admin")).status,201);
 assert.deepEqual((await get("a")).map(x=>[x.reference,x.scope,x.status]),[["REPORT-A","finished_assembly","unverified"]]);
 assert.deepEqual((await get("b")).map(x=>[x.reference,x.scope,x.status]),[["PROFILE-B","profile","expired"]]);
 assert.equal(db.prepare("SELECT count(*) n FROM product_compliance").get().n,0);
 assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
});
test("link, scope, dates, URL and archive are validated; company evidence does not need a product",async()=>{
 const {db,env}=fixture();
 const save=async (body)=>(await supplierComplianceApi(req("b",body),env,"admin")).status;
 const product={...doc,scope:"finished_assembly"};
 assert.equal(await save({...product,product_id:"other"}),409);
 for(const changes of [{maker:""},{expires_on:"2026-02-30"},{evidence_url:"http://example.test"},{evidence_url:"https://user:pass@example.test"}])
  assert.equal(await save({...product,...changes}),400);
 assert.equal(await save({...doc,scope:"company"}),400);
 assert.equal(await save({...doc,product_id:undefined,scope:"company"}),201);
 db.exec("INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES('b','admin','synthetic archive')");
 assert.equal(await save(product),409);
 assert.equal((await supplierComplianceApi(req("b"),env,null)).status,401);
});
test("supplier evidence write is administrator-only; authorized readers retain read access",()=>{
 const user=role=>({status:"active",roles:[role]});
 for(const role of ["administrator","procurement","auditor"])assert.equal(permits(user(role),"supplier_compliance","GET"),true);
 for(const role of ["procurement","auditor","finance","project_manager"])assert.equal(permits(user(role),"supplier_compliance","POST"),false);
 assert.equal(permits(user("administrator"),"supplier_compliance","POST"),true);
});

test("supplier view discards a delayed result from the previous selection",async()=>{
 const {runInNewContext}=await import("node:vm");
 const src=readFileSync(new URL("../js/management.js",import.meta.url),"utf8");
 class Element {
  children=[];textContent="";isConnected=true;
  append(el){this.children.push(el)}
  setAttribute(){}
  replaceChildren(){this.children=[];this.textContent=""}
  text(){return [this.textContent,...this.children.map(el=>el.text())].join(" ")}
 }
 const container=new Element(), requests=new Map(), doc=(supplier_id,title,scope)=>({
   supplier_id,title,scope,status:"unverified",evidence_url:"https://example.test/ref"
 });
 const ctx={
   lang:"tr",session:1,selectedSupplierId:"a",capabilities:{write:[]},URL,
   document:{createElement:()=>new Element()},
   api:(_method,_body,path)=>new Promise(resolve=>requests.set(path.split("=")[1],resolve))
 };
 const start=src.indexOf("function supplierComplianceDetails(");
 const view=runInNewContext(src.slice(start,src.indexOf("function supplierDetails(",start))+"\nsupplierComplianceDetails",ctx);
 view(container,{id:"a"},[]);
 const old=container.children[0];old.isConnected=false;
 container.replaceChildren();ctx.selectedSupplierId="b";view(container,{id:"b"},[]);
 requests.get("b")({items:[doc("b","B-PROFILE","profile"),doc("a","A-MIXED","finished_assembly")]});
 requests.get("a")({items:[doc("a","A-DELAYED","finished_assembly")]});
 await new Promise(setImmediate);
 assert.match(container.text(),/B-PROFILE.*Sadece profil.*Doğrulanmadı/);
 assert.doesNotMatch(container.text(),/A-MIXED|A-DELAYED/);
 assert.doesNotMatch(old.text(),/A-DELAYED/);
});
