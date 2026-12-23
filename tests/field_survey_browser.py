from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from urllib.parse import urlparse
import json
root=Path.cwd()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
 page.on("dialog",lambda d:d.accept())
 for lang in ['tr','en','de','fr']:
  for admin in [True,False]:
   resources=['projects','products','project_products','quotations']
   fixtures={'session':dict(read=resources,write=['projects'] if admin else [],roles=['project_manager' if admin else 'auditor'],name='Test'), 'projects':{'projects':[dict(id=i,name='Project '+i,code=i,country_code='CA',base_currency='CAD') for i in ['A','B']]}}
   def route(r):
    url=urlparse(r.request.url)
    if url.path.startswith('/api/'):
     assert r.request.method=='GET',r.request.method
     return r.fulfill(json=fixtures.get(url.path.split('/')[-1],{'items':[]}))
    f=root/url.path.lstrip('/')
    if f.is_file() and r.request.resource_type in ('document','script','stylesheet','fetch','image'):
     return r.fulfill(path=str(f))
    r.abort()
   page.route('**/*',route)
   page.goto('https://example.test/management.html?lang='+lang,wait_until='domcontentloaded')
   page.click('#auth button')
   expect(page.locator('#panel')).to_be_visible()
   launch=page.locator('#field-survey-launch')
   if not admin:
    expect(launch).to_be_hidden();page.unroute('**/*',route);continue
   page.evaluate("window.werkarActiveProject.select('A')")
   expect(launch).to_be_visible();launch.click()
   dlg=page.locator('#field-survey-dialog')
   expect(dlg).to_be_visible()
   def fill(pos,unit,width,height,qty,type):
    f=dlg.locator('form')
    f.locator('[name=pos]').fill(pos)
    f.locator('[name=unit]').select_option(unit)
    f.locator('[name=width]').fill(width);f.locator('[name=height]').fill(height)
    f.locator('[name=qty]').fill(qty);f.locator('[name=type]').select_option(type)
    f.locator('[name=series]').fill('SYNTHETIC SERIES')
    f.locator('button[type=submit]').click()
   fill('001','mm','1500','1200','2','fixed')
   fill('002','in','60 1/8','48','1','sliding-left')
   expect(dlg.locator('.survey-card')).to_have_count(2)
   fill('002','mm','1000','1000','1','fixed')
   expect(dlg.locator('.survey-card')).to_have_count(2)
   with page.expect_download() as download:
    dlg.locator('.survey-actions > button').nth(-2).click()
   data=json.loads(download.value.path().read_text())
   assert data['projectId']=='A' and len(data['rows'])==2
   dlg.locator('#field-survey-output-language').select_option('en' if lang=='tr' else 'tr')
   dlg.locator('#field-survey-output-unit').select_option('cm')
   page.evaluate("window.print=()=>{window.captured=document.getElementById('field-survey-print').innerText}")
   dlg.locator('.survey-actions > button').last.click()
   captured=page.evaluate('window.captured')
   assert '001' in captured and '002' in captured and 'Project A' in captured and 'SYNTHETIC SERIES' in captured
   assert 'cm' in captured and ('Site survey & RFQ' if lang=='tr' else 'Saha ölçümü ve teklif talebi') in captured
   assert page.locator('#field-survey-print img').first.get_attribute('src').endswith('werkar-logo-acik-yatay.svg')
   if lang=='tr':
    page.pdf(path='/tmp/werkar-field-survey-synthetic-A4.pdf',format='A4',prefer_css_page_size=True,print_background=True)
   page.evaluate("window.dispatchEvent(new Event('afterprint'))")
   assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
   page.evaluate("window.werkarActiveProject.select('B')")
   expect(dlg).not_to_be_visible();launch.click()
   expect(dlg.locator('.survey-card')).to_have_count(0)
   dlg.locator('input[type=file]').set_input_files(str(download.value.path()))
   expect(dlg.locator('[role=status]')).not_to_have_text('')
   expect(dlg.locator('.survey-card')).to_have_count(0)
   page.evaluate("window.werkarActiveProject.select('A')")
   expect(dlg).not_to_be_visible();launch.click()
   expect(dlg.locator('.survey-card')).to_have_count(2)
   page.evaluate("document.getElementById('field-survey-dialog').close()")
   page.unroute('**/*',route)
   print(lang, 'project switch/import/print and source fixture passed',flush=True)
 b.close()
