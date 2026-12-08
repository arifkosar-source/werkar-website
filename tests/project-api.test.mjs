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
