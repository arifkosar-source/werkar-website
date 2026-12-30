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
test('no unverified catalogue photo or priced source is generated for documented name-only variants',()=>{
 for(const r of data.doorModels.filter(r=>r.referenceColours))for(const v of r.referenceColours){assert.ok(v.key);assert.ok(Number.isInteger(v.page));assert.equal(v.file,undefined);assert.equal(v.source,undefined)}
});
