import test from 'node:test';
import assert from 'node:assert/strict';
import { projectApi } from '../worker/project-api.js';
const url='https://example.com/api/admin/projects';
const req=(body)=>new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const valid={code:'TEST-001',name:'Test project',country_code:'CA',city:'Vancouver',project_type:'residential',base_currency:'CAD',responsible:'Test'};
test('reject unauthenticated',async()=>assert.equal((await projectApi(new Request(url),{},null)).status,401));
test('reject missing database',async()=>assert.equal((await projectApi(new Request(url),{},'test')).status,503));
test('reject missing fields',async()=>assert.equal((await projectApi(req({}),{DB:{}},'test')).status,400));
test('reject invalid country',async()=>assert.equal((await projectApi(req({...valid,country_code:'Canada'}),{DB:{}},'test')).status,400));
test('create with audit in one batch',async()=>{let batch;const DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>{batch=rows}};const r=await projectApi(req(valid),{DB},'test');assert.equal(r.status,201);assert.equal(batch.length,2);assert.equal(batch[0].args[0],batch[1].args[1]);assert.equal(batch[1].args[2],'test')});
test('duplicate project code',async()=>{const DB={prepare:()=>({bind:()=>({})}),batch:async()=>{throw Error('UNIQUE constraint failed: projects.code')}};assert.equal((await projectApi(req(valid),{DB},'test')).status,409)});

test('detailed project classification remains compatible with the legacy project family', async () => {
  let batch;
  const DB = { prepare: sql => ({ bind: (...args) => ({ sql, args }) }), batch: async rows => { batch = rows; } };
  const details = { project_classification: 'residential_multi_unit' };
  assert.equal((await projectApi(req({ ...valid, ...details }), { DB }, 'test')).status, 201);
  assert.equal(batch[0].args[5], 'residential');
  assert.deepEqual(JSON.parse(batch[1].args[4]), details);
  assert.equal((await projectApi(req({ ...valid, ...details, project_type: 'other' }), { DB }, 'test')).status, 400);
});

test('panel creates distinct project IDs and codes and stores a separate owner reference',async()=>{
 const DB={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async rows=>{batches.push(rows)}};
 const batches=[];
 const {code,...data}=valid;
 const first=await (await projectApi(req({...data,owner_reference:" CLIENT-01 "}),{DB},'test')).json();
 const second=await (await projectApi(req(data),{DB},'test')).json();
 assert.match(first.code,/^WRK-[0-9A-F]{32}$/);
 assert.notEqual(first.id,second.id);
 assert.notEqual(first.code,second.code);
 assert.equal(batches[0][0].args[1],first.code);
 assert.equal(JSON.parse(batches[0][1].args[4]).owner_reference,"CLIENT-01");
});

test('project update uses a version guard and keeps the generated code out of the update',async()=>{
 const batches=[];
 let changes=1;
 const DB={
  prepare:sql=>({bind:(...args)=>({sql,args})}),
  batch:async statements=>{batches.push(statements);return [{meta:{changes}},{meta:{changes}}];}
 };
 const fields={...valid,id:"pilot",version:2,owner_reference:"BUYER-1",certificate_group:"openings",
  certificate_requirements:[{name:"NAFS"}]};
 const saved=await projectApi(req(fields),{DB},"operator");
 assert.deepEqual(await saved.json(),{id:"pilot",version:3});
 const [event,update]=batches[0];
 assert.equal(JSON.parse(event.args[2]).kind,"project_profile");
 assert.deepEqual(event.args.slice(-2),["pilot",2]);
 assert.deepEqual(update.args.slice(-3),["pilot",2,event.args[0]]);
 assert.doesNotMatch(update.sql,/SET code/);
 changes=0;
 assert.equal((await projectApi(req(fields),{DB},"operator")).status,409);
 assert.equal((await projectApi(req({...fields,version:0}),{DB},"operator")).status,400);
});
