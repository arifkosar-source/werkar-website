import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {inspectRemote} from '../worker/schema-audit.mjs';
import {readdirSync,readFileSync} from 'node:fs';

test('read-only audit recognizes missing, already installed, legacy and inconsistent migrations',()=>{
 const db=new DatabaseSync(':memory:');
 const files=readdirSync('database').filter(n=>n.endsWith('.sql')).sort();
 const inspect=()=>inspectRemote('database',sql=>db.prepare(sql).all());
 assert.deepEqual(inspect(),files);
 db.exec('CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY,name TEXT UNIQUE)');
 for(const file of files){
   db.exec(readFileSync('database/'+file,'utf8'));
   db.prepare('INSERT INTO d1_migrations(name) VALUES (?)').run(file);
 }
 assert.deepEqual(inspect(),[]);
 db.exec("UPDATE d1_migrations SET name='0018_project_lifecycle.sql' WHERE name='0021_project_lifecycle.sql'");
 assert.throws(inspect,/unknown migration/);
 db.exec("UPDATE d1_migrations SET name='0021_project_lifecycle.sql' WHERE name='0018_project_lifecycle.sql'");
 db.exec('DROP TRIGGER purchase_order_active_project');
 assert.throws(inspect,/missing purchase_order_active_project/);
 db.exec('CREATE VIEW purchase_order_active_project AS SELECT 1');
 assert.throws(inspect,/expected trigger purchase_order_active_project/);
 db.close();
});

test('deployment refuses pending or unreadable history without invoking any write',async()=>{
 const {ensureReady}=await import('../worker/schema-audit.mjs');
 const run=args=>{
   assert.equal(args[1],'execute');
   assert.match(args.at(-1),/^SELECT name,type FROM sqlite_master/);
   return JSON.stringify([{success:true,results:[]}]);
 };
 assert.throws(()=>ensureReady('database','example',run),/Pending D1/);
 assert.throws(()=>ensureReady('database','example',()=> '[{"success":false}]'),/Invalid D1/);
});

test('read-only audit rejects a migration ledger with the wrong object type',()=>{
 assert.throws(()=>inspectRemote('database',sql=>{
   assert.match(sql,/sqlite_master/);
   return [{name:'d1_migrations',type:'view'}];
 }),/migration ledger is not a table/);
});
