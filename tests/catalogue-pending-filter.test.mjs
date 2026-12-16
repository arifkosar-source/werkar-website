import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('published readers and pending cards remain filterable together', () => {
  const html = readFileSync(new URL('../catalogues.html', import.meta.url), 'utf8');
  const script = [...html.matchAll(/<script>(.*?)<\/script>/gs)]
    .map(match => match[1]).find(source => source.includes("getElementById('wk-empty')"));
  assert.ok(script);

  const reader = {href:'https://example.test/catalogue/index.html'};
  const published = {dataset:{origin:'tr',maker:'peksan'},querySelector:()=>reader};
  const pending = {dataset:{origin:'cn',maker:'pending'},querySelector:()=>null};
  const select = () => ({
    value:'all',
    addEventListener(event,listener){ this[event] = listener; }
  });
  const origin = select(), maker = select(), empty = {};
  const elements = {origin,maker,'wk-empty':empty};
  const document = {
    querySelectorAll: selector => selector === '.wk-global-card' ? [published,pending] : [],
    querySelector: () => null,
    getElementById: id => elements[id],
    addEventListener(event,callback){ assert.equal(event,'DOMContentLoaded'); callback(); }
  };

  vm.runInNewContext(script,{document,window:{werkarRequestedLanguage:'tr'},URL});
  assert.equal(new URL(reader.href).searchParams.get('lang'),'tr');
  assert.equal(pending.hidden,false);
  origin.value = 'cn';
  origin.change();
  assert.equal(published.hidden,true);
  assert.equal(pending.hidden,false);
  maker.value = 'peksan';
  maker.change();
  assert.equal(empty.hidden,false);
});
