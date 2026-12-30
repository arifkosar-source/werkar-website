from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
T={'tr':('Türkçe','turkey','Yönetim Paneli'),'en':('English','canada','Management Panel'),'de':('Deutsch','germany','Verwaltungspanel'),'fr':('Français','france','Panneau de gestion')}
with sync_playwright() as w:
 for lang,width in [('tr',1280),('en',390),('de',320),('fr',390)]:
  b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process','--no-zygote'])
  ctx=b.new_context(viewport={'width':width,'height':844});p=ctx.new_page();errors=[];writes=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=urlparse(r.request.url);path=u.path
   if u.netloc!='example.test':return r.abort()
   if path.startswith('/api/'):
    if r.request.method!='GET':writes.append(path)
    key=path.split('/')[-1]
    if key=='session':return r.fulfill(json=dict(read=['projects','suppliers'],write=['suppliers'],roles=['administrator'],name='Synthetic user'))
    if key=='projects':return r.fulfill(json={'projects':[]})
    if key=='supplier-publication':return r.fulfill(json={'suppliers':[{'id':'kent','label':'Kent Kapı','rule':{'defaultVisible':True,'exceptions':{}},'publicationLocked':False,'revision':0},{'id':'dortek','label':'Dortek','rule':{'defaultVisible':True,'exceptions':{}},'publicationLocked':False,'revision':0}]})
    if key=='branding':return r.fulfill(json=dict(brand_name='WERKAR',primary_color='#142b3b',revision=1,images={x:'/images/brand/werkar-logo-koyu-yatay.svg' for x in ('light','dark','favicon','main')}))
    return r.fulfill(json={'items':[]})
   if path=='/supplier-publication':path='/supplier-publication.html'
   f=Path(path[1:]);return r.fulfill(path=str(f)) if f.is_file() else r.fulfill(status=404)
  p.route('**/*',route)
  p.goto('https://example.test/management.html?lang='+lang+'#entry-center');p.wait_for_selector('.wk-admin-picker')
  def check(expected):
   picker=p.locator('.wk-admin-picker');active=picker.locator('.wk-picker-toggle');assert T[expected][0] in active.inner_text();assert active.locator('img').get_attribute('src').endswith(T[expected][1]+'.svg');active.click();assert picker.locator('.wk-picker-options > *').count()==4
   for k,(name,flag,_) in T.items():
    op=picker.locator('.wk-picker-options > [lang="'+k+'"]');assert op.inner_text()==name;assert op.locator('img').get_attribute('src').endswith(flag+'.svg');assert op.get_attribute('aria-current')==str(k==expected).lower()
   bb=picker.locator('.wk-picker-options').bounding_box();assert bb['x']>=0 and bb['x']+bb['width']<=width+1,bb
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');return picker
  pk=check(lang);p.keyboard.press('Escape');assert pk.locator('.wk-picker-options').is_hidden();pk=check(lang);other='fr' if lang!='fr' else 'tr';pk.locator('[lang="'+other+'"]').click();p.wait_for_url('**/management.html?lang='+other+'#entry-center');p.wait_for_selector('.wk-admin-picker');pk=check(other);p.keyboard.press('Escape');assert p.locator('.management-header-title').inner_text()==T[other][2]
  p.goto('https://example.test/supplier-publication?lang='+lang+'&country=TR');p.wait_for_selector('.supplier');pk=check(lang);p.fill('#search','Dortek');pk.locator('[lang="'+other+'"]').click();assert p.locator('#search').input_value()=='Dortek';assert p.locator('#panelHeaderTitle').inner_text()==T[other][2];assert p.locator('#publication-home').get_attribute('href').endswith('lang='+other+'#entry-center');assert 'lang='+other in p.url and 'country=TR' in p.url;pk=check(other)
  if lang=='tr':p.screenshot(path='/tmp/werkar-language-admin-desktop.png')
  p.keyboard.press('Escape');assert pk.locator('.wk-picker-options').is_hidden();assert not errors,errors;assert not writes,writes
  print(lang,width,'PASS: both management routes, names+flags, change, URL, keyboard, no writes or overflow',flush=True);b.close()
