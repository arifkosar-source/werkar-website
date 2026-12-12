import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {quotationTotals} from '../worker/quotation-totals.js';
const window={};
vm.runInNewContext(readFileSync('js/order-costing.js','utf8'),{window});
const {draft,estimate}=window.werkarCosting;
const q={id:'q',project_id:'a',currency:'USD',reference:'R',status:'draft'};
const line={quotation_id:'q',product_id:'p',quantity_decimal:'2',unit_price_decimal:'100',unit:'pcs'};
test('included freight is counted once and sales margin uses the selling price',()=>{
 const totals=quotationTotals(q,[line],[
  {currency:'USD',amount_decimal:'50',included_in_price:1},
  {currency:'CAD',amount_decimal:'20',included_in_price:0}
 ]);
 assert.deepEqual([...estimate(totals.amounts,{USD:'1.35'},'10','25')],['300.00','400.00','100.00']);
 assert.deepEqual([...estimate({CAD:'1.005'}, {},'0','0')],['1.01','1.01','0.00']);
 for(const rate of ['','0','-1'])assert.throws(()=>estimate(totals.amounts,{USD:rate},'0','0'));
 for(const m of ['','-1','100','101'])assert.throws(()=>estimate({CAD:'1'}, {},'0',m));
});
test('supplier draft rejects unrelated lines, quotes unsafe cells and flags partial quantities',()=>{
 const run=l=>draft(q,{name:'=1+1'},[l],[{id:'p',sku:'P',name:'a;"b'}],[{project_id:'a',product_id:'p',quantity:2,unit:'pcs',variants:[{qty:2,width:850}]}]);
 assert.match(run(line),/width 850/);
 assert.match(run(line),/"'=1\+1"/);
 assert.match(run({...line,quantity_decimal:'1'}),/VERIFY VARIANT/);
 assert.throws(()=>run({...line,quotation_id:'b'}));
});
test('price history isolates project, supplier, currency, dates and unit',()=>{
 const old={...q,id:'old',supplier_id:'s',quote_date:'2026-01-01',status:'received',valid_until:'2026-02-01'};
 const current={...old,id:'current',quote_date:'2026-03-01'};
 const records={quotations:[old],quotation_lines:[{...line,quotation_id:'old'}]};
 const history=(changes={},unit='pcs')=>window.werkarCosting.history(records,{...current,...changes},'p',unit,'2026-03-01');
 assert.equal(history()[0].expired,true);
 for(const mismatch of [{project_id:'x'},{supplier_id:'t'},{currency:'CAD'},{quote_date:'2025-01-01'}])assert.equal(history(mismatch).length,0);
 assert.equal(history({},'box').length,0);
});
test('10% profit after freight is a share of sales and covers fractional costs',()=>{
 assert.deepEqual([...estimate({CAD:'800'}, {},'100','10')],['900.00','1000.00','100.00']);
 assert.equal(estimate({CAD:'900.001'}, {},'0','10')[1],'1000.01');
});
