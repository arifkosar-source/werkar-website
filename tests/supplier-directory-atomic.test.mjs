import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Worker} from 'node:worker_threads';
import {supplierDirectoryApi} from '../worker/supplier-directory-api.js';
const url='https://example.test/api/admin/supplier_directory';
const user=id=>({id,roles:['administrator'],status:'active'});
const env=db=>({DB:{prepare(sql){const stmt=db.prepare(sql);const prepared=(args=[])=>({first:async()=>stmt.get(...args)||null,all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:stmt.run(...args)})});return {...prepared(),bind:(...args)=>prepared(args)}},batch:async queries=>Promise.all(queries.map(q=>q.all()))}});
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'werkar-directory-atomic-')),path=join(dir,'db.sqlite');
 const a=new DatabaseSync(path),b=new DatabaseSync(path);for(const d of [a,b])d.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 const base=new URL('../database/',import.meta.url);for(const f of readdirSync(base).filter(x=>x.endsWith('.sql')).sort())a.exec(readFileSync(new URL(f,base),'utf8'));
 if(!existsSync(new URL('../database/0025_supplier_contact_directory.sql',import.meta.url)))a.exec(readFileSync(new URL('../docs/product-supply/pending-migrations/0025_supplier_contact_directory.sql',import.meta.url),'utf8'));
 t.after(()=>{a.close();b.close();rmSync(dir,{recursive:true,force:true})});
 return {a,b,path,one:env(a),two:env(b)};
}
const post=(e,body,u=user('one'),origin='https://example.test')=>supplierDirectoryApi(new Request(url,{method:'POST',headers:{origin},body:JSON.stringify(body)}),e,u);
const firm=name=>({kind:'company',name,status:'prospect'});
const person=(company_id,first_name,last_name,extra={})=>({kind:'contact',company_id,first_name,last_name,status:'active',...extra});
test('two independent connections, same firm and same person produce single record and private 409 reference',async t=>{
 const {a,one,two}=fixture(t);
 const results=await Promise.all([post(one,firm('Example  Company')),post(two,firm('  EXAMPLE Company  '),user('two'))]);
 assert.deepEqual(results.map(x=>x.status).sort(),[201,409]);
 const data=await Promise.all(results.map(x=>x.json()));const created=data.find(x=>x.id),collision=data.find(x=>x.code);
 assert.equal(collision.existingId,created.id);assert.equal(collision.code,'directory-company-duplicate');
 const company=created.id;
 const contacts=await Promise.all([post(one,person(company,'Arif','Koşar',{mobile:'+90 532 123 45 67',email:'arif@example.invalid'})),post(two,person(company,'ARİF','KOŞAR',{mobile:'+905321234567',email:'ARIF@example.invalid'}),user('two'))]);
 assert.deepEqual(contacts.map(x=>x.status).sort(),[201,409]);
 const entries=await Promise.all(contacts.map(x=>x.json()));assert.equal(entries.find(x=>x.code).existingId,entries.find(x=>x.id).id);
 assert.equal(a.prepare('SELECT COUNT(*) n FROM supplier_directory_contacts').get().n,1);
 const list=await supplierDirectoryApi(new Request(url),one,user('one'));
 assert.equal(list.headers.get('cache-control'),'private, no-store');
 const payload=await list.json();assert.ok(!('name_key' in payload.contacts[0]));assert.ok(!('mobile_key' in payload.contacts[0]));
 assert.equal(payload.contacts[0].first_name,'Arif');
});
test('same corporate phone/email with different names allowed; homonym with distinct personal evidence allowed; ambiguous blocked',async t=>{
 const {a,one}=fixture(t);const company=(await (await post(one,firm('Example'))).json()).id;
 const common={phone:'+90 312 123 45 67',email:'info@example.invalid'};
 assert.equal((await post(one,person(company,'Ada','Test',common))).status,201);
 assert.equal((await post(one,person(company,'Ali','Test',common))).status,201);
 assert.equal((await post(one,person(company,'Ada','Test',{...common,email:'ada2@example.invalid',mobile:'+905321234567'}))).status,201);
 assert.equal((await post(one,person(company,'Ada','Test',{phone:'0312 1234567'}))).status,409);
 assert.equal((await post(one,person(company,'Other','Person',{mobile:'0532 123 45 67'}))).status,201);
 assert.equal(a.prepare('PRAGMA foreign_key_check').all().length,0);
});
test('updates cannot collide, unrelated edits remain allowed, role/origin restrictions precede lookup',async t=>{
 const {a,one}=fixture(t),company=(await (await post(one,firm('Example'))).json()).id;
 const original=person(company,'Ada','Test',{mobile:'+90 532 123 45 67'});
 const first=(await (await post(one,original)).json()).id;
 const secondBody=person(company,'Other','Person',{mobile:'+905321234567'});
 const second=(await (await post(one,secondBody)).json()).id;
 assert.equal((await post(one,{...secondBody,first_name:'Ada',last_name:'Test',id:second,version:1})).status,409);
 const result=await post(one,{...original,id:first,version:1,title:'Unrelated title'});assert.equal(result.status,200);
 assert.equal(a.prepare('SELECT title FROM supplier_directory_contacts WHERE id=?').get(first).title,'Unrelated title');
 assert.equal((await post(one,original,{id:'f',roles:['finance'],status:'active'})).status,403);
 assert.equal((await post(one,original,user('one'),'https://foreign.test')).status,403);
 assert.throws(()=>a.prepare('INSERT INTO supplier_directory_contacts(id,company_id,first_name,last_name,name_key,mobile_key,status) VALUES(?,?,?,?,?,?,?)').run('x',company,'Ada','Test','ada test','intl:905321234567','active'),/Directory person duplicate/);
});

test('truly parallel SQLite writer threads cannot append same identity',async t=>{
 const {a,one,path}=fixture(t),company=(await (await post(one,firm('Same'))).json()).id;
 const barrier=new SharedArrayBuffer(4);
 const source=`
 const {parentPort,workerData}=require('node:worker_threads');
 const {DatabaseSync}=require('node:sqlite');
 const db=new DatabaseSync(workerData.path);db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 const signal=new Int32Array(workerData.barrier);Atomics.add(signal,0,1);Atomics.notify(signal,0);
 while(Atomics.load(signal,0)<2)Atomics.wait(signal,0,1,5000);
 try{db.prepare('INSERT INTO supplier_directory_contacts(id,company_id,first_name,last_name,name_key,email_key,status) VALUES(?,?,?,?,?,?,?)').run(workerData.id,workerData.company,'Parallel','Person','parallel person','same@example.invalid','active');parentPort.postMessage('created')}catch(e){parentPort.postMessage(String(e).includes('Directory person duplicate')?'duplicate':String(e))}finally{db.close()}
 `;
 const launch=id=>new Promise((resolve,reject)=>{const w=new Worker(source,{eval:true,workerData:{id,path,company,barrier}});w.once('message',resolve);w.once('error',reject)});
 assert.deepEqual((await Promise.all([launch('parallel-a'),launch('parallel-b')])).sort(),['created','duplicate']);
 assert.equal(a.prepare('SELECT COUNT(*) n FROM supplier_directory_contacts').get().n,1);
});
