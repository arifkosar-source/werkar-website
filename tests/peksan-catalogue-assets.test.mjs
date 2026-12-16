import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('PEKSAN public catalogue card resolves to a reader with a PDF and declared pages', () => {
  const catalogue = read('catalogues.html');
  const href = catalogue.match(/href="([^"]*\/peksan\/index\.html[^"]*)"/)?.[1];
  assert.ok(href, 'PEKSAN reader link');
  const reader = read(href.split('?')[0]);
  assert.match(reader, /data-pages="[1-9]\d*"/);
  assert.match(reader, /id="next"/);
  assert.match(reader, /href="[^"]*peksan\.pdf"/);
  assert.match(read('catalogs/turkey/peksan/peksan.pdf').slice(0, 8), /^%PDF-/);
});
