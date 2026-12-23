from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844})
 for lang in ['tr','en','de','fr']:
  for role in ['administrator','procurement','project_manager','finance']:
   read=['projects','suppliers','products','product_compliance','fx_rates','cost_report','shipments','quotation_decisions']+(['supplier_directory'] if role!='finance' else [])
   write=['supplier_directory','projects'] if role in ['administrator','procurement'] else []
   requests=[];errors=[]
   def mock(route):
    u=urlparse(route.request.url);path=u.path
    if u.netloc!='example.test':return route.abort()
    if path.startswith('/api/admin/'):
     resource=path.rsplit('/',1)[-1];requests.append((resource,route.request.method))
     assert route.request.method=='GET'
     if resource=='session':return route.fulfill(json={'read':read,'write':write,'roles':[role],'name':'Synthetic User'})
     if resource=='projects':return route.fulfill(json={'projects':[{'id':str(i),'code':'DEMO-'+str(i),'name':'Synthetic project '+str(i),'country_code':'CA','base_currency':'CAD'} for i in range(25)]})
     if resource=='supplier_directory':
      assert role!='finance';return route.fulfill(json={'companies':[{'id':'firm','name':'Fiction LTD','status':'prospect','version':1}],'contacts':[]})
     return route.fulfill(json={'items':[]})
    f=root/path.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock);page.on('pageerror',lambda e:errors.append(str(e)))
   page.set_viewport_size({'width':390,'height':844});page.goto('https://example.test/management.html?lang='+lang);page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
   nav=page.locator('#management-nav');picker=page.locator('#project-picker');directory=nav.locator('[data-panel-page="supplier-directory-center"]')
   expect(picker).to_be_visible();assert nav.evaluate('(x)=>x.nextElementSibling.id')=='project-picker'
   if role=='finance':
    expect(directory).to_be_hidden();page.evaluate("location.hash='supplier-directory-center'");expect(page.locator('#route-status')).to_contain_text('403');expect(page.locator('#supplier-directory-center')).to_be_hidden();assert not any(x[0]=='supplier_directory' for x in requests)
   else:
    expect(directory).to_be_visible();expect(directory).to_have_text({'tr':'Tedarikçi iletişim rehberi','en':'Supplier contact directory','de':'Lieferantenkontakte','fr':'Annuaire fournisseurs'}[lang],use_inner_text=True)
    for width in [320,390]:
     page.set_viewport_size({'width':width,'height':844});expect(directory).to_be_visible();assert nav.evaluate("x=>x.firstElementChild.contains(x.querySelector('[data-panel-page=supplier-directory-center]'))")
     box=directory.bounding_box();whole=nav.bounding_box();assert box['y']+box['height']<350,(lang,role,width,box);assert box['width']>=whole['width']-2 and box['height']>=44
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
     assert directory.evaluate('(x)=>getComputedStyle(x).color')=='rgb(255, 255, 255)'
    page.set_viewport_size({'width':1280,'height':844});expect(picker).to_be_visible();assert nav.evaluate('(x)=>x.nextElementSibling.id')=='project-picker';assert nav.evaluate("x=>x.firstElementChild.contains(x.querySelector('[data-panel-page=supplier-directory-center]'))");assert nav.evaluate("x=>Array.from(x.querySelectorAll('[data-panel-page],[data-operational-link]')).slice(0,3).map(b=>b.dataset.panelPage||b.dataset.operationalLink).join(',')")=='supplier-directory-center,entry-center,new-project';assert nav.evaluate('(x)=>getComputedStyle(x).flexDirection')=='column';assert directory.bounding_box()['y']<350 and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':844});directory.click();expect(page).to_have_url('https://example.test/management.html?lang='+lang+'#supplier-directory-center');expect(page.locator('#supplier-directory-center')).to_be_visible();expect(picker).to_be_hidden();expect(directory).to_have_attribute('aria-current','page')
    scan=page.locator('#directory-scan-card')
    if role in ['administrator','procurement']:
     expect(scan).to_be_visible();scan.click();expect(page.locator('.card-scan .scan-camera-label')).to_be_visible();expect(page.locator('.card-scan .scan-file-label')).to_be_visible()
    else:expect(scan).to_have_count(0)
    page.go_back();expect(page.locator('#entry-center')).to_be_visible();expect(picker).to_be_visible();expect(directory).not_to_have_attribute('aria-current','page')
    # Direct hash on a fresh authorization must open only the permitted directory.
    page.goto('https://example.test/management.html?lang='+lang+'&direct=1#supplier-directory-center');page.locator('#auth button').click();expect(page.locator('#supplier-directory-center')).to_be_visible();expect(directory).to_have_attribute('aria-current','page');assert any(x[0]=='supplier_directory' for x in requests)
   assert not errors,errors;page.unroute('**/*',mock)
 print('16 locale/role scenarios: mobile first full-width directory, nav before 25-project list, 320/390 no overflow, desktop same first vertical order, back/direct hash and scanner write gate; finance denied with zero directory requests')
 browser.close()
