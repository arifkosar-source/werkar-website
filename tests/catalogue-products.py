from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import os
site=os.getenv('SITE','https://example.test/')
with sync_playwright() as w:
 for engine in [w.webkit,w.chromium]:
  b=engine.launch(**({'executable_path':'/usr/bin/chromium'} if engine==w.chromium else {}))
  for lang in ['tr','en','de','fr']:
   page=b.new_page(viewport={'width':390 if engine==w.webkit else 1280,'height':844},is_mobile=engine==w.webkit)
   page.set_default_timeout(4500)
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    path=Path(urlparse(r.request.url).path[1:])
    if path.is_file():return r.fulfill(path=str(path))
    r.fulfill(status=404)
   if 'example.test' in site:page.route('**/*',route)
   page.goto(site+'catalogues.html?archive=1&lang='+lang+'#products',wait_until='domcontentloaded')
   cards=page.locator('#product-library button')
   print(lang,engine.name,cards.count(),page.evaluate('document.body.scrollWidth'),errors)
   assert cards.count()==91 and page.is_visible('#product-library')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.fill('#product-library input','pks002')
   assert cards.count()==1
   cards.first.click()
   page.wait_for_function("document.querySelector('#product-view img')?.naturalWidth>0")
   assert page.locator('#product-view a').get_attribute('href').endswith('/3.jpg')
   page.click('#product-view button')
   page.fill('#product-library input','')
   page.select_option('#maker','kleidco')
   assert cards.count()==26
   page.select_option('#origin','cn')
   assert cards.count()==0
   page.select_option('#maker','all')
   assert cards.count()==3
   page.locator('.wk-switch button').first.click()
   assert page.locator('.wk-global-card:visible').count()==1
   assert not errors,errors
   page.close()
  b.close()
