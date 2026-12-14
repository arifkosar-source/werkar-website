import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {dashboardApi} from '../worker/dashboard-api.js';
const window={};
vm.runInNewContext(readFileSync('js/project-results.js','utf8'),{window});
const {results,score}=window.werkarResults;
test('sales scenario separates estimates and actuals and does not assume missing rates',()=>{
 const report={missing:[],rows:[{estimatedCount:1,actualCount:1,estimated:'70',actual:'110.005'},{estimatedCount:1,actualCount:0,estimated:'5',actual:'0'}]};
 const [plan,actual]=results(report,'100');
 assert.equal(plan.margin,'25.00%');
 assert.equal(actual.difference,'-10.01');
 assert.equal(actual.margin,'-10.01%');
 assert.equal(results(report,'0')[0].margin,'—');
 assert.equal(results(report,'')[0].difference,'—');
 assert.equal(results({...report,missing:['x']},'100'),null);
 assert.equal(results({rows:[],missing:[]},'100')[1],null);
 assert.throws(()=>results(report,'-1'));
});
test('dispatch ratio excludes cancelled, missing plans, and unshipped orders',async t=>{
 const {DatabaseSync}=await import('node:sqlite').catch(()=>({}));
 if(!DatabaseSync)return t.skip('Node SQLite required');
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE suppliers(id,name,country_code);
 CREATE TABLE projects(id,code,name,status);
 CREATE TABLE quotations(id,supplier_id,project_id,valid_until,status);
 CREATE TABLE purchase_orders(id,quotation_id,status);
 CREATE TABLE shipments(id,purchase_order_id,planned_departure,planned_arrival,status);
 CREATE TABLE shipment_events(shipment_id,event_type,event_date);
 CREATE TABLE shipment_documents(status);
 INSERT INTO suppliers VALUES('s','A','TR'),('t','B','CA');
 INSERT INTO quotations VALUES('q','s','p',NULL,'accepted');
 INSERT INTO purchase_orders VALUES('o','q','issued');
 INSERT INTO shipments VALUES('1','o','2020-01-01',NULL,'dispatched'),('2','o','2020-01-01',NULL,'delivered'),('3','o','2020-01-01',NULL,'production'),('4','o','2020-01-01',NULL,'cancelled'),('5','o',NULL,NULL,'dispatched');
 INSERT INTO shipment_events VALUES('1','dispatched','2020-01-01'),('2','dispatched','2020-01-02'),('4','dispatched','2020-01-01'),('5','dispatched','2020-01-02');`);
 const DB={prepare:sql=>db.prepare(sql),batch:q=>q.map(s=>({results:s.all()}))};
 const response=await dashboardApi(new Request('https://example.test/dashboard?view=performance'),{DB},'test');
 const {suppliers}=await response.json();
 assert.equal(score(suppliers[0]),'1/2 (50.0%)');
 assert.equal(suppliers[0].overdue_departures,1);
 assert.equal(score(suppliers[1]),'—');
 db.close();
});
test('10% sales target is separate from realized margin',()=>{
 const [plan,actual]=results({missing:[],rows:[{estimatedCount:1,actualCount:1,estimated:'900',actual:'950'}]},'1000');
 assert.equal(plan.target,'1000.00');
 assert.equal(actual.target,'1055.56');
 assert.equal(actual.margin,'5.00%');
});

test('sales field accepts fractions entered without a leading zero',()=>{
 const element=()=>({
   value:'',
   children:[],
   append(child){this.children.push(child)},
   replaceChildren(){this.children=[]},
   setAttribute(){},
   style:{}
 });
 const browser={};
 vm.runInNewContext(readFileSync('js/project-results.js','utf8'),{
   window:browser,document:{createElement:element}
 });
 const root=element();
 browser.werkarResults.mount(root,{
   currency:'CAD',missing:[],rows:[{estimatedCount:1,estimated:'0.25'}]
 },'tr');
 const input=root.children[1].children[0];
 const cards=root.children[3];
 for(const value of [',50','.50']){
   input.value=value;
   input.oninput();
   assert.equal(cards.children[0].children.at(-1).textContent,'Marj · 50.00%');
 }
 input.value=',';
 input.oninput();
 assert.equal(cards.children[0].textContent,'Geçerli bir satış tutarı girin.');
});
