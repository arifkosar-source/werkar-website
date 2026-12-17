import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const preview = read('docs/product-supply/showroom-layout-preview.html');

test('portable showroom includes the committed WERKAR brand assets', () => {
  const logo = preview.match(/<img src="data:image\/svg\+xml;base64,([^"]+)"/)?.[1];
  assert.ok(logo);
  assert.equal(Buffer.from(logo, 'base64').toString('utf8'), read('images/brand/werkar-logo-acik-yatay-tr.svg'));
  assert.ok(preview.includes('<style>\n' + read('css/site-content.css') + '\n</style>'));
  assert.doesNotMatch(preview, /<(?:script|iframe|form)\b|<link\b[^>]*stylesheet/i);
});

test('all four showroom sections are reachable and catalogue readers exist', () => {
  const sections = [...preview.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sections, ['showroom', 'kapilar', 'pencereler', 'urun']);
  const links = [...preview.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => match[1]);
  for (const section of sections) assert.ok(links.includes('#' + section), section);
  for (const href of links) {
    if (href.startsWith('#')) {
      assert.ok(sections.includes(href.slice(1)), href);
      continue;
    }
    if (href === 'https://www.enderpen.com.tr/products/technical-comparison/') continue;
    const url = new URL(href);
    assert.equal(url.origin, 'https://arifkosar-source.github.io');
    assert.ok(url.pathname.startsWith('/werkar-website/catalogs/'));
    assert.match(read(url.pathname.slice('/werkar-website/'.length)), /<title>/i);
  }
});
