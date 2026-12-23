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

test('upgrade from the staging baseline preserves the ledger and refuses gaps and reordering',t=>{
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec('PRAGMA foreign_keys=ON; CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY,name TEXT UNIQUE)');
 const files=readdirSync('database').filter(n=>n.endsWith('.sql')).sort();
 const inspect=()=>inspectRemote('database',sql=>db.prepare(sql).all());
 function migrate(name){
  db.exec(readFileSync('database/'+name,'utf8'));
  db.prepare('INSERT INTO d1_migrations(name) VALUES (?)').run(name);
 }
 files.slice(0,15).forEach(migrate);
 const baseline=db.prepare('SELECT * FROM d1_migrations ORDER BY id').all();
 const pending=inspect();
 assert.deepEqual(pending,files.slice(15));
 for(const change of ['DELETE FROM d1_migrations WHERE id=4','UPDATE d1_migrations SET id=99 WHERE id=3']){
  db.exec('SAVEPOINT probe; '+change);
  assert.throws(inspect,/gaps, duplicates or out-of-order/);
  db.exec('ROLLBACK TO probe; RELEASE probe');
 }
 pending.forEach(migrate);
 assert.deepEqual(inspect(),[]);
 assert.deepEqual(db.prepare('SELECT * FROM d1_migrations WHERE id<=15 ORDER BY id').all(),baseline);
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('staging upgrade preserves existing quote and resumes at each checkpoint',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  db.exec('PRAGMA foreign_keys=ON; CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY,name TEXT UNIQUE)');
  const files=readdirSync('database').filter(n=>n.endsWith('.sql')).sort();
  const apply=file=>{
   db.exec(readFileSync('database/'+file,'utf8'));
   db.prepare('INSERT INTO d1_migrations(name) VALUES (?)').run(file);
  };
  files.slice(0,15).forEach(apply);
  db.exec(`
   INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible)
    VALUES('p','TEST','Demo','TR','Ankara','other','EUR','Test');
   INSERT INTO suppliers(id,name,country_code,city,status) VALUES('s','Demo','TR','Ankara','approved');
   INSERT INTO products(id,sku,name,category) VALUES('i','A','Door','Demo');
   INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place)
    VALUES('q','p','s','T','2026-01-01','EUR','EXW','Ankara');
   INSERT INTO quotation_lines VALUES('l','q','i','3','pcs','17.50','historical');
  `);
  const snapshot=()=>['projects','suppliers','products','quotations','quotation_lines'].map(t=>db.prepare('SELECT * FROM '+t).get());
  const before=snapshot();
  for(let i=15;i<=files.length;i++){
   assert.deepEqual(inspectRemote('database',sql=>db.prepare(sql).all()),files.slice(i));
   assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
   snapshot().forEach((row,j)=>{
    for(const [key,value] of Object.entries(before[j])) assert.equal(row[key],value,key);
   });
   if(i<files.length)apply(files[i]);
  }
  assert.equal(snapshot()[4].variant_id,null);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 } finally {db.close()}
});

test('approved staging candidate upgrades exact 0024 ledger through immutable 0025–0028 copies without data loss',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON; CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY,name TEXT UNIQUE)');
  const files=readdirSync('database').filter(n=>n.endsWith('.sql')).sort();
  const expected=['0025_supplier_contact_directory.sql','0026_field_survey_revisions.sql','0027_field_rfq_snapshots.sql','0028_supplier_directory_resources.sql'];
  assert.deepEqual(files.slice(24),expected);
  const apply=file=>{db.exec(readFileSync('database/'+file,'utf8'));db.prepare('INSERT INTO d1_migrations(name) VALUES (?)').run(file)};
  files.slice(0,24).forEach(apply);
  db.prepare('INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible) VALUES(?,?,?,?,?,?,?,?)').run('synthetic','SYNTHETIC','Example','CA','Vancouver','other','CAD','Example');
  const before=db.prepare('SELECT * FROM projects').get(),ledger=db.prepare('SELECT * FROM d1_migrations ORDER BY id').all();
  const query=sql=>db.prepare(sql).all();
  assert.deepEqual(inspectRemote('database',query),expected);
  for(const [i,file] of expected.entries()){
   assert.equal(readFileSync('database/'+file,'utf8'),readFileSync('docs/product-supply/pending-migrations/'+file,'utf8'));
   apply(file);assert.deepEqual(inspectRemote('database',query),expected.slice(i+1));assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  }
  assert.deepEqual(db.prepare('SELECT * FROM projects').get(),before);
  assert.deepEqual(db.prepare('SELECT * FROM d1_migrations WHERE id<=24 ORDER BY id').all(),ledger);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 }finally{db.close()}
});
