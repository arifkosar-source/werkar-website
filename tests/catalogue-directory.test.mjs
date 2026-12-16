import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/management.js','utf8');
const directory=Function(src.slice(src.indexOf('function catalogueDirectory('),src.indexOf('function catalogueEditor('))+';return catalogueDirectory')();
test('empty database still shows three public readers and PDFs',()=>{
 for(const lang of ['en','tr','de','fr']){
  const cards=directory({},lang);
  assert.equal(cards.length,3);
  for(const c of cards){
   assert.ok(c.reader.endsWith('index.html?lang='+lang));
   assert.ok(c.pdf.endsWith(c.slug+'.pdf'));
   assert.deepEqual(c.products,[]);
  }
 }
});
test('match trusted files, join suppliers by product and filter Turkish text',()=>{
 const {pdf,reader}=directory({},'tr')[2];
 const data={
  products:[pdf+'#page=4',reader,pdf+'.bad',pdf.replace('github.io','github.io.example'),pdf.replace('https://','https://user@')].map((catalogue_url,id)=>({id,catalogue_url,name:'Panel '+id})),
  suppliers:[{id:8,name:'İzmir Kapı'}],
  supplier_products:[{product_id:0,supplier_id:8},{product_id:0,supplier_id:8}]
 };
 const result=directory(data,'tr','izmir KAPI urban');
 assert.equal(result.length,1);
 assert.deepEqual(result[0].products,['Panel 0 · İzmir Kapı','Panel 1']);
 assert.equal(directory(data,'tr','izmir','peksan').length,0);
 assert.equal(directory(data,'en','','tali-doors').length,1);
});

test('localized catalogue readers link products only to their own catalogue',()=>{
 const readers=['index','1-index','de-index','fr-index','index-mobile'];
 for(const lang of ['en','tr','de','fr']){
  const cards=directory({},lang);
  const products=cards.flatMap(({slug,reader})=>readers.map(file=>({
   id:slug+'/'+file,
   name:slug+'/'+file,
   catalogue_url:new URL(file+'.html?lang='+lang,reader).href
  })));
  const results=directory({products},lang);
  for(const card of results){
   assert.deepEqual(card.products,readers.map(file=>card.slug+'/'+file));
  }
 }
});
