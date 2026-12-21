import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { applyBrandStrip, readers, stripMarkup } from '../scripts/add-catalogue-werkar-strip.mjs';

test('catalogue output gets the reference strip without changing sources or PDFs',()=>{
 const temp=mkdtempSync(resolve(tmpdir(),'werkar-strip-'));
 try{
  const source='catalogs/turkey/enderpen/WERKAR_Enderpen_2027.html';
  const originals = new Map();
  for(const path of [...readers,source]){
   const file=resolve(temp,path);
   mkdirSync(dirname(file),{recursive:true});
   const original=readFileSync(path);
   originals.set(path,original);
   writeFileSync(file,original);
  }
  const pdf=resolve(temp,'catalogs/turkey/peksan/unchanged.pdf');
  const sample=Buffer.from('%PDF-1.7 sample');
  writeFileSync(pdf,sample);
  assert.equal(applyBrandStrip(temp),13);
  assert.equal(applyBrandStrip(temp),0);
  assert.deepEqual(readFileSync(pdf),sample);
  assert.deepEqual(readFileSync(resolve(temp,source)),originals.get(source));
  for(const path of readers){
   const actual=readFileSync(resolve(temp,path),'utf8');
   assert.equal(actual.split('class="wk-catalogue-brand-strip"').length-1,1,path);
   assert.match(actual,/catalogue-werkar-strip\.css/);
   assert.match(actual,/GLOBAL SOLUTIONS/);
   const bar=actual.split('class="wk-catalogue-brand-strip"')[1].split('</div>')[0];
   assert.doesNotMatch(bar,/wk-catalogue-brand-contact|Vancouver, BC, Canada|mailto:/);
   assert.doesNotMatch(actual,/<iframe/);
   const original=originals.get(path).toString();
   const imagePayloads=s=>s.match(/data:image\/[\w+.-]+;base64,[A-Za-z0-9+/=]+/g)||[];
   assert.deepEqual(imagePayloads(actual),imagePayloads(original),path);
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
});

test('contact row can be enabled later without changing the catalogue template',()=>{
 const logo='<svg></svg>';
 assert.doesNotMatch(stripMarkup(logo,'..'),/<a class="wk-catalogue-brand-contact"/);
 assert.match(stripMarkup(logo,'..',true),/<a class="wk-catalogue-brand-contact" href="\.\.\/contact\.html"/);
});
