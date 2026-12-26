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
            assert p.locator('#urunler .category:visible').count()==15
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('.actions .primary').get_attribute('href')=='#urunler'
            for link in p.locator('.actions .ghost,.systems-head a,#urunler .category').all():
                assert (root/urlparse(link.get_attribute('href')).path.split('/')[-1]).exists()
            if lang=='tr':p.screenshot(path=f'/tmp/home{width}.png')
            for code,key in [('PKS002','doors'),('Highline','windows'),('FS 60','facades'),('smart slide','sliding-folding')]:
                p.fill('#system-query',code)
                assert p.locator('.category:visible').count()==1
                assert p.locator('.category:visible').get_attribute('href').endswith('#specs')
                assert key in p.locator('.category:visible').get_attribute('href')
            p.fill('#system-query','')
            for group,total in [('outdoor',6),('indoor',4),('custom',2),('doors',1),('windows',1),('sliding',1)]:
                p.click(f'[data-group="{group}"]')
                assert p.locator('.category:visible').count()==total
            p.click('[data-group="all"]')
            gallery=p.locator('.home-gallery')
            gallery.scroll_into_view_if_needed()
            p.wait_for_function("[...document.querySelectorAll('.home-gallery img')].every(i=>i.complete && i.naturalWidth>0)")
            if lang=='tr':gallery.screenshot(path=f'/tmp/gallery{width}.png')
            links=gallery.locator('nav a').evaluate_all('links=>links.map(l=>l.href)')
            assert len(links)==6
            p.fill('#system-query',term)
            assert p.locator('.category[href*="product=windows"]').is_visible()
            p.fill('#system-query','not-a-product')
            assert p.locator('.category:visible').count()==0
            p.click('.systems-empty button')
            assert p.locator('.category:visible').count()==15
            for anchor in ['kapilar','pencereler']:
                link=p.locator(f'.home-guide a[href$="#{anchor}"]')
                assert urlparse(link.evaluate('a=>a.href')).fragment==anchor
            if lang=='tr':
                p.locator('.home-guide').screenshot(path=f'/tmp/guide{width}.png')
            p.click('.home-guide a:last-child')
            p.wait_for_url('**product=windows**#specs')
            assert p.locator('html').get_attribute('lang')==lang
            assert p.locator('.showroom-model-grid article').count()==12
            for link in links:
                p.goto(link,wait_until='load')
                p.wait_for_selector('.project-tile')
                assert p.locator('html').get_attribute('lang')==lang
                assert p.evaluate('''()=>Array.from(document.querySelectorAll('.project-tile')).every(
                    el=>el.dataset.category===new URL(location.href).searchParams.get('category'))''')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            p.click('#projectFilters button:first-child')
            p.wait_for_function("new Set([...document.querySelectorAll('.project-tile')].map(e=>e.dataset.category)).size>1")
            assert 'category=' not in p.url
            p.wait_for_load_state('networkidle')
            assert not errors,errors
            print(engine.name,lang,'OK',flush=True)
            p.close()
        browser.close()
