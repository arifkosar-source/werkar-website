from pathlib import Path
from playwright.sync_api import sync_playwright
source=Path(__file__).resolve().parents[1]/'showroom.html'
with sync_playwright() as pw:
    for engine in (pw.chromium,pw.webkit):
        browser=engine.launch(executable_path='/usr/bin/chromium' if engine==pw.chromium else engine.executable_path)
        for width in (320,390,1280):
            page=browser.new_page(viewport={'width':width,'height':960})
            page.set_default_timeout(5000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('**/*',lambda route:route.fulfill(path=str(source)))
            page.goto('https://werkar.test/showroom')
            for lang in ('en','de','fr','tr'):
                page.select_option('select',lang)
                assert page.locator('html').get_attribute('lang')==lang
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert page.locator('tbody tr').count()==5
                assert page.locator('tbody tr').first.locator('td').all_text_contents()==['80 mm','70 mm']
                assert page.locator('tbody tr').last.locator('td').all_text_contents()==['6','12']
                assert page.locator(f'a[target="_blank"][href$="?lang={lang}"]').count()==3
                page.click('a[href="#urun-kent"]')
                assert page.evaluate('document.activeElement.id')=='urun-kent'
                page.reload()
                assert page.locator('html').get_attribute('lang')==lang
                assert page.url.endswith('#urun-kent')
                page.click('#urun-kent a[href="#kapilar"]')
                assert page.evaluate('document.activeElement.id')=='kapilar'
                if engine==pw.chromium and width==1280:
                    page.pdf(path=f'/tmp/showroom-{lang}.pdf',prefer_css_page_size=True,print_background=True)
            assert not errors,errors
            if engine==pw.chromium:page.screenshot(path=f'/tmp/compare-{width}.png',full_page=True)
            print(engine.name,width,'OK',flush=True)
            page.close()
        browser.close()
