from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,parse_qs
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 for engine,width in [(w.chromium,1440),(w.webkit,390),(w.chromium,320)]:
  b=engine.launch(executable_path='/usr/bin/chromium' if width!=390 else engine.executable_path)
  for lang,file in [('tr','1-index'),('en','index'),('de','de-index'),('fr','fr-index')]:
   p=b.new_page(viewport={'width':width,'height':900})
   p.set_default_timeout(12000)
   p.goto(f'{sys.argv[1]}/{file}.html?lang={lang}',wait_until='domcontentloaded')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   gallery=p.locator('.home-gallery nav a')
   assert gallery.count()==6
   assert len({parse_qs(urlparse(a.get_attribute('href')).query)['category'][0] for a in gallery.all()})==6
   for img in p.locator('.home-gallery img,#wk-research img').all():
    img.scroll_into_view_if_needed()
    img.evaluate('img=>img.decode()')
   assert p.locator('.wk2-step a').count()==4
   for a in p.locator('.wk2 a,.footer-links a,.project-start a,.footer-bottom a').all():
    url=urlparse(a.get_attribute('href'))
    if url.fragment=='top':continue
    assert (root/Path(url.path).name).is_file() and parse_qs(url.query)['lang']==[lang],url
   if lang=='tr':
    for sel in ['#wk-research','#project-process','.project-start','footer']:
     p.locator(sel).screenshot(path=f'/tmp/lower{width}{sel.lstrip("#.")}.png')
    p.click('.project-start a')
    p.wait_for_selector('#quoteForm')
    assert p.locator('html').get_attribute('lang')==lang
   print(width,lang,'OK',flush=True)
   p.close()
  b.close()
