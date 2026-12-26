import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardApi} from '../worker/dashboard-api.js';
import {fxApi} from '../worker/fx-api.js';
const entry={id:'e',currency:'CAD',amount_decimal:'10.00',cost_basis:'actual',cost_type:'product'};
const makeDB=()=>({prepare(sql){return {sql,args:[],bind(...args){this.args=args;return this}}},batch:async statements=>{
 const cost=statements.find(s=>s.sql.includes('SELECT e.* FROM cost_entries'));
 const rates=statements.find(s=>s.sql.includes('SELECT c.cost_id'));
 assert.match(cost.sql,/e.transaction_date>=\? AND e.transaction_date<=\?/);assert.match(rates.sql,/e.transaction_date>=\? AND e.transaction_date<=\?/);
 assert.deepEqual(cost.args.slice(-2),['2026-01-01','2026-01-31']);assert.deepEqual(rates.args.slice(-2),['2026-01-01','2026-01-31']);
 return statements.map(s=>({results:s===cost?[entry]:s===rates?[]:[{id:'p'}]}));
}});
test('both report APIs bind transaction date range to rows and conversions, preserving scope and explicit missing evidence',async()=>{
 const query='&from=2026-01-01&to=2026-01-31';
 for(const [fn,url,scope] of [[dashboardApi,'dashboard?view=finance&currency=CAD','all projects'],[fxApi,'cost_report?project_id=p&currency=CAD','project']]){
  const r=await fn(new Request('https://example.test/api/admin/'+url+query),{DB:makeDB()},'admin');
  assert.equal(r.status,200);const b=await r.json();assert.equal(b.scope,scope);assert.equal(b.from,'2026-01-01');assert.equal(b.to,'2026-01-31');assert.equal(b.rows[0].actual,'10.00');assert.equal(b.complete,false);
 }
});
test('reversed or invalid date is rejected before querying',async()=>{
 const DB={prepare(){throw Error('Must not query')}};
 for(const [fn,url] of [[dashboardApi,'dashboard?view=finance&currency=CAD'],[fxApi,'cost_report?project_id=p&currency=CAD']]){
  for(const range of ['from=2026-02-30','from=2026-05-01&to=2026-04-01','from=2026%27'])assert.equal((await fn(new Request('https://example.test/api/admin/'+url+'&'+range),{DB},'admin')).status,400);
 }
});
