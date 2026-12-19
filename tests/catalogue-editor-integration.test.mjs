import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {catalogueApi} from '../worker/catalogue-api.js';

test('catalogue editor saves, approves and withdraws a synthetic PDF', async t => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const source = read('js/management.js').match(/function catalogueEditor\(\)\{[\s\S]*?(?=\nfunction updateCatalog\()/)?.[0];
  assert.ok(source);
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(read('database/0023_catalogue_revisions.sql'));

  const db = {
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {
        all: () => ({results: statement.all()}),
        bind: (...args) => ({first: () => statement.get(...args)})
      };
    }
  };
  const createElement = tag => ({
    tag, children: [],
    append(child) { this.children.push(child); },
    replaceChildren() { this.children = []; }
  });
  const center = createElement('section');
  const user = {id: 'synthetic-admin', roles: ['administrator']};
  const origin = 'https://example.test';
  async function api(method, body, resource) {
    assert.equal(resource, 'catalogues');
    const request = new Request(origin + '/api/admin/' + resource, {
      method,
      headers: {origin, 'content-type': 'application/json'},
      body: body ? JSON.stringify(body) : undefined
    });
    return catalogueApi(request, db, user, (data, status = 200) => {
      assert.ok(status < 300, JSON.stringify(data));
      return data;
    });
  }
  runInNewContext(source + '\ncatalogueEditor();', {
    capabilities: user, lang: 'en', document: {createElement}, api,
    $: id => id === 'brand-center' ? center : undefined
  });
  const editor = center.children[0];
  const list = editor.children.find(node => node.tag === 'div');
  await editor.children.find(node => node.textContent === 'Refresh').onclick();
  const values = ['synthetic', 'Synthetic catalogue', 'catalogs/synthetic.pdf'];
  list.children.filter(node => node.tag === 'label').forEach((label, index) => {
    label.children[0].value = values[index];
  });

  const row = () => list.children.find(node => node.tag === 'p');
  async function click(parent, title, revision, state) {
    parent.children.find(node => node.textContent === title).onclick();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(row().textContent, new RegExp('v' + revision + '.*' + state));
  }
  await click(list, 'Save draft', 1, 'Draft');
  await click(row(), 'Approve', 2, 'Approved');
  await click(row(), 'Withdraw', 3, 'Withdrawn');
  assert.deepEqual(sqlite.prepare('SELECT state FROM catalogue_revisions ORDER BY revision').all().map(row => row.state),
    ['draft', 'approved', 'withdrawn']);
});
