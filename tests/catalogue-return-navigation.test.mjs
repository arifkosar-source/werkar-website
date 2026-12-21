import { strict as assert } from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { applyReturnNavigation, navReaders } from '../scripts/add-catalogue-return-navigation.mjs';
test('all WERKAR readers return to the root catalogue and localized homepage',()=>{
 const work=mkdtempSync(resolve(tmpdir(),'werkar-nav-'));
 try{
  for(const path of navReaders){
   const file=resolve(work,path);
   mkdirSync(dirname(file),{recursive:true});
   writeFileSync(file,readFileSync(path));
  }
  assert.equal(applyReturnNavigation(work),18);
  assert.equal(applyReturnNavigation(work),0);
  const home={tr:'1-index.html',en:'index.html',de:'de-index.html',fr:'fr-index.html'};
  for(const path of navReaders){
   const html=readFileSync(resolve(work,path),'utf8');
   assert.equal(html.split('data-wk-catalogue-return').length-1,1,path);
   const script=html.match(/<script>(\(\(\)=>\{const nav=document\.currentScript\.previousElementSibling;const langs=.+?\}\)\(\);)<\/script>/)?.[1];
   assert.ok(script,path);
   for(const [locale,entry] of Object.entries(home)){
    const anchors=[{},{}],base=new URL('https://example.test/werkar-website/'+path+'?lang='+locale);
    const nav={setAttribute(){},querySelectorAll(){return anchors;}};
    runInNewContext(script,{URLSearchParams,location:base,document:{currentScript:{previousElementSibling:nav},documentElement:{lang:'en'}}});
    assert.equal(new URL(anchors[0].href,base).pathname,'/werkar-website/'+entry);
    assert.equal(new URL(anchors[1].href,base).pathname,'/werkar-website/catalogues.html');
    assert.equal(new URL(anchors[1].href,base).searchParams.get('lang'),locale);
   }
  }
  const external=readFileSync(resolve(work,'catalogs/turkey/variodor/index.html'),'utf8');
  assert.equal(external.match(/https:\/\/www\.yildizentegre\.com\/[^"]+" target="_blank" rel="noopener noreferrer"/g)?.length,2);
  assert.match(external,/<a class="button" id="mono-reader" href="mono-lake-2026\.html\?lang=en" data-label="open">/);
 }finally{rmSync(work,{recursive:true,force:true});}
});
