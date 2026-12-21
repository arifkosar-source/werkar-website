import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/management.js','utf8');
const [directory,supplierCatalogues]=Function(src.slice(src.indexOf('function variodorCatalogues('),src.indexOf('function catalogueEditor('))+';return [catalogueDirectory,supplierManufacturerCatalogues]')();
test('empty database still shows three public readers and PDFs',()=>{
 for(const lang of ['en','tr','de','fr']){
  const cards=directory({},lang);
  assert.equal(cards.length,6);
  for(const c of cards.slice(0,3)){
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

test('three source catalogues are searchable without inferring products or local PDFs',()=>{
 for(const locale of ['tr','en','de','fr']){
  const cards=directory({},locale,'yıldız entegre');
  assert.equal(cards.length,3);
  assert.deepEqual(cards.map(c=>c.slug),['variodor-2025','variodor-mono-lake-2026','variodor-concept-2024']);
  for(const c of cards){
   const url=new URL(c.reader);
   assert.equal(url.origin,'https://www.yildizentegre.com');
   assert.equal(url.hash,'#p=1');
   assert.ok(url.searchParams.has('version'));
   assert.equal(c.pdf,undefined);
   assert.equal(c.path,undefined);
   assert.deepEqual(c.products,[]);
  }
  assert.equal(directory({},locale,'mono lake').length,1);
 }
});

test('supplier screen does not attribute VarioDor catalogues to other suppliers',()=>{
 const expected=directory({},'tr','variodor').map(c=>[c.reader,c.title]);
 for(const supplier of ['YILDIZ ENTEGRE','VarioDor','Yıldız Entegre Ağaç Sanayi ve Ticaret A.Ş.']){
  assert.deepEqual(supplierCatalogues(supplier),expected);
 }
 for(const supplier of ['PEKSAN','Yıldız Kapı','Other VarioDor supplier',''])assert.deepEqual(supplierCatalogues(supplier),[]);
});
