from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for lang, width in [('tr',390), ('en',1440), ('fr',390), ('de',1024)]:
        page = browser.new_page(viewport={'width': width, 'height':844})
        page.set_default_timeout(4500)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def handle(route):
            url = urlparse(route.request.url)
            if url.hostname != 'example.test':
                return route.abort()
            if url.path.startswith('/api/'):
                data={'session':dict(read=['projects','products','project_products'],write=[],roles=['administrator'],name='Test'),'projects':{'projects':[]}}
                return route.fulfill(json=data.get(url.path.split('/')[-1],{'items':[]}))
            f=Path(url.path[1:])
            if f.is_file():
                return route.fulfill(path=str(f))
            route.fulfill(status=404)
        page.route('**/*',handle)
        page.goto('https://example.test/management.html?lang='+lang)
        page.click('#auth button')
        page.click('#portfolio summary')
        page.wait_for_selector('#portfolio article')
        refs=page.locator('#portfolio article a:first-child').all_text_contents()
        assert len(set(refs))==len(refs)==72
        assert page.locator('#portfolio option').count()==7
        page.select_option('#portfolio select',index=1)
        assert page.locator('#portfolio article').count()==10
        page.fill('#portfolio input',refs[0].lower())
        assert page.locator('#portfolio article').count()==1
        assert 'product=windows' in page.locator('#portfolio article a:last-child').get_attribute('href')
        assert page.locator('#portfolio').evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert not errors, errors
        print(lang, refs[0],flush=True)
        page.close()
    browser.close()
