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
    assert.ok(card.includes('href="'+path+'index.html?lang=en"'));
    const dir = new URL(path,root);
    const html = readFileSync(new URL('index.html',dir),'utf8');
    assert.ok(html.includes('max="'+pages+'"'));
    assert.ok(html.includes('href="'+maker+'.pdf"'));
    assert.ok(existsSync(new URL('cover.webp',dir)));
    assert.ok(existsSync(new URL(maker+'.pdf',dir)));
    for(let i=1;i<=pages;i++) assert.ok(existsSync(new URL(i+'.'+format,dir)));
  });
}
