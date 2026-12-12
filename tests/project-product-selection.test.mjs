import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../js/management.js',import.meta.url),'utf8');
const section=(start,end)=>source.slice(source.indexOf('function '+start+'('),source.indexOf('function '+end+'('));
function select(id){
  return {form:{id}, dataset:{source:'products'},value:'',
    replaceChildren(){this.ids=[]},add(option){this.ids.push(option.id)},dispatchEvent(){}};
}
test('assignment offers unlinked products and quotations retain linked products only',()=>{
  const add=select('project_products-form'), quote=select('quotation_lines-form');
  const records={products:[{id:'a'},{id:'b'}],project_products:[]};
  let project={id:'first'};
  const context={records,activeProject:()=>project,document:{querySelectorAll:()=>[add,quote]},
    Option:class{constructor(label,id){this.id=id}},Event:class{}};
  vm.runInNewContext(section('projectRows','renderProjectLists')+section('syncProjectOptions','selectActiveProject'),context);
  context.syncProjectOptions();
  assert.deepEqual(add.ids,['a','b']);
  assert.deepEqual(quote.ids,[]);
  add.value='a';
  records.project_products.push({project_id:'first',product_id:'a'},{project_id:'second',product_id:'b'});
  context.syncProjectOptions();
  assert.equal(add.value,'');
  assert.deepEqual(add.ids,['b']);
  assert.deepEqual(quote.ids,['a']);
  project={id:'second'};
  context.syncProjectOptions();
  assert.deepEqual(add.ids,['a']);
  assert.deepEqual(quote.ids,['b']);
  project=null;
  context.syncProjectOptions();
  assert.deepEqual(add.ids,['a','b']);
});
