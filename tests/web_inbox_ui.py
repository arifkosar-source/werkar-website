from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 for engine in [w.chromium,w.webkit]:
  b=engine.launch(**({'executable_path':'/usr/bin/chromium'} if engine==w.chromium else {}))
  for lang in ['tr','en','fr','de']:
   for admin in [True,False]:
    p=b.new_page(viewport={'width':390 if engine==w.webkit else 1440,'height':900})
    p.set_default_timeout(5000)
    errors=[];hits=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def handle(r):
     path=urlparse(r.request.url).path
     if path.startswith('/api/'):
      key=path.split('/')[-1]
      if key=='session':return r.fulfill(json=dict(read=['projects'],write=[],roles=['administrator' if admin else 'auditor'],name='Test'))
      if key=='projects':return r.fulfill(json={'projects':[]})
      if key=='web-enquiries':
       hits.append(key)
       if len(hits)==2:return r.fulfill(json={'items':[]})
       if len(hits)==3:return r.fulfill(status=503,json={'error':'test'})
       return r.fulfill(json={'items':[dict(id='abc',name='Test',details='<img src=x onerror=alert(1)>',email='test@example.test',category='Windows',status='new',created_at='2026-12-21T15:00:00Z')]})
      return r.fulfill(json={'items':[]})
     f=Path(path[1:])
     if f.is_file():return r.fulfill(path=str(f))
     return r.fulfill(status=404)
    p.route('**/*',handle)
    p.goto('https://example.test/management.html?lang='+lang)
    p.click('#auth button')
    p.wait_for_selector('#panel')
    assert hits==[],hits
    menu=p.locator('[data-panel-page=web-enquiries-center]')
    assert menu.is_visible()==admin,(lang,admin,errors)
    if admin:
     menu.click()
     p.click('#web-enquiries-list summary')
     assert p.locator('#web-enquiries-list img').count()==0
     assert '<img src=x' in p.locator('#web-enquiries-list').inner_text()
     assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
     for n in [2,3,4]:
      p.click('#web-enquiries-refresh')
      p.wait_for_selector('#web-enquiries-refresh:enabled')
      assert len(hits)==n
      assert p.locator('#web-enquiries-list details').count()==int(n==4)
     p.click('[data-panel-page=entry-center]')
     assert p.locator('#web-enquiries-list details').count()==0
    else:
     p.evaluate("location.hash='web-enquiries-center'")
     p.wait_for_selector('#route-status:not([hidden])')
     assert not hits
    assert not errors,errors
    print(engine.name,lang,admin,'OK',flush=True)
    p.close()
  b.close()
