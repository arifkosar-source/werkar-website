from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
import os
root=Path.cwd()
def project(i,status,progress):
 return {'id':i,'code':i,'name':'Synthetic '+i,'status':status,'city':'Sample','country_code':'CA','responsible':'Sample','steps':['complete','pending','unassessed','restricted','pending','unassessed','restricted'],'complete':1,'total':7,'progress':progress,'next_step':1,'supplier_count':1,'product_count':1,'missing':[],'quotes':[{'reference':'QUOTE-'+i,'status':'received'}],'orders':None,'shipments':None,'planned_arrivals':None}
projects=[project('ALPHA','active',None),project('BETA','planning',71),project('HIDDEN','archived',None)]
projects[1].update(steps=['complete']*5+['pending']*2,complete=5,next_step=5,planned_arrivals=['2027-01-04'])
capture=Path(os.environ.get('WERKAR_REPORT_SCREENSHOTS','/tmp/werkar-cockpit-demo'));capture.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for lang in ['tr','en','de','fr']:
  for width in [320,390,1280]:
   p=browser.new_page(viewport={'width':width,'height':844})
   writes=[];errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    u=urlparse(r.request.url)
    if r.request.method!='GET':
     writes.append(r.request.method);return r.abort()
    if u.netloc!='example.test':return r.abort()
    if u.path.startswith('/api/admin/'):
     name=u.path.rsplit('/',1)[-1]
     if name=='session':return r.fulfill(json={'read':['projects','quotations'],'write':[],'roles':['project_manager'],'name':'Synthetic'})
     if name=='projects':return r.fulfill(json={'projects':projects})
     if name=='project_cockpit':return r.fulfill(json={'finance_allowed':False,'projects':projects})
     return r.fulfill(json={'items':[]})
    f=root/u.path.lstrip('/')
    if f.is_file():return r.fulfill(path=str(f))
    return r.abort()
   p.route('**/*',route)
   p.goto('https://example.test/management.html?lang='+lang+'#cockpit-center')
   p.locator('#auth button').click();expect(p.locator('#cockpit-center')).to_be_visible()
   expect(p.locator('.cockpit-project-card')).to_have_count(2)
   expect(p.locator('.cockpit-ring').first).to_have_text('—')
   if lang=='tr' and width in [390,1280]:
    p.evaluate("()=>{const b=document.createElement('div');b.textContent='YALNIZCA SENTETİK TEST VERİLERİ — GERÇEK PROJE DEĞİL';b.style='padding:12px;background:#fff3c4;color:#392700;font-weight:bold;position:relative;z-index:100;';document.body.prepend(b)}")
    p.screenshot(path=str(capture/f'cockpit-{width}.png'),full_page=True)
   p.locator('[data-project-id=BETA].cockpit-project-card').click()
   expect(p.locator('#cockpit-detail')).to_contain_text('QUOTE-BETA')
   expect(p.locator('#cockpit-detail')).not_to_contain_text('QUOTE-ALPHA')
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(lang,width)
   if lang=='tr' and width in [390,1280]:p.screenshot(path=str(capture/f'cockpit-detail-{width}.png'),full_page=True)
   p.locator('#cockpit-detail').evaluate("(e)=>e.previousElementSibling.click()")
   expect(p.locator('.cockpit-project-card').first).to_be_visible()
   assert not writes and not errors,(lang,width,writes,errors)
   p.close()
 browser.close()
print('12 four-language viewport project-card tests passed')
