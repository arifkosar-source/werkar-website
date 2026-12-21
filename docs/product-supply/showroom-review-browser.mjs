// Serve the private Pages directory on loopback before running this test.
// Run with puppeteer-core and a local Chromium executable.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const origin = 'http://127.0.0.1:8937';
const locales = [
  ['tr', '1-index.html', 'showroom-review.html'],
  ['en', 'index.html', 'showroom-review-en.html'],
  ['de', 'de-index.html', 'showroom-review-de.html'],
  ['fr', 'fr-index.html', 'showroom-review-fr.html'],
];
const sections = ['kapilar', 'urun-peksan', 'urun-kent', 'pencereler', 'urun'];

const browser = await puppeteer.launch({
  executablePath: process.argv[2],
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = new URL(request.url());
    return url.origin === origin || url.protocol === 'data:'
      ? request.continue()
      : request.abort();
  });

  for (const width of [390, 1280]) {
    await page.setViewport({width, height: 900});
    for (const [lang, home, showroom] of locales) {
      const response = await page.goto(origin + '/' + home + '?lang=' + lang);
      assert.equal(response?.status(), 200);
      const [navigation] = await Promise.all([
        page.waitForNavigation(),
        page.click('a[href*="' + showroom + '"]'),
      ]);
      assert.equal(navigation?.status(), 200);
      assert.equal(new URL(page.url()).pathname, '/' + showroom);
      assert.equal(await page.$eval('html', html => html.lang), lang);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      for (const section of sections) {
        await page.click('a[href="#' + section + '"]');
        await page.waitForFunction(id => location.hash === '#' + id, {}, section);
      }

      const catalogueLinks = await page.$$eval(
        'a[href^="https://arifkosar-source.github.io/werkar-website/catalogs/"]',
        links => links.map(link => link.href),
      );
      assert.equal(catalogueLinks.length, 3);
      for (const link of catalogueLinks) {
        const remote = new URL(link);
        assert.equal(remote.searchParams.get('lang'), lang);
        const local = origin + remote.pathname.slice('/werkar-website'.length) + remote.search;
        const catalogue = await page.goto(local);
        assert.equal(catalogue?.status(), 200);
        assert.ok((await page.title()).trim());
      }
      console.log('PASS', lang, width);
    }
  }
} finally {
  await browser.close();
}
