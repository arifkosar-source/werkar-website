import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {mkdtempSync,rmSync,readFileSync,readdirSync,existsSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {Worker} from 'node:worker_threads';import {supplierResourcesApi,safeResourceTarget} from '../worker/supplier-resources-api.js';import {permits} from '../worker/access-policy.js';
const base='https://example.test/api/admin/supplier_resources',user=(role='administrator',id='admin')=>({id,roles:[role],status:'active'});
const wrap=db=>({DB:{prepare(sql){const stmt=db.prepare(sql);const bound=(args=[])=>({first:async()=>stmt.get(...args)||null,all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:stmt.run(...args)})});return {...bound(),bind:(...args)=>bound(args)}}}});
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'wk-resources-')),path=join(dir,'db.sqlite'),a=new DatabaseSync(path),b=new DatabaseSync(path);
 for(const d of [a,b])d.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 const root=new URL('../database/',import.meta.url);for(const f of readdirSync(root).filter(x=>x.endsWith('.sql')).sort())a.exec(readFileSync(new URL(f,root),'utf8'));
 const pending=new URL('../docs/product-supply/pending-migrations/',import.meta.url);
 for(const f of ['0025_supplier_contact_directory.sql','0028_supplier_directory_resources.sql'])if(!existsSync(new URL(f,root)))a.exec(readFileSync(new URL(f,pending),'utf8'));
 a.prepare('INSERT INTO supplier_directory_companies(id,name,name_key,status) VALUES(?,?,?,?)').run('a','Alpha','alpha','prospect');
 a.prepare('INSERT INTO supplier_directory_companies(id,name,name_key,status) VALUES(?,?,?,?)').run('b','Bravo','bravo','passive');
 t.after(()=>{a.close();b.close();rmSync(dir,{recursive:true,force:true})});return {a,path,one:wrap(a),two:wrap(b)};
}
const get=(e,parent='a',u=user())=>supplierResourcesApi(new Request(base+'?company_id='+parent),e,u);
const post=(e,row,u=user(),origin='https://example.test',parent=row.company_id)=>supplierResourcesApi(new Request(base+'?company_id='+parent,{method:'POST',headers:{origin},body:JSON.stringify(row)}),e,u);
const record=(company_id='a',extra={})=>({company_id,kind:'catalog',title:'Synthetic catalog',target_kind:'https',target:'https://example.invalid/catalog',edition:'2026',source:'manual',status:'active',...extra});
test('strict resource role and origin checks before lookup',async()=>{
 for(const role of ['administrator','procurement'])for(const method of ['GET','POST'])assert.equal(permits(user(role),'supplier_resources',method),true);
 assert.equal(permits(user('project_manager'),'supplier_resources','GET'),true);assert.equal(permits(user('project_manager'),'supplier_resources','POST'),false);
 for(const role of ['finance','logistics','auditor'])assert.equal(permits(user(role),'supplier_resources','GET'),false);
 assert.equal((await get({},'a',null)).status,401);
 assert.equal((await get({},'a',user('finance'))).status,403);
 assert.equal((await post({},record(),user('project_manager'))).status,403);
 assert.equal((await post({},record(),user(),'https://other.invalid')).status,403);
});
test('safe HTTPS references reject credentials, scripts, private IP and catalog traversal',()=>{
 assert.equal(safeResourceTarget('https','https://example.invalid/catalog'),'https://example.invalid/catalog');
 assert.equal(safeResourceTarget('catalog_ref','maker/collection-2026'),'maker/collection-2026');
 for(const target of ['javascript:alert(1)','http://example.invalid','https://user:pass@example.invalid','https://127.0.0.1/','https://example.invalid/?token=secret','https://example.invalid\\@other.invalid','https://example.invalid/\nabc'])assert.equal(safeResourceTarget('https',target),'',target);
 for(const target of ['../private','maker//file','maker/./file','https://example.invalid'])assert.equal(safeResourceTarget('catalog_ref',target),'');
});
test('private per-company unique target/edition, stale and cross-company update rejected, archived metadata retained',async t=>{
 const {a,one,two}=fixture(t);
 const pair=await Promise.all([post(one,record()),post(two,record('a',{title:'Different title'}),user('procurement','second'))]);
 assert.deepEqual(pair.map(x=>x.status).sort(),[201,409]);
 const data=await Promise.all(pair.map(x=>x.json())),id=data.find(x=>x.id).id;
 assert.equal(data.find(x=>x.code).existingId,id);
 assert.equal((await post(one,record('b'))).status,201);
 assert.equal((await post(one,record('a',{edition:'2027'}))).status,201);
 assert.equal((await post(one,record('a',{id,version:1,title:'Updated',status:'archived'}))).status,200);
 assert.equal((await post(two,record('a',{id,version:1,title:'Stale'}))).status,409);
 assert.equal((await post(two,record('b',{id,version:2,title:'Wrong company'}))).status,409);
 assert.equal((await post(one,record('a',{title:'Same archived'}))).status,409);
 assert.equal((await post(one,record('a'),user(),'https://example.test','b')).status,400);
 assert.equal((await get(one,'missing')).status,404);
 const r=await get(one,'a',user('project_manager'));assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');
 const list=(await r.json()).items;assert.equal(list.length,2);assert.ok(list.every(x=>x.company_id==='a'));assert.equal(list.find(x=>x.id===id).status,'archived');assert.equal(list.find(x=>x.id===id).title,'Updated');assert.ok(!('created_by' in list[0]));
 assert.equal((await get(one,'b')).status,200);
 assert.equal(a.prepare('SELECT count(*) n FROM suppliers').get().n,0);
 assert.equal(a.prepare('PRAGMA foreign_key_check').all().length,0);
 assert.throws(()=>a.prepare('DELETE FROM supplier_directory_companies WHERE id=?').run('a'),/FOREIGN KEY/);
});
test('schema and server reject malformed data; reference metadata only',async t=>{
 const {one}=fixture(t);
 for(const extra of [{target:'javascript:alert(1)'},{status:'approved'},{source:'unknown'},{title:''},{target_kind:'catalog_ref',target:'../test'},{edition:'x'.repeat(121)}])assert.equal((await post(one,record('a',extra))).status,400);
 assert.equal((await post(one,record('a',{target_kind:'catalog_ref',target:'maker/2026'}))).status,201);
});

