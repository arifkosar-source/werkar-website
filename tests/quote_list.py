"""Exercise both origins without submitting a live request."""
from pathlib import Path
from urllib.parse import urlparse,parse_qs,unquote
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
site='https://arifkosar-source.github.io/werkar-website/'
def serve(route):
    req=route.request
    u=urlparse(req.url)
    path=unquote(u.path.removeprefix('/werkar-website/').lstrip('/'))
    file=(root/('contact.html' if path=='contact' else path)).resolve()
    if req.method=='GET' and root in file.parents and file.is_file():
        return route.fulfill(path=str(file))
    return route.abort()
with sync_playwright() as w:
 for engine,width in [(w.chromium,1440),(w.webkit,390)]:
  b=engine.launch(executable_path='/usr/bin/chromium' if width==1440 else engine.executable_path)
  for lang in ['tr','fr','en','de']:
   p=b.new_page(viewport={'width':width,'height':820})
   p.route('**/*',serve)
   p.set_default_timeout(10000)
   for key,model in [('doors','PEKSAN PKS 002'),('windows','Highline Classic')]:
    p.goto(site+'product-detail.html?lang='+lang+'&product='+key,wait_until='domcontentloaded')
    p.select_option('#quote-list select',key+':'+model)
    p.click('.list-picker button')
    assert p.locator('.list-picker button').is_disabled()
   assert p.locator('#quote-list li').count()==2
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   p.click('#quote-list li:first-child button')
   assert p.locator('#quote-list li').count()==1
   p.select_option('#quote-list select','windows')
   p.click('.list-picker button')
   p.click('.list-links a:last-child')
   p.wait_for_selector('#onlineForm')
   message=p.locator('#message').input_value()
   assert 'Highline Classic' in message and 'PKS' not in message
   url=p.locator('#onlineForm').get_attribute('href')
   assert set(parse_qs(urlparse(url).query))=={'lang','basket'},url
   p.goto(url)
   assert p.locator('#message').input_value()==message
   print(width,lang,'OK',flush=True)
   p.close()
  b.close()
