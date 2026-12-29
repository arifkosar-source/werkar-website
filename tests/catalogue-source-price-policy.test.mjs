import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {compilePolicy,classifyReviewedSource,priceEvidence,scanLocalImage} from '../scripts/prepare-catalogue-source-policy.mjs';
const root=process.cwd(),body=JSON.parse(readFileSync('docs/catalogue-source-price-review.json','utf8'));
const base='https://arifkosar-source.github.io/werkar-website/';
const getPolicy=source=>{const context=vm.createContext({URL,window:{}});vm.runInContext(source,context);return context.window.WKCatalogueSource};
test('all 56 existing reviewed local source dependencies match',()=>{assert.equal(Object.keys(body.entries).length,56);for(const [p,entry] of Object.entries(body.entries))assert.equal(classifyReviewedSource(root,entry),'clear',p)});
test('current price-free source links remain; price-bearing, unknown and cross-origin links are hidden',()=>{
 const policy=getPolicy(readFileSync('js/catalogue-source-policy.js','utf8'));
 const mono='catalogs/turkey/variodor/mono-lake-2026.html?lang=tr&page=19';
 assert.equal(policy.link(mono,base),base+mono);
 assert.equal(policy.link('catalogs/turkey/peksan/index-mobile/3.jpg',base),base+'catalogs/turkey/peksan/index-mobile/3.jpg');
 for(const p of ['https://www.dortek.com.tr/online-magaza','catalogs/new-price-list.pdf','javascript:alert(1)','https://other.test/catalogs/turkey/peksan/index-mobile/3.jpg',''])assert.equal(policy.link(p,base),'',p);
});
test('modified and priced sources fail closed without changing product availability',()=>{
 const temp=mkdtempSync(join(tmpdir(),'werkar-source-policy-'));
 try {mkdirSync(join(temp,'catalogs'));mkdirSync(join(temp,'js'));writeFileSync(join(temp,'catalogs/clear.jpg'),'reviewed');writeFileSync(join(temp,'catalogs/changed.jpg'),'unreviewed');
 const hash=createHash('sha256').update('reviewed').digest('hex');
 const data={entries:{'catalogs/clear.jpg':{status:'clear',dependencies:{'catalogs/clear.jpg':hash}},'catalogs/changed.jpg':{status:'clear',dependencies:{'catalogs/changed.jpg':hash}},'catalogs/priced.jpg':{status:'priced',dependencies:{}}}};
 const result=compilePolicy(temp,temp,data);assert.equal(result.cleared,1);assert.deepEqual(result.unknown,['catalogs/changed.jpg']);assert.deepEqual(result.priced,['catalogs/priced.jpg']);
 const policy=getPolicy(readFileSync(join(temp,'js/catalogue-source-policy.js'),'utf8'));
 assert.ok(policy.link('catalogs/clear.jpg',base));assert.equal(policy.link('catalogs/changed.jpg',base),'');assert.equal(policy.link('catalogs/priced.jpg',base),'');
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test('automated source text review detects currencies, amounts and unknowns',()=>{
 assert.equal(priceEvidence('Interior door 900 x 2100 mm'), 'clear');
 for(const sample of ['USD 1,200.00','1.200 TL','€ 240,00','Fiyat 5000','CAD 220'])assert.equal(priceEvidence(sample),'priced',sample);
 assert.equal(priceEvidence('Price'),'unknown');assert.equal(priceEvidence(''),'unknown');
});
