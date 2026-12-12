"""Run with SITE pointing at a local server or GitHub Pages. Requires Playwright and Pillow."""
import io
import os
from PIL import Image, ImageStat, ImageChops
from urllib.parse import urlparse
from pathlib import Path
from playwright.sync_api import sync_playwright

site = os.getenv('SITE','http://127.0.0.1:8151/')
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium')
    for touch in (True, False):
        width,height=(390,844) if touch else (1280,800)
        tab=browser.new_page(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch)
        tab.on('pageerror',lambda e:print(e))
        session=tab.context.new_cdp_session(tab)
        def swipe(direction):
            x,y=width*.73,height*.5
            if direction<0:x=width-x
            if touch:
                for step in range(7):
                    session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not step else 'touchMove',
                        touchPoints=[{'x':x-width*.045*step*direction,'y':y}]))
                session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            else:
                tab.mouse.move(x,y)
                tab.mouse.down()
                tab.mouse.move(x-width*.42*direction,y,steps=7)
                tab.mouse.up()
        def verify(n):
            tab.wait_for_function('n=>document.querySelector("#num").value==n && document.querySelector("#page").naturalWidth>0',arg=n,timeout=12000)
            tab.wait_for_timeout(380)
            image=Image.open(io.BytesIO(tab.locator('#page').screenshot()))
            assert image.width>150 and image.height>100
            if touch:
                folder=Path('catalogs',urlparse(url).path.split('/catalogs/')[1]).with_suffix('')
                ref=Image.open(next(folder.glob(str(n)+'.*'))).convert('RGB').resize((48,36))
                rendered=image.convert('RGB').resize((48,36))
                assert max(ImageStat.Stat(ImageChops.difference(rendered,ref)).mean)<18
            else:
                assert max(ImageStat.Stat(image).stddev)>8
            return image.tobytes()
        if touch:
            tab.goto(site+'catalogues.html?lang=tr&v=6')
            readers=tab.locator('a[href*="-mobile.html"]').evaluate_all('list=>list.map(a=>a.href)')
            assert len(readers)==7, readers
            tab.goto(site+'resource-center.html?lang=tr&v=6')
            assert set(readers)==set(tab.locator('#rc-docs a').evaluate_all('list=>list.map(a=>a.href)'))
        else:
            readers=[site+'catalogs/'+slug+'/index.html?lang=tr&v=6' for slug in
                     ('turkey/peksan','china/tali-doors','turkey/kent-kapi-urban')]
        for url in readers:
            tab.goto(url)
            cover=verify(1)
            swipe(1)
            assert verify(2)!=cover
            if 'Kleidco_2026' in url:
                swipe(1)
                verify(3)
                swipe(-1)
                verify(2)
            swipe(-1)
            assert verify(1)==cover
            tab.click('#next')
            verify(2)
            tab.click('#plus')
            assert tab.locator('main.zoomed').count()
            print(url, 'touch' if touch else 'mouse','OK',flush=True)
        tab.close()
