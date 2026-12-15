from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
 for engine in [w.webkit,w.chromium]:
  b=engine.launch(**({'executable_path':'/usr/bin/chromium'} if engine==w.chromium else {}))
  for lang,admin in [('tr',True),('en',False),('de',False),('fr',False)]:
   page=b.new_page(viewport={'width':390,'height':844},is_mobile=True)
   page.set_default_timeout(3500)
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   supplier=dict(id='a',name='Alpha',status='approved',city='City',country_code='CA')
   data=dict(suppliers=[supplier,dict(supplier,id='b',name='Beta')],
     products=[dict(id='p',sku='DOOR1',name='Door',catalogue_url='https://example.test/catalogue')],
     supplier_products=[dict(supplier_id='a',product_id='p'),dict(supplier_id='b',product_id='p')],
     quotations=[dict(supplier_id='a',reference='Q-A'),dict(supplier_id='b',reference='Q-B')],
     product_compliance=[dict(product_id='p',requirement='Test standard',market_country='CA',status='pending',evidence_url='javascript:void(0)')])
   evidence=dict(a=[dict(supplier_id='a',scope='finished_assembly',title='REPORT-A',
       status='unverified',evidence_url='https://example.test/report-a.pdf')],b=[])
   writes=[]
   def handle(r):
    url=urlparse(r.request.url)
    path=url.path
    if path.startswith('/api/'):
     key=path.split('/')[-1]
     if key=='session':return r.fulfill(json=dict(read=['projects',*data,'supplier_compliance'],write=['suppliers','supplier_compliance'] if admin else [],roles=['administrator' if admin else 'auditor'],name='Test'))
     if key=='supplier_compliance':
      sid=url.query.split('=')[1]
      if r.request.method=='POST':
       entry=r.request.post_data_json
       writes.append(entry)
       evidence[sid]=[dict(entry,supplier_id=sid,status='unverified')]
      return r.fulfill(json={'items':evidence[sid]})
     if key=='projects':return r.fulfill(json={'projects':[]})
     if url.query=='history=a':return r.fulfill(json={'items':[dict(supplier_id='a',reason='Audit A'),dict(supplier_id='b',reason='Audit B')]})
     if r.request.method=='POST' and key=='suppliers':
      request=r.request.post_data_json
      writes.append(request)
      supplier['archived_at']='today' if request['operation']=='archive' else None
      return r.fulfill(json={'id':'a'})
     return r.fulfill(json={'items':data.get(key,[])})
    f=Path(path[1:])
    if f.is_file():return r.fulfill(path=str(f))
    r.fulfill(status=404)
   page.route('**/*',handle)
   page.goto('https://example.test/management.html?lang='+lang)
   page.click('#auth button')
   page.wait_for_selector('#supplier-directory button',state='attached')
   page.evaluate("document.querySelector('[data-operational-link=suppliers]').click()")
   page.locator('#supplier-directory button').first.evaluate('(el)=>el.click()')
   box=page.locator('#supplier-catalogue-links')
   page.wait_for_function("document.querySelector('#supplier-compliance').textContent.includes('REPORT-A')")
   assert all(x in box.text_content() for x in ('Q-A','REPORT-A','DOOR1'))
   assert 'Test standard' not in box.text_content()
   page.locator('#supplier-directory button').nth(1).evaluate('(el)=>el.click()')
   page.wait_for_function("document.querySelector('#supplier-compliance').getAttribute('open') !== null && !document.querySelector('#supplier-compliance [role=status]').textContent.includes('…')")
   assert 'REPORT-A' not in box.text_content()
   if admin:
    page.click('#supplier-compliance details summary')
    form=page.locator('#supplier-compliance form')
    form.locator('[name=scope]').select_option('profile')
    form.locator('[name=product_id]').select_option('p')
    for name,value in dict(market_country='CA',title='PROFILE-B',reference='B1',issuer='Lab',
      maker='Factory',configuration='Profile only',evidence_url='https://example.test/report-b.pdf').items():
     form.locator('[name='+name+']').fill(value)
    form.locator('button').click()
    page.wait_for_function("document.querySelector('#supplier-compliance [role=status]').textContent.includes('PROFILE-B')")
    assert 'Doğrulanmadı' in box.text_content() and 'REPORT-A' not in box.text_content()
    assert writes[-1]['scope']=='profile'
   else:
    assert not page.locator('#supplier-compliance form').count()
   page.locator('#supplier-directory button').first.evaluate('(el)=>el.click()')
   page.wait_for_function("document.querySelector('#supplier-compliance [role=status]').textContent.includes('REPORT-A')")
   assert 'PROFILE-B' not in box.text_content()
   assert 'Q-B' not in box.text_content() and not box.locator('[href^="javascript:"]').count()
   page.click('#supplier-history')
   page.wait_for_function("document.querySelector('#supplier-report').textContent.includes('Audit A')")
   assert 'Audit B' not in box.text_content()
   page.click('#supplier-impact')
   assert 'Audit A' not in box.text_content()
   if admin:
    for op in ['archive','restore']:
     page.click('#supplier-archive')
     page.fill('#supplier-status-reason','Test')
     page.click('#supplier-status-save')
     page.wait_for_selector('#supplier-status-dialog',state='hidden')
     page.wait_for_function("state=>document.querySelector('#supplier-edit').hidden===state",arg=op=='archive')
     assert writes[-1]==dict(operation=op,id='a',reason='Test')
   else:assert not page.locator('#supplier-archive').count() and not writes
   assert not errors,errors
   print(engine.name,lang,'OK')
   if admin:
    page.evaluate("document.querySelector('[data-panel-page=brand-center]').click()")
    page.click('#catalogue-editor summary')
    page.wait_for_selector('#catalogue-editor input')
    assert page.locator('#catalogue-editor input').count()==3
   else:assert not page.locator('#catalogue-editor').count()
   page.close()
  b.close()
