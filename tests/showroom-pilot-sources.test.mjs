import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const preview = read('docs/product-supply/showroom-layout-preview.html').toString('utf8');

test('pilot door details use catalogue entries with model-specific source pages', () => {
  const cards = JSON.parse(read('js/catalogue-cards.js').toString('utf8')
    .trim().replace(/^window\.werkarPublicCards=/, '').replace(/;$/, ''));
  const pilots = [
    ['peksan', 'PEKSAN', 'PKS 002', 'catalogs/turkey/peksan/index-mobile/3.jpg'],
    ['kent-kapi-urban', 'Kent Kapı', 'URB DV 1001', 'catalogs/turkey/kent-kapi-urban/2.jpg'],
  ];
  for (const [catalogue, maker, model, source] of pilots) {
    const matches = cards.filter(card => card[0] === catalogue && card[2] === model);
    assert.equal(matches.length, 1, model);
    const [, brand, , , , image, page] = matches[0];
    assert.equal(brand, maker);
    assert.equal(page, source);
    assert.ok(preview.includes('<h3>' + maker + ' ' + model + '</h3>'));
    for (const file of ['images/catalogue-products/' + image, page]) {
      const bytes = readFileSync(new URL('../' + file, import.meta.url));
      assert.equal(bytes.subarray(0, 3).toString('hex'), 'ffd8ff', file);
    }
  }
});
