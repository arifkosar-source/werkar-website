import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {catalogueApi} from '../worker/catalogue-api.js';

test('editorial versions require administrator, trusted origin, safe path and fresh revision',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync('database/0023_catalogue_revisions.sql','utf8'));
 const db={prepare(q){
  const stmt=sql.prepare(q);
  return {all:()=>({results:stmt.all()}),bind:(...args)=>({first:()=>stmt.get(...args)})};
 }};
 const send=(body,role='administrator',origin='https://example.test')=>catalogueApi(
  new Request('https://example.test/api/admin/catalogues',body?{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}:{}),
  db,{roles:[role],id:'admin'},(row,status=200)=>({row,status}));
 const draft={slug:'test',revision:0,title:'Initial',path:'catalogs/test/a.pdf',state:'draft'};
 assert.equal((await send(null,'auditor')).status,403);
 assert.equal((await send(draft,'administrator','https://other.test')).status,403);
 assert.equal((await send({...draft,path:'catalogs/../test.pdf'})).status,400);
 for(const revision of [undefined,-1,'0',0.5,Number.MAX_SAFE_INTEGER+1]){
  assert.equal((await send({...draft,revision})).status,400);
 }
 assert.equal((await send({...draft,state:'published'})).status,400);
 assert.equal((await send(draft)).status,201);
 assert.equal((await send(draft)).status,409);
 assert.equal((await send({...draft,revision:1,state:'approved',title:'tampered'})).status,201);
 assert.equal((await send({...draft,revision:2,state:'withdrawn'})).status,201);
 const {items}=(await send()).row;
 assert.deepEqual(items.map(i=>i.state),['withdrawn','approved','draft']);
 assert.equal(items[1].title,'Initial');
 assert.equal(items[1].actor,undefined);
});