test('truly concurrent inserts cannot create the same resource twice',async t=>{
 const {a,path}=fixture(t),barrier=new SharedArrayBuffer(4);
 const source=`
 const {parentPort,workerData}=require('node:worker_threads'),{DatabaseSync}=require('node:sqlite');
 const db=new DatabaseSync(workerData.path);db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 const signal=new Int32Array(workerData.barrier);Atomics.add(signal,0,1);Atomics.notify(signal,0);
 while(Atomics.load(signal,0)<2)Atomics.wait(signal,0,1,5000);
 try{db.prepare("INSERT INTO supplier_directory_resources(id,company_id,kind,title,target_kind,target,edition,edition_key,source,status,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(workerData.id,'a','catalog','Parallel','https','https://example.invalid/parallel','','','manual','active','a','a');parentPort.postMessage('created')}catch(e){parentPort.postMessage(String(e).includes('UNIQUE constraint failed')?'duplicate':String(e))}finally{db.close()}
 `;
 const launch=id=>new Promise((resolve,reject)=>{const w=new Worker(source,{eval:true,workerData:{id,path,barrier}});w.once('message',resolve);w.once('error',reject)});
 assert.deepEqual((await Promise.all([launch('p1'),launch('p2')])).sort(),['created','duplicate']);
 assert.equal(a.prepare('SELECT count(*) n FROM supplier_directory_resources').get().n,1);
});
