import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const input=readFileSync(new URL('../js/project-catalog-data.js',import.meta.url),'utf8');
const products=JSON.parse(input.slice(input.indexOf('['),input.lastIndexOf(']')+1));
test('93 existing product images and exact unique SKU remain; technical references same catalogue',()=>{
 assert.equal(products.length,93);assert.equal(new Set(products.map(p=>p.sku)).size,93);
 for(const p of products){assert.ok(existsSync(new URL('../images/project-catalog/'+p.id+'.jpg',import.meta.url)));assert.match(p.source,/^https:\/\/arifkosar-source\.github\.io\/werkar-website\/catalogs\//);if(p.technicalPage){assert.ok(p.extra.startsWith(p.source.slice(0,p.source.lastIndexOf('/')+1)));assert.ok(p.extra.includes('/'+p.technicalPage+'.'));}}
});
test('only catalogue-verified physical measures, no compliance certification inference',()=>{
 const byId=Object.fromEntries(products.map(p=>[p.id,p]));assert.equal(byId['peksan-22'].series,'Lake');assert.equal(byId['peksan-22'].specs,undefined);
 assert.equal(byId['catalog-84'].specs.maxHeight,'4000 mm');assert.equal(byId['catalog-84'].specs.maxWeight,'700 kg');assert.equal(byId['catalog-84'].technicalPage,44);
 assert.equal(byId['catalog-69'].catalogueConflict,true);assert.equal(byId['catalog-69'].specs,undefined);
 assert.equal(products.filter(p=>p.catalogueFeatureSet==='kent-urban-weather').length,7);
 assert.equal(products.filter(p=>p.representativeImage).length,5);
 assert.equal(products.filter(p=>p.specs).length,30);
 assert.equal(products.filter(p=>p.brand==='KLEIDCO'&&p.extra).length,26);
 for(const p of products)assert.ok(!Object.keys(p.specs||{}).some(k=>/cert|compliance|NAFS|CSA/i.test(k)));
});
