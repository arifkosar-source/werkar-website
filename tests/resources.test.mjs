import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('Resource Center lists every local reader from the catalogue library', () => {
  const window = {};
  vm.runInNewContext(read('js/resource-center-data.js'), { window });
  const { publishedReaders, manufacturers } = window.WKResources;
  const links = [...read('catalogues.html').matchAll(/href="(catalogs\/[^"?]+\.html(?:#[a-z0-9-]+)?)/g)].map(m => m[1]);
  assert.ok(links.length > 0);
  assert.deepEqual(Array.from(publishedReaders, r => r.url).sort(), links.sort());
  for (const reader of publishedReaders) {
    assert.ok(manufacturers.some(m => m.id === reader.manufacturerId));
    if(reader.responsive){
      const [path,anchor]=reader.url.split('#');
      assert.ok(anchor && read(path).includes('id="'+anchor+'"'));
    }else assert.match(read(reader.url), /id="next"/);
  }
});
