from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
A=Path(os.environ.get('WERKAR_STAGE_ASSETS','/workspace/scratch/222c0742f9d7/werkar-stage-language-assets'))
T={'tr':('Türkçe','turkey'),'en':('English','canada'),'de':('Deutsch','germany'),'fr':('Français','france')}
with sync_playwright() as w:
 for lang,width in [('tr',1280),('en',390),('de',320),('fr',390)]:
  b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process','--no-zygote']);p=b.new_page(viewport={'width':width,'height':844});errors=[];writes=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=urlparse(r.request.url);path=u.path
   if u.netloc!='example.test':return r.abort()
   if path.startswith('/api/'):
    if r.request.method!='GET':writes.append(path)
    return r.fulfill(json={'items':[]},status=401)
   if path.endswith('/'):path+='index.html'
   f=A/path.lstrip('/');return r.fulfill(path=str(f)) if f.is_file() else r.fulfill(status=404)
  p.route('**/*',route)
  def check(expected):
   pk=p.locator('.wk-admin-picker');pk.wait_for();toggle=pk.locator('.wk-picker-toggle');assert T[expected][0] in toggle.inner_text(),toggle.inner_text();assert toggle.locator('img').get_attribute('src').endswith(T[expected][1]+'.svg');toggle.click();assert pk.locator('.wk-picker-options > *').count()==4
   for k,(name,flag) in T.items():
    o=pk.locator('.wk-picker-options > [lang="'+k+'"]');assert o.inner_text()==name;assert o.locator('img').get_attribute('src').endswith(flag+'.svg');assert o.get_attribute('aria-current')==str(k==expected).lower()
   bb=pk.locator('.wk-picker-options').bounding_box();assert bb['x']>=0 and bb['x']+bb['width']<=width+1,(lang,width,bb);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');return pk
  other='fr' if lang!='fr' else 'tr';p.goto('https://example.test/management.html?lang='+lang);pk=check(lang);pk.locator('[lang="'+other+'"]').click();p.wait_for_url('**/management.html?lang='+other);pk=check(other);p.keyboard.press('Escape');assert pk.locator('.wk-picker-options').is_hidden()
  for folder in ['management-pdf-draft','management-xlsx-draft']:
   p.goto('https://example.test/'+folder+'/?lang='+lang);p.wait_for_function("document.querySelector('[data-t=title]').textContent.length>1");pk=check(lang);pk.locator('[lang="'+other+'"]').click();assert p.locator('#language').input_value()==other;assert p.locator('#back').get_attribute('href').endswith('lang='+other);assert p.url.endswith('lang='+other);pk=check(other);p.keyboard.press('Escape');assert pk.locator('.wk-picker-options').is_hidden()
  assert not errors,errors;assert not writes,writes
  print(lang,width,'PASS: management, PDF, XLSX flag/name selectors, locale preserved, no writes or overflow',flush=True);b.close()
