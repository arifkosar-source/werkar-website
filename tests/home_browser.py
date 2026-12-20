"""Check localized home pages with requests served only from this checkout."""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
def handle(route):
    url=urlparse(route.request.url)
    file=(root/unquote(url.path.lstrip('/'))).resolve()
    if url.hostname=='werkar.test' and root in file.parents and file.is_file():
        return route.fulfill(path=str(file))
    route.abort()

with sync_playwright() as w:
    for engine,width in [(w.chromium,1440),(w.webkit,390)]:
        browser=engine.launch(executable_path='/usr/bin/chromium' if engine==w.chromium else engine.executable_path)
        for lang,file,term in [('tr','1-index','PENCERE'),('en','index','window'),('fr','fr-index','fenetre'),('de','de-index','fenster')]:
            p=browser.new_page(viewport={'width':width,'height':890})
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.route('**/*',handle)
            p.goto(f'https://werkar.test/{file}.html')
            p.set_default_timeout(6500)
            assert p.locator('html').get_attribute('lang')==lang
            assert p.locator('#urunler .category:visible').count()==9
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('.actions .primary').get_attribute('href')=='#urunler'
            for link in p.locator('.actions .ghost,.systems-head a,#urunler .category').all():
                assert (root/urlparse(link.get_attribute('href')).path.split('/')[-1]).exists()
            if lang=='tr':p.screenshot(path=f'/tmp/home{width}.png')
            p.fill('#system-query',term)
            assert p.locator('.category[href*="product=windows"]').is_visible()
            p.fill('#system-query','not-a-product')
            assert p.locator('.category:visible').count()==0
            p.click('.systems-empty button')
            assert p.locator('.category:visible').count()==9
            assert not errors,errors
            print(engine.name,lang,'OK',flush=True)
            p.close()
        browser.close()
