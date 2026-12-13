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
