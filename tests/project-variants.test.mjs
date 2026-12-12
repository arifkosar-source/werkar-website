import test from "node:test";
import assert from "node:assert/strict";
import {validVariants,assign,listProjectProducts} from "../worker/project-variants.js";
const variants=[{qty:2,width:800,finish:"Meşe",direction:"Sağ"},{qty:3,width:900,location:"Salon",accessory:"Kilit"}];
test("reject inconsistent totals and invalid project details",()=>{
 assert.ok(validVariants(variants,5));
 for(const rows of [[],variants,[{qty:1,width:-1}],[{qty:1,sku:"x"}],[{qty:1,finish:"x".repeat(101)}]])assert.equal(validVariants(rows,1),false);
});
test("specs remain isolated and duplicate assignments cannot replace them",async t=>{
 const {DatabaseSync}=await import("node:sqlite").catch(()=>({}));
 if(!DatabaseSync)return t.skip("Requires Node SQLite");
 const sql=new DatabaseSync(":memory:");
 sql.exec("CREATE TABLE project_products(project_id TEXT,product_id TEXT,quantity REAL,unit TEXT,PRIMARY KEY(project_id,product_id))");
 const db={prepare(q){
   let args=[];
   return {bind(...a){args=a;return this},run(){sql.prepare(q).run(...args)},first(){return sql.prepare(q).get()},all(){return {results:sql.prepare(q).all()}}};
 },batch(stmts){sql.exec("BEGIN");try{stmts.forEach(s=>s.run());sql.exec("COMMIT")}catch(e){sql.exec("ROLLBACK");throw e}}};
 const legacy={project_id:"A",product_id:"p",quantity:1,unit:"pcs"};
 await assign(db,legacy);
 assert.equal((await listProjectProducts(db)).length,1);
 const detailed={...legacy,project_id:"B",quantity:5,variants};
 await assign(db,detailed);
 await assert.rejects(assign(db,detailed),/UNIQUE/);
 const rows=await listProjectProducts(db);
 assert.deepEqual(rows.find(r=>r.project_id==="B").variants,variants);
 assert.deepEqual(rows.find(r=>r.project_id==="A").variants,[]);
 sql.close();
});
