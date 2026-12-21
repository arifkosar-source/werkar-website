import test from 'node:test';
import assert from 'node:assert/strict';
import {variantIds} from '../worker/project-variants.js';
import {quotationSnapshot} from '../worker/quotation-snapshot.js';
import {quotationItemsApi} from '../worker/quotation-items-api.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

test('configured lines require a server-confirmed product variant and preserve historical fingerprints',async()=>{
 const spec={width:900,finish:'Oak',qty:1};
 const [id]=await variantIds('p',[spec]);
 assert.equal(id,(await variantIds('p',[{qty:2,finish:'Oak',width:900}]))[0]);
 for(const [p,v] of [['x',spec],['p',{...spec,width:800}],['p',{...spec,finish:'Ash'}]])
   assert.notEqual(id,(await variantIds(p,[v]))[0]);
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE quotations(id TEXT,project_id TEXT,status TEXT);
 CREATE TABLE project_products(project_id TEXT,product_id TEXT,PRIMARY KEY(project_id,product_id));
 CREATE TABLE quotation_lines(id TEXT,quotation_id TEXT,product_id TEXT,quantity_decimal TEXT,unit TEXT,unit_price_decimal TEXT,notes TEXT);
 INSERT INTO quotations VALUES('q','a','draft');
 INSERT INTO project_products VALUES('a','p'),('b','p'),('c','p'),('a','second-door');
 INSERT INTO quotations VALUES('other','b','draft'),('legacy','c','draft');`);
 db.exec(readFileSync('database/0018_project_product_specs.sql','utf8'));
 db.exec(readFileSync('database/0022_quotation_variant.sql','utf8'));
 db.prepare("INSERT INTO project_product_specs VALUES('a','p',?)").run(JSON.stringify([spec]));
 db.prepare("INSERT INTO project_product_specs VALUES('b','p',?)").run(JSON.stringify([{...spec,finish:'Ash'}]));
 db.prepare("INSERT INTO project_product_specs VALUES('a','second-door',?)").run(JSON.stringify([spec]));
 const [otherDoorVariant]=await variantIds('second-door',[spec]);
 let beforeWrite;
 const DB={prepare:sql=>({bind:(...args)=>({
   first:()=>db.prepare(sql).get(...args),
   run:()=>{
     const change=beforeWrite;
     beforeWrite=undefined;
     change?.();
     return {meta:db.prepare(sql).run(...args)};
   }
 })})};
 const submit=(variant_id,quotation_id='q',product_id='p')=>quotationItemsApi(new Request('https://example.org/api/admin/quotation_lines',{method:'POST',body:JSON.stringify({quotation_id,product_id,quantity_decimal:'1',unit:'pcs',unit_price_decimal:'10',variant_id})}),{DB},'user');
 for(const value of [undefined,'bad','0'.repeat(64)])assert.equal((await submit(value)).status,400);
 assert.equal((await submit(id,'other')).status,400);
 assert.equal((await submit(otherDoorVariant)).status,400);
 assert.equal((await submit(id,'q','second-door')).status,400);
 assert.equal((await submit(id,'q','unassigned-door')).status,400);
 assert.equal(db.prepare('SELECT count(*) AS total FROM quotation_lines').get().total,0);
 assert.equal((await submit(id)).status,201);
 assert.equal((await submit(otherDoorVariant,'q','second-door')).status,201);
 assert.deepEqual([...db.prepare("SELECT product_id, variant_id FROM quotation_lines WHERE quotation_id='q' ORDER BY product_id").all()].map(row=>[row.product_id,row.variant_id]),[['p',id],['second-door',otherDoorVariant]]);
 for(const value of [false,0,[],{}])assert.equal((await submit(value,'legacy')).status,400);
 assert.equal((await submit(undefined,'legacy')).status,201);
 const revisedSpec={...spec,width:950};
 const [revisedVariant]=await variantIds('p',[revisedSpec]);
 beforeWrite=()=>db.prepare("UPDATE project_product_specs SET variants_json=? WHERE project_id='a' AND product_id='p'").run(JSON.stringify([revisedSpec]));
 assert.equal((await submit(id)).status,409);
 assert.equal((await submit(id)).status,400);
 assert.deepEqual(db.prepare("SELECT variant_id FROM quotation_lines WHERE quotation_id='q' AND product_id='p'").all().map(row=>row.variant_id),[id]);
 assert.equal((await submit(revisedVariant)).status,201);
 assert.equal(db.prepare("SELECT count(*) AS total FROM quotation_lines WHERE quotation_id='q' AND product_id='p'").get().total,2);
 // A valid variant alone must not authorize a write after a project change.
 beforeWrite=()=>db.exec("UPDATE quotations SET project_id='b' WHERE id='q'");
 assert.equal((await submit(revisedVariant)).status,409);
 db.exec("UPDATE quotations SET project_id='a' WHERE id='q'");
 beforeWrite=()=>db.exec("DELETE FROM project_products WHERE project_id='c' AND product_id='p'");
 assert.equal((await submit(undefined,"legacy")).status,409);
 assert.equal(db.prepare("SELECT count(*) AS total FROM quotation_lines WHERE quotation_id='legacy'").get().total,1);
 assert.equal(db.prepare("SELECT count(*) AS total FROM quotation_lines WHERE quotation_id='q' AND product_id='p'").get().total,2);
 const digest=line=>quotationSnapshot({},[line],[]);
 assert.equal(await digest({id:'L'}),await digest({id:'L',variant_id:null}));
 assert.notEqual(await digest({id:'L'}),await digest({id:'L',variant_id:id}));
 db.close();
});
