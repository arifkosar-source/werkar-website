import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {projectApi} from '../worker/project-api.js';

const id='synthetic-project';
const endpoint='https://unit.test/api/admin/projects/'+id;
const request=(body)=>new Request(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});

// Model the D1 batch transaction with the actual migration schema, using only
// an in-memory database. A controlled competing request commits after the
// losing request reads its snapshot and before the losing batch begins.
function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec('PRAGMA foreign_keys=ON');
 const migrations=new URL('../database/',import.meta.url);
 for(const file of readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,migrations),'utf8'));
 const insert=db.prepare('INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status,version) VALUES(?,?,?,?,?,?,?,?,?,?)');
 insert.run(id,'DEMO-1','Original synthetic project','CA','Sample','commercial','CAD','Example','active',2);
 insert.run('unrelated-project','DEMO-2','Untouched synthetic project','CA','Sample','commercial','CAD','Example','active',7);
 let beforeBatch=null;
 const D1={prepare(sql){return {bind(...args){return {sql,args,first:async()=>db.prepare(sql).get(...args)}}}},
  async batch(statements){
   if(beforeBatch){const competing=beforeBatch;beforeBatch=null;await competing()}
   db.exec('BEGIN');
   try{const result=statements.map(({sql,args})=>({meta:db.prepare(sql).run(...args)}));db.exec('COMMIT');return result}
   catch(e){db.exec('ROLLBACK');throw e}
  }};
 const call=(body,actor='test-actor')=>projectApi(request(body),{DB:D1},actor);
 const snapshot=()=>({projects:db.prepare('SELECT * FROM projects ORDER BY id').all(),states:db.prepare('SELECT * FROM project_lifecycle_state ORDER BY project_id').all(),events:db.prepare('SELECT * FROM project_change_events ORDER BY project_id,created_at,id').all()});
 const main=()=>db.prepare('SELECT * FROM projects WHERE id=?').get(id);
 const lifecycle=()=>db.prepare('SELECT * FROM project_lifecycle_state WHERE project_id=?').get(id);
 const audit=()=>db.prepare('SELECT * FROM project_change_events WHERE project_id=?').all(id);
 return {db,call,snapshot,main,lifecycle,audit,competeOnce(fn){beforeBatch=fn}};
}

async function assertRace(t,winner,loser,checkWinner){
 const f=fixture(t);let winnerState;
 f.competeOnce(async()=>{
  const response=await f.call(winner,'winning-actor');assert.equal(response.status,200);
  assert.equal((await response.json()).version,3);
  winnerState=f.snapshot();
 });
 const response=await f.call(loser,'losing-actor');
 assert.equal(response.status,409);assert.match((await response.json()).error,/Project changed/);
 // A 409 must not alter any row, version, timestamps, prior state or audit.
 assert.deepEqual(f.snapshot(),winnerState);
 assert.equal(f.main().version,3);
 assert.equal(f.audit().length,1);assert.equal(f.audit()[0].actor_id,'winning-actor');
 assert.equal(f.db.prepare('SELECT version FROM projects WHERE id=?').get('unrelated-project').version,7);
 checkWinner(f);
}

test('stale archive after winning edit returns 409 without creating state or audit',async t=>{
 await assertRace(t,{action:'update',reason:'Winner renamed',name:'Winning name'},{action:'archive',reason:'Stale archive'},f=>{
  assert.equal(f.main().name,'Winning name');assert.equal(f.lifecycle(),undefined);assert.equal(f.audit()[0].action,'updated');
 });
});
test('stale cancel after winning archive does not overwrite the archive or restore point',async t=>{
 await assertRace(t,{action:'archive',reason:'Winner archived'},{action:'cancel',reason:'Stale cancellation'},f=>{
  assert.equal(f.lifecycle().status,'archived');assert.equal(f.lifecycle().previous_status,'active');assert.equal(f.audit()[0].action,'archived');
 });
});
test('stale edit after winning deactivate cannot alter name or manufacture an audit row',async t=>{
 await assertRace(t,{action:'deactivate',reason:'Winner deactivated'},{action:'update',reason:'Stale edit',name:'Losing name'},f=>{
  assert.equal(f.main().name,'Original synthetic project');assert.equal(f.lifecycle().status,'inactive');assert.equal(f.audit()[0].action,'deactivated');
 });
});
test('fresh archive and restore retain reversible status, version and audit',async t=>{
 const f=fixture(t);
 const archived=await f.call({action:'archive',reason:'Test archive'});assert.equal(archived.status,200);
 assert.deepEqual(await archived.json(),{id,status:'archived',version:3});
 assert.equal(f.lifecycle().status,'archived');assert.equal(f.lifecycle().previous_status,'active');
 const restored=await f.call({action:'restore',reason:'Test restore'});assert.equal(restored.status,200);
 assert.deepEqual(await restored.json(),{id,status:'active',version:4});
 assert.equal(f.lifecycle().status,'active');assert.equal(f.lifecycle().previous_status,'active');
 const events=f.audit();assert.equal(events.length,2);
 assert.equal(JSON.parse(events.find(e=>e.action==='archived').new_values_json).status,'archived');
 assert.equal(JSON.parse(events.find(e=>e.action==='restored').old_values_json).status,'archived');
});
test('failed unique-code update rolls back its reserved audit event as well',async t=>{
 const f=fixture(t),before=f.snapshot();
 await assert.rejects(f.call({action:'update',reason:'Duplicate code',code:'DEMO-2'}),/UNIQUE constraint failed/);
 assert.deepEqual(f.snapshot(),before);assert.equal(f.audit().length,0);
});
test('failed lifecycle write rolls back version reservation and audit event',async t=>{
 const f=fixture(t),before=f.snapshot();
 f.db.exec("CREATE TRIGGER fixture_fail_lifecycle BEFORE INSERT ON project_lifecycle_state BEGIN SELECT RAISE(ABORT,'fixture abort'); END");
 await assert.rejects(f.call({action:'archive',reason:'Simulated write error'}),/fixture abort/);
 assert.deepEqual(f.snapshot(),before);
});
