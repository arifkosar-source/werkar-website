import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const window={};
vm.runInNewContext(readFileSync('js/shipment-board.js','utf8'),{window});
const {deadline,day}=window.werkarTracking;
test('Vancouver date rolls over at local midnight',()=>{
 assert.equal(day(new Date('2026-07-12T06:59:59Z')),'2026-07-11');
 assert.equal(day(new Date('2026-07-12T07:00:00Z')),'2026-07-12');
});
test('schedule follows the next milestone and excludes completed shipments',()=>{
 const today='2026-12-12';
 const row={planned_departure:'2026-12-09',planned_arrival:'2026-12-19'};
 assert.equal(deadline({...row,status:'production'},today).days,-3);
 assert.equal(deadline({...row,status:'dispatched'},today).group,13);
 assert.equal(deadline({...row,status:'customs'},'2026-12-19').group,12);
 assert.equal(deadline({status:'customs'},today).group,15);
 for(const planned_arrival of ['unknown','2026-02-30','2026-1-5'])
   assert.equal(deadline({status:'customs',planned_arrival},today).group,15);
 for(const status of ['delivered','closed','cancelled'])assert.equal(deadline({...row,status},today).group,16);
});
import {logisticsApi} from '../worker/logistics-api.js';
import {purchaseApi} from '../worker/purchase-api.js';
test('shipment and order list include project id without quote pricing',async t=>{
 const {DatabaseSync}=await import('node:sqlite').catch(()=>({}));
 if(!DatabaseSync)return t.skip('Node SQLite required');
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE shipments(id,purchase_order_id,created_at);
 CREATE TABLE purchase_orders(id,quotation_id,created_at);
 CREATE TABLE quotations(id,project_id,currency);
 INSERT INTO quotations VALUES('q','a','CAD');
 INSERT INTO purchase_orders VALUES('o','q','2026-01-01');
 INSERT INTO shipments VALUES('s','o','2026-01-02');`);
 const env={DB:{prepare:sql=>({all:()=>({results:db.prepare(sql).all()})})}};
 for(const [name,fn] of [['shipments',logisticsApi],['purchase_orders',purchaseApi]]){
   const response=await fn(new Request('https://example.test/api/admin/'+name),env,'test');
   const {items}=await response.json();
   assert.equal(items[0].project_id,'a');
   assert.equal(items[0].currency,undefined);
 }
 db.close();
});
