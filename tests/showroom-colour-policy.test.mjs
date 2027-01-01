import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const ctx=vm.createContext({window:{}});
for(const f of ['catalogue-cards','catalogue-variodor-models','kent-urban-coded','showroom-models'])vm.runInContext(readFileSync('js/'+f+'.js','utf8'),ctx);
const data=ctx.window.werkarShowroomModels;
test('catalogue colour data is transferred to every VarioDor model with documented colour names',()=>{
 for(const model of ctx.window.werkarVarioModels){const row=data.doorModels.find(x=>x.name==='VarioDor '+model.name); assert.ok(row);const documented=model.variants.filter(x=>x.key!=='edition');if(documented.length){const shown=row.colourVariants||row.referenceColours;assert.ok(shown,model.name);assert.deepEqual(Array.from(shown,x=>x.key),Array.from(documented,x=>x.key))}else assert.equal(row.referenceColours,undefined)}
});
test('documented profile colours are carried on each HIGHLINE and KLASLINE model',()=>{
 for(const row of data.windows.filter(x=>x.brand==='Enderpen')){assert.equal(row.profileFinishes.base.length,4,row.name);assert.equal(row.profileFinishes.laminate.length,19,row.name);assert.equal(new Set(row.profileFinishes.laminate.map(v=>v.code)).size,19)}
 for(const row of [...data.windows,...data.doorProfiles].filter(x=>x.brand==='KLEIDCO'))assert.equal(row.projectFinishRange,true,row.name);
});

import {createHash} from 'node:crypto';
const verified=JSON.parse(readFileSync('tests/variodor-concept-variants.json','utf8'));
test('only source-verified VarioDor concept variant photos can replace a reference swatch',()=>{
 let n=0;
 for(const r of data.doorModels.filter(r=>r.referenceColours)){
  const documented=verified[r.name];assert.ok(documented,r.name);
  assert.equal(documented.length,r.referenceColours.length,r.name);
  const distinct=new Set();
  for(const v of r.referenceColours){
   const source=documented.find(x=>x.key===v.key);
   assert.ok(source,r.name+' '+v.key);
   assert.equal(v.page,source.page);assert.equal(v.file,source.file);assert.equal(v.source,undefined);
   const bytes=readFileSync(v.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
   assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
   distinct.add(source.sha256);n++;
  }
  assert.equal(distinct.size,r.referenceColours.length,r.name);
 }
 assert.equal(n,50);assert.equal(Object.keys(verified).length,14);
});
