import assert from 'node:assert/strict';
import {closeSync, openSync, readFileSync, readSync} from 'node:fs';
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
  const details = [...preview.matchAll(/<article id="([^"]+)">\s*<h3>([^<]+)<\/h3>/g)]
    .map(([, id, title]) => [id, title]);
  assert.deepEqual(details, [['urun-peksan', 'PEKSAN PKS 002'], ['urun-kent', 'Kent Kapı URB DV 1001']]);
  for (const [id] of details) assert.ok(links.includes('#' + id), id);
  const targets = new Set([...sections, ...details.map(([id]) => id)]);
  for (const href of links) {
    if (href.startsWith('#')) {
      assert.ok(targets.has(href.slice(1)), href);
      continue;
    }
    if (href === 'https://www.enderpen.com.tr/products/technical-comparison/') continue;
    const url = new URL(href);
    assert.equal(url.origin, 'https://arifkosar-source.github.io');
    assert.ok(url.pathname.startsWith('/werkar-website/catalogs/'));
    const reader = new URL('../' + url.pathname.slice('/werkar-website/'.length), import.meta.url);
    const html = readFileSync(reader, 'utf8');
    assert.match(html, /<title>/i);
    // Enderpen uses a standalone flipbook without a PDF fallback.
    if (url.pathname.endsWith('/enderpen/WERKAR_Enderpen_2027.html')) continue;
    const pdf = html.match(/<a id="pdf" href="([^"]+)"/)?.[1];
    assert.match(pdf ?? '', /^[a-z0-9-]+\.pdf$/i, 'reader has a local PDF fallback');
    const fd = openSync(new URL(pdf, reader), 'r');
    try {
      const header = Buffer.alloc(5);
      assert.equal(readSync(fd, header, 0, header.length, 0), header.length);
      assert.equal(header.toString('ascii'), '%PDF-', pdf);
    } finally {
      closeSync(fd);
    }
  }
});

test('narrow showroom screens stack cards and keep both family links easy to tap', () => {
  const viewport = preview.match(/<meta name="viewport" content="([^"]+)"/)?.[1];
  assert.ok(viewport?.includes('width=device-width'));
  const actions = preview.match(/<div class="showroom-actions">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const familyLinks = [...actions.matchAll(/<a class="cta" href="(#[^"]+)"/g)]
    .map(([, href]) => href);
  assert.deepEqual(familyLinks, ['#kapilar', '#pencereler']);
  const css = [...preview.matchAll(/<style>([\s\S]*?)<\/style>/g)].at(-1)?.[1] ?? '';
  assert.match(css, /\.cta\s*\{[^}]*min-height:\s*44px\b/);
  assert.match(css, /@media\s*\(max-width:\s*36rem\)\s*\{\s*\.showroom-actions,\s*\.grid\s*\{[^}]*flex-direction:\s*column\b/);
});

test('Enderpen classic reader points to a packaged mobile reader with all its pages', () => {
  const directory = 'catalogs/turkey/enderpen/';
  const classic = read(directory + 'WERKAR_Enderpen_2027.html');
  const mobile = classic.match(/location\.replace\("(WERKAR_Enderpen_2027-mobile\.html)"/)?.[1];
  assert.ok(mobile, 'classic redirect target');
  const html = read(directory + mobile);
  const pages = [...html.matchAll(/"(WERKAR_Enderpen_2027-mobile\/\d+\.jpg)"/g)]
    .map(([, page]) => page);
  assert.ok(pages.length > 1, 'mobile reader has multiple pages');
  for (const page of new Set(pages)) {
    const image = readFileSync(new URL('../' + directory + page, import.meta.url));
    assert.equal(image.subarray(0, 3).toString('hex'), 'ffd8ff', page);
  }
});

test('the skip link is the first navigation link and targets focusable content', () => {
  const firstLink = preview.match(/<a\b[^>]*>/)?.[0];
  assert.match(firstLink ?? '', /class="skip-link" href="#showroom"/);
  assert.match(preview, /<section id="showroom" tabindex="-1">/);
  assert.match(preview, /\.skip-link:not\(:focus\)\s*\{\s*clip-path:inset\(50%\)/);
});
