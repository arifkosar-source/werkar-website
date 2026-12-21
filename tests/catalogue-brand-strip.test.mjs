import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { applyBrandStrip, readers } from '../scripts/add-catalogue-werkar-strip.mjs';

test('build adds one band per page without altering source art or external readers',()=>{
 const temp=mkdtempSync(resolve(tmpdir(),'werkar-strip-'));
 try{
  const outside='catalogs/turkey/variodor/index.html';
  const originals=new Map();
  for(const path of [...readers,outside]){
   const file=resolve(temp,path);
   mkdirSync(dirname(file),{recursive:true});
   const original=readFileSync(path);
   originals.set(path,original);
   writeFileSync(file,original);
  }
  const pdf=resolve(temp,'catalogs/turkey/peksan/unchanged.pdf');
  const sample=Buffer.from('%PDF-1.7 sample');
  writeFileSync(pdf,sample);
  assert.equal(applyBrandStrip(temp),16);
  assert.equal(applyBrandStrip(temp),0);
  assert.deepEqual(readFileSync(pdf),sample);
  assert.deepEqual(readFileSync(resolve(temp,outside)),originals.get(outside));
  for(const path of readers){
   const actual=readFileSync(resolve(temp,path),'utf8');
   const original=originals.get(path).toString();
   assert.equal(actual.split('data-werkar-page-branding').length-1,1,path);
   if(path.endsWith('-mobile.html')){
    const pages=actual.match(/<article>[\s\S]*?<\/article>/g);
    assert.ok(pages.length>1,path);
    assert.ok(pages.every(page=>page.includes('wk-catalogue-page-band')&&page.indexOf('<img')<page.indexOf('wk-catalogue-page-band')),path);
   }else if(path==='ARCHILINE_Flipbook_V3_0.html') assert.match(actual,/resolve\(wkBrandCanvas\(im,logo\)\)/);
   else assert.match(actual,/wk-catalogue-page-band/);
   assert.doesNotMatch(actual,/class="wk-catalogue-brand-strip"|mailto:info@werkar\.ca/);
   const imagePayloads=s=>s.match(/data:image\/(?:jpe?g|png|webp);base64,[A-Za-z0-9+/=]+/g)||[];
   assert.deepEqual(imagePayloads(actual),imagePayloads(original),path);
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
});
