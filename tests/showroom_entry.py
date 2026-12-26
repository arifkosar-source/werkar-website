from pathlib import Path
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
base='https://werkar.test/werkar-website/'
selectors={'tr':['Kapılar','Pencereler','Kış bahçesi'],'en':['Doors','Windows','Winter gardens'],'de':['Türen','Fenster','Wintergärten'],'fr':['Portes','Fenêtres','Jardins d’hiver']}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--disable-dev-shm-usage','--disable-background-networking'])
 for lang,names in selectors.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':900},is_mobile=width==390,has_touch=width==390)
   p.set_default_timeout(8000)
   def serve(route):
    u=urlparse(route.request.url);f=(root/u.path.removeprefix('/werkar-website/')).resolve()
    if route.request.method!='GET':return route.abort()
    return route.fulfill(path=str(f)) if u.netloc=='werkar.test' and f.is_relative_to(root) and f.is_file() else route.abort()
   p.route('**/*',serve)
   home=base+'showroom.html?lang='+lang
   p.goto(home,wait_until='domcontentloaded')
   cards=p.locator('.wk-category-choice')
   assert cards.locator('strong').all_text_contents()==names
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   for idx,(anchor,key,model) in enumerate([('kapilar','doors','PEKSAN PKS 002'),('pencereler','windows','Highline Classic')]):
    if idx:p.goto(home,wait_until='domcontentloaded')
    cards.nth(idx).click()
    assert p.url.endswith('#specs') and 'product='+key in p.url,p.url
    expect(p.locator('#specs .showroom-model-grid article')).to_have_count(99 if idx==0 else 12)
    p.locator('#quote-list select').select_option(key+':'+model)
    p.locator('.list-picker button').click()
   assert p.locator('#quote-list li').count()==2
   p.locator('.list-links a').last.click()
   p.wait_for_selector('#message')
   val=p.locator('#message').input_value()
   assert 'PEKSAN PKS 002' in val and 'Highline Classic' in val, val
   print(lang,width,'OK',flush=True)
   p.close()
 b.close()
