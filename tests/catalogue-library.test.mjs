import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const library = readFileSync(new URL('catalogues.html', root), 'utf8');
for (const [maker, directory, pages, format] of [
  ['peksan','turkey',31,'webp'],
  ['tali-doors','china',2,'webp'],
  ['kent-kapi-urban','turkey',32,'jpg']
]) {
  test(maker + ' is filterable with a complete reader and PDF', () => {
    const path = 'catalogs/' + directory + '/' + maker + '/';
    const card = library.split('<article ').find(c => c.includes('data-maker="'+maker+'"')).split('</article>')[0];
    assert.ok(library.includes('<option value="'+maker+'"'));
    assert.ok(card.includes('href="'+path+'index.html?lang=en&amp;v=4"'));
    const dir = new URL(path,root);
    const html = readFileSync(new URL('index.html',dir),'utf8');
    assert.ok(html.indexOf('pointerdown') < html.indexOf('id="sheets"'));
    assert.equal(html.split("data:image/jpeg;base64,").length-1, pages);
    assert.ok(html.includes('max="'+pages+'"'));
    assert.ok(html.includes('href="'+maker+'.pdf"'));
    assert.ok(existsSync(new URL('cover.webp',dir)));
    assert.ok(existsSync(new URL(maker+'.pdf',dir)));
    for(let i=1;i<=pages;i++) assert.ok(existsSync(new URL(i+'.'+format,dir)));
  });
}

import vm from 'node:vm';

for (const [lang, home] of Object.entries({tr:'1-index', de:'de-index', fr:'fr-index', en:'index'})) {
  test(lang + ' click localizes the homepage but preserves reader paths', () => {
    const location = new URL('https://example.org/werkar-website/catalogues.html');
    const handlers = {};
    const document = {addEventListener: (type, handler) => {handlers[type]=handler;}};
    vm.runInNewContext(readFileSync(new URL('js/language-picker.js',root),'utf8'),
      { URL, document, location, window: {werkarRequestedLanguage:lang} });
    function click(path) {
      const anchor = {href:new URL(path, location).href, closest:()=>null, getAttribute:()=>path};
      handlers.click({target:{closest:()=>anchor}});
      return anchor.href;
    }
    assert.equal(click('index.html'),new URL(home+'.html?lang='+lang,location).href);
    for (const [,path] of library.matchAll(/href="(catalogs\/[^"]+\/index.html)\?/g)) {
      assert.equal(click(path),new URL(path+'?lang='+lang,location).href);
    }
  });
}

test('public product cards have unique codes, images and original pages only',()=>{
 const cards=JSON.parse(readFileSync(new URL('js/catalogue-cards.js',root),'utf8').split('=',2)[1].trim().slice(0,-1));
 const codes=new Set();
 for(const row of cards){
  assert.equal(row.length,7);
  const [maker,brand,code,series,model,file,page]=row;
  assert.ok(brand&&series&&model&&code);
  assert.ok(library.includes('data-maker="'+maker+'"'));
  assert.match(file,/^[a-z]+-\d+\.jpg$/);
  assert.match(page,/^catalogs\/[a-z]+\/[a-z-]+\/(?:[\w-]+\/)?\d+\.(jpg|webp)$/);
  for(const path of ['images/catalogue-products/'+file,page])assert.ok(existsSync(new URL(path,root)),path);
  const key=maker+':'+code;
  assert.ok(!codes.has(key),key);
  codes.add(key);
 }
 assert.equal(codes.size,91);
});

test('VarioDor manufacturer filter groups the three publisher links without claiming product data',()=>{
 const cards=library.match(/<article [^>]*data-maker="variodor"[\s\S]*?<\/article>/g);
 const reader=readFileSync(new URL('catalogs/turkey/variodor/index.html',root),'utf8');
 assert.equal(cards?.length,3);
 assert.ok(library.includes('<option value="variodor">Yıldız Entegre · VarioDor</option>'));
 for(const [i,key] of ['variodor-2025','variodor-mono-lake-2026','variodor-concept-2024'].entries()){
  assert.ok(cards[i].includes('id="'+key+'"'));
  assert.match(cards[i],/data-origin="tr"/);
  assert.match(cards[i],/data-lib="manufacturerSite"/);
  assert.ok(cards[i].includes('href="catalogs/turkey/variodor/index.html#'+key+'"'));
  const entry=reader.split('<article id="'+key+'">')[1].split('</article>')[0];
  const href=entry.match(/href="([^"]+)"/)[1];
  if(key==='variodor-mono-lake-2026'){
   assert.equal(href,'mono-lake-2026.html?lang=en');
   const mono=readFileSync(new URL('catalogs/turkey/variodor/mono-lake-2026.html',root),'utf8');
   assert.equal(mono.split('data:image/webp;base64,').length-1,60);
   assert.match(mono,/<div class="band"><svg/);
   assert.doesNotMatch(mono,/Özel önizleme|mailto:/);
   continue;
  }
  if(key==='variodor-concept-2024'){
   assert.equal(href,'concept-2024.html?lang=en');
   const reader=readFileSync(new URL('catalogs/turkey/variodor/concept-2024.html',root),'utf8');
   const groups=JSON.parse(reader.match(/const groups=(.+);/)[1]);
   let expected=1;
   for(const [first,last,file] of groups){
    assert.equal(first,expected);
    assert.match(file,/^concept-2024\/concept-pages-\d{2}\.js$/);
    const chunk=readFileSync(new URL('catalogs/turkey/variodor/'+file,root),'utf8');
    assert.equal(chunk.split('data:image/webp;base64,').length-1,last-first+1);
    expected=last+1;
   }
   assert.equal(expected,181);
   continue;
  }
  const dest=new URL(href);
  assert.equal(dest.origin,'https://www.yildizentegre.com');
  assert.equal(dest.hash,'#p=1');
  assert.ok(dest.searchParams.has('version'));
  assert.doesNotMatch(cards[i],/<img|data-product/);
 }
});

test('VarioDor groups verified editions into 37 distinct model cards with valid page references',()=>{
 const raw=readFileSync(new URL('js/catalogue-variodor-models.js',root),'utf8');
 const models=JSON.parse(raw.match(/window\.werkarVarioModels=([\s\S]+);\s*$/)[1]);
 assert.equal(models.length,37);
 assert.equal(new Set(models.map(m=>m.name)).size,37);
 for(const [series,count] of [['mono',8],['premium',5],['alize',9],['classic',15]]){
  assert.equal(models.filter(m=>m.series===series).length,count,series);
 }
 assert.equal(models.reduce((count,model)=>count+model.variants.length,0),97);
 for(const model of models){
  assert.equal(model.reader,model.series==='mono'?'mono-lake-2026.html':'concept-2024.html');
  assert.equal(model.variants.length,new Set(model.variants.map(v=>v.key)).size);
  for(const v of model.variants)assert.ok(Number.isInteger(v.page)&&v.page>0&&v.page<=(model.series==='mono'?60:180));
  for(const src of Object.values(model.links||{})) assert.equal(new URL(src).origin,'https://www.yildizentegre.com');
  assert.match(model.photo,/^variodor-\d{2}\.webp$/);
  assert.ok(existsSync(new URL('images/catalogue-products/'+model.photo,root)));
  assert.ok(Number.isInteger(model.photoPage)&&model.photoPage>=1&&model.photoPage<=(model.series==='mono'?60:180));
  assert.ok(!('price' in model)&&!('certification' in model));
 }
});
