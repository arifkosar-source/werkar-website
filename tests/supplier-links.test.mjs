import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const src=readFileSync('js/management.js','utf8');
const links=Function(src.slice(src.indexOf('function supplierLinks('),src.indexOf('function supplierDetails('))+';return supplierLinks')();
const group=(...urls)=>links(urls.map((catalogue_url,id)=>({id,name:'Sample',catalogue_url})),new Set([0,1,2]));
test('company homepage stays separate from digital catalogue',()=>{
 const home='https://www.enderpen.com.tr/';
 const {catalogues,websites}=group(home,home);
 assert.deepEqual(websites,[[home,'www.enderpen.com.tr']]);
 assert.equal(catalogues.length,1);
 assert.ok(existsSync(new URL(catalogues[0][0]).pathname.replace('/werkar-website/','')));
 assert.match(catalogues[0][1],/Enderpen 2027/);
});
test('filters by supplier and rejects unsafe URLs',()=>{
 const pdf='https://example.org/x.PDF?v=2';
 assert.deepEqual(group(pdf,'javascript:void(0)','https://user@example.org/','https://example.org/other.pdf'),{catalogues:[[pdf,'Sample · PDF']],websites:[]});
 assert.equal(group('https://enderpen.com.tr.example.org/').catalogues.length,0);
});

test('keeps distinct product PDFs and does not repeat a shared catalogue',()=>{
 const shared='https://example.org/shared.pdf';
 const technical='https://example.org/window-spec.pdf';
 const products=[
  {id:1,name:'Door',catalogue_url:shared},
  {id:2,name:'Window',catalogue_url:shared},
  {id:3,name:'Window technical sheet',catalogue_url:technical},
  {id:4,name:'Other supplier',catalogue_url:'https://example.org/other.pdf'}
 ];
 assert.deepEqual(links(products,new Set([1,2,3])),{
  catalogues:[[shared,'Door · PDF'],[technical,'Window technical sheet · PDF']],
  websites:[]
 });
});
