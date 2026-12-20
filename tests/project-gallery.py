"""Run against a local static server or the published site without sending enquiries."""
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8000'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (390, 1440):
        for lang in ('en','tr','de','fr'):
            page = browser.new_page(viewport={'width':width,'height':850})
            page.goto(f'{base}/projects.html?lang={lang}',wait_until='domcontentloaded')
            page.wait_for_timeout(350)
            quotes = page.locator('.project-quote')
            refs = quotes.evaluate_all('links=>links.map(a=>new URL(a.href).searchParams.get("project"))')
            print(width,lang,page.locator('html').get_attribute('lang'),len(refs),quotes.first.text_content(timeout=2500),flush=True)
            assert len(set(refs))==len(refs)>0
            assert page.locator('html').get_attribute('lang')==lang
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#projectFilters button').nth(1).click()
            page.wait_for_timeout(300)
            assert 0<quotes.count()<len(refs)
            image = page.locator(".project-tile img").first.evaluate("img=>img.src")
            quotes.first.click(timeout=4000)
            page.wait_for_function("document.querySelector('#message')?.value.includes('WK-')",timeout=3500)
            assert refs[0] in page.locator('#message').input_value()
            assert image in page.locator("#message").input_value()
            assert page.locator('html').get_attribute('lang')==lang
            page.close()
    browser.close()
