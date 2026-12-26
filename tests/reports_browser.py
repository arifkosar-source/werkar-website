from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse,parse_qs
import os
root=Path.cwd()
project={'id':'alpha','name':'Synthetic Alpha','code':'TEST-A','status':'active','country_code':'CA','base_currency':'CAD'}
report={'currency':'CAD','rows':[{'type':'product','estimatedCount':1,'actualCount':1,'estimated':'10.00','actual':'11.00','variance':'1.00','missing':0}],'missing':[],'from':'2026-01-01','to':'2026-01-31','generated_at':'2026-12-26T00:00:00Z'}
capture=Path(os.environ.get('WERKAR_REPORT_SCREENSHOTS','/tmp/werkar-cockpit-demo'))
capture.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for lang in ['tr','en','de','fr']:
  for width in [320,390,1280]:
   p=b.new_page(viewport={'width':width,'height':844},accept_downloads=True);errors=[];calls=[];writes=[];p.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    u=urlparse(r.request.url)
    if r.request.method!='GET':writes.append(r.request.method);return r.abort()
    if u.netloc!='example.test':return r.abort()
    if u.path.startswith('/api/admin/'):
     resource=u.path.rsplit('/',1)[-1]
     if resource=='session':return r.fulfill(json={'read':['projects','dashboard','cost_report','quotations','quotation_totals'],'write':[],'roles':['administrator'],'name':'Synthetic User'})
     if resource=='projects':return r.fulfill(json={'projects':[project]})
     if resource=='dashboard' and 'view=performance' in u.query:return r.fulfill(json={'projects':[{'code':'TEST-A','name':'Synthetic Alpha','status':'active','quotation_count':1,'order_count':0,'overdue_count':0},{'code':'TEST-B','name':'Synthetic Beta','status':'active','quotation_count':2,'order_count':1,'overdue_count':1}],'suppliers':[{'name':'Synthetic Supplier','country_code':'CA','quotation_count':1,'order_count':0,'measured':0,'overdue_departures':0}],'expired_quotations':0,'unresolved_document_records':0,'as_of':'2026-12-26','limit':500})
     if resource=='cost_report' or resource=='dashboard' and 'view=finance' in u.query:
      calls.append((resource,parse_qs(u.query)));return r.fulfill(json=report)
     return r.fulfill(json={'items':[]})
    f=root/u.path.lstrip('/')
    if f.is_file():return r.fulfill(path=str(f))
    return r.abort()
   p.route('**/*',route);p.goto('https://example.test/management.html?lang='+lang+'#reports');p.locator('#auth button').click()
   expect(p.locator('#performance-report')).to_be_visible();expect(p.locator('#finance-report')).to_be_visible()
   expect(p.locator('#compare-form')).to_be_visible()
   p.locator('#performance-refresh').click();expect(p.locator('#performance-projects tr')).to_have_count(2)
   p.locator('#performance-projects-filter').fill('TEST-B');expect(p.locator('#performance-projects tr:not([hidden])')).to_have_count(1)
   p.locator('#performance-projects-filter').fill('');expect(p.locator('#performance-projects tr:not([hidden])')).to_have_count(2)
   for form in ['cost-report-form','finance-form']:
    f=p.locator('#'+form);f.locator('[name=from]').fill('2026-01-01');f.locator('[name=to]').fill('2026-01-31')
    if form=='cost-report-form':f.locator('[name=project_id]').select_option('alpha')
    f.locator('button:not([type=button])').click()
   expect(p.locator('#finance-export')).to_be_enabled()
   expect(p.locator('#cost-report-rows tr')).to_have_count(1)
   assert len(calls)==2 and all(c[1]['from']==['2026-01-01'] and c[1]['to']==['2026-01-31'] for c in calls),calls
   with p.expect_download() as dl:p.locator('#finance-export').click()
   assert '2026-01-01' in dl.value.path().read_text('utf-8-sig')
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(lang,width)
   assert not errors and not writes,(lang,width,errors,writes)
   if lang=='tr' and width in [390,1280]:
    p.evaluate("()=>{const b=document.createElement('div');b.textContent='YALNIZCA SENTETİK TEST VERİLERİ — GERÇEK PROJE DEĞİL';b.style='padding:12px;background:#fff3c4;color:#392700;font-weight:bold;position:relative;z-index:100;';document.body.prepend(b)}")
    p.evaluate('window.scrollTo(0,0)');p.wait_for_timeout(200);p.screenshot(path=str(capture/f'reports-{width}.png'),full_page=True)
   p.close()
 b.close()
print('12 report browser cases; scope, dates, filtered rows and CSV verified')
