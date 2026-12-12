from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
with sync_playwright() as w:
 for engine in [w.webkit,w.chromium]:
  b=engine.launch(**({'executable_path':'/usr/bin/chromium'} if engine==w.chromium else {}))
  for editor in [True,False]:
   page=b.new_page(viewport={'width':390,'height':844},is_mobile=True)
   page.set_default_timeout(3000)
   errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)))
   resources=['projects','shipments','shipment_events']
   data={'session':dict(read=resources,write=['shipment_events'] if editor else [],roles=['logistics' if editor else 'project_manager'],name='Test'),
     'projects':{'projects':[dict(id=i,name=i,code=i,country_code='CA',currency='CAD') for i in ['A','B']]},
     'shipments':{'items':[dict(id=i,project_id=i,reference='TEST-'+i,origin_country='TR',destination_place='Vancouver',planned_departure='2020-05-01',status='production' if i=='A' else 'customs') for i in ['A','B']]},
     'shipment_events':{'items':[dict(shipment_id='A',event_type='production',event_date='2020-04-30',notes='Sample note')]}}
   if not editor:
    resources.extend(['cost_report','dashboard'])
    data.update(cost_report=dict(currency='CAD',missing=[],rows=[dict(type='product',estimatedCount=1,estimated='700',actualCount=1,actual='800',missing=0)]),
     dashboard=dict(projects=[],suppliers=[dict(name='Test',measured=3,on_time=2,overdue_departures=1)],limit=500,as_of='2026-01-01',unresolved_document_records=0,expired_quotations=0))
   def handle(r):
    path=urlparse(r.request.url).path
    if path.startswith('/api/'):return r.fulfill(json=data.get(path.split('/')[-1],{'items':[]}))
    f=Path(path[1:])
    if f.is_file():return r.fulfill(path=str(f))
    r.fulfill(status=404)
   page.route('**/*',handle)
   page.goto('https://example.test/management.html?lang=tr#tracking')
   page.click('#auth button')
   page.wait_for_selector('#shipment-board details')
   assert page.locator('#shipment-board article').count()==1
   assert 'Gecikmiş' in page.inner_text('#shipment-board')
   page.click('#shipment-board summary')
   assert 'Sample note' in page.inner_text('#shipment-board')
   if editor:
    page.click('#shipment-board button')
    assert page.input_value('#shipment_events-form [name=shipment_id]')=='A'
    assert page.locator('#shipment_events-form [name=event_type] option').count()==3
   else:assert not page.locator('#shipment-board button').count()
   page.evaluate("window.werkarActiveProject.select('B')")
   assert 'TEST-B' in page.inner_text('#shipment-board') and 'TEST-A' not in page.inner_text('#shipment-board')
   assert not page.locator('#shipment-board button').count()
   if not editor:
    page.click('[data-operational-link=reports]')
    page.click('#cost-report-form > button')
    page.fill('#profit-view input','1000,00')
    assert '20.00%' in page.inner_text('#profit-view')
    page.click('#performance-refresh')
    page.wait_for_selector('#performance-suppliers td')
    assert '2/3 (66.7%)' in page.inner_text('#performance-suppliers')
    page.evaluate("window.werkarActiveProject.select('A')")
    assert page.inner_text('#profit-view')==''
   else:assert page.is_hidden('[data-operational-link=reports]')
   assert not errors,errors
   print(engine.name,editor,'ok')
   page.close()
  b.close()
