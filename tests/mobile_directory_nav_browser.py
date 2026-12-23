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
   requests=[];errors=[];project_rows=[{'id':str(i),'code':('WRK-TEST-VERY-LONG-IDENTIFIER-DEMO-7-UNCHANGED' if i==7 else 'DEMO-'+str(i)),'name':'Synthetic project '+str(i),'country_code':'CA','base_currency':'CAD','status':'archived' if i==8 else 'active'} for i in range(25)]
   def mock(route):
    u=urlparse(route.request.url);path=u.path
    if u.netloc!='example.test':return route.abort()
    if path.startswith('/api/admin/'):
     resource=path.rsplit('/',1)[-1];requests.append((resource,route.request.method))
     assert route.request.method=='GET'
     if resource=='session':return route.fulfill(json={'read':read,'write':write,'roles':[role],'name':'Synthetic User'})
     if resource=='projects':return route.fulfill(json={'projects':project_rows})
     if resource=='supplier_directory':
      assert role!='finance';return route.fulfill(json={'companies':[{'id':'firm','name':'Fiction LTD','status':'prospect','version':1}],'contacts':[]})
     return route.fulfill(json={'items':[]})
    f=root/path.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock);page.on('pageerror',lambda e:errors.append(str(e)))
   page.set_viewport_size({'width':390,'height':844});page.goto('https://example.test/management.html?lang='+lang);page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
   nav=page.locator('#management-nav');toggle=page.locator('#management-menu-toggle');picker=page.locator('#project-picker');directory=nav.locator('[data-panel-page="supplier-directory-center"]')
   expect(picker).to_be_visible();assert picker.evaluate('(x)=>x.nextElementSibling.id')=='management-nav';expect(toggle).to_be_visible();expect(toggle).to_have_attribute('aria-expanded','false');expect(nav).to_be_hidden();assert toggle.evaluate('(x)=>x.closest("header")!==null')
   disclosure=picker.locator('details');summary=picker.locator('summary');current=picker.locator('#project-picker-current');expect(disclosure).not_to_have_attribute('open','');expect(picker.locator('#project-picker-items button')).to_have_count(24);expect(picker.locator('#project-picker-items')).to_be_hidden()
   assert current.inner_text().startswith('Synthetic project')
   page.evaluate("window.werkarActiveProject.select('')");expect(current).to_have_text({'tr':'Aktif Proje Seç','en':'Choose active project','de':'Aktives Projekt wählen','fr':'Choisir le projet actif'}[lang]);expect(disclosure).not_to_have_attribute('open','')
   summary.focus();page.keyboard.press('Enter');expect(disclosure).to_have_attribute('open','');expect(picker.locator('#project-picker-items button').last).to_be_visible();picker.locator('[data-project-id="7"]').click();expect(current).to_contain_text('DEMO-7');assert current.inner_text().startswith('Synthetic project 7');assert 'WRK-TEST-VERY-LONG-IDENTIFIER-DEMO-7-UNCHANGED' in current.get_attribute('title');code=page.locator('#project-directory-items [data-project-id=\"7\"] .project-list-code');expect(code).to_have_attribute('title','WRK-TEST-VERY-LONG-IDENTIFIER-DEMO-7-UNCHANGED');assert code.evaluate('(x)=>getComputedStyle(x).textOverflow')=='ellipsis';expect(current).to_contain_text({'tr':'Devam Ediyor','en':'active','de':'Aktiv','fr':'Actif'}[lang]);expect(disclosure).not_to_have_attribute('open','');assert summary.evaluate('(x)=>document.activeElement===x');page.locator('#project-directory-summary').click();page.locator('#project-search').fill('WRK-TEST-VERY-LONG-IDENTIFIER-DEMO-7-UNCHANGED');expect(page.locator('#project-directory-items button')).to_have_count(1);page.locator('#project-search').fill('');page.locator('#project-directory-summary').click()
   toggle.click();expect(toggle).to_have_attribute('aria-expanded','true');expect(nav).to_be_visible()
   if role=='finance':
    expect(directory).to_be_hidden();page.evaluate("location.hash='supplier-directory-center'");expect(page.locator('#route-status')).to_contain_text('403');expect(page.locator('#supplier-directory-center')).to_be_hidden();assert not any(x[0]=='supplier_directory' for x in requests)
   else:
    expect(directory).to_be_visible();expect(directory).to_have_text({'tr':'Tedarikçi iletişim rehberi','en':'Supplier contact directory','de':'Lieferantenkontakte','fr':'Annuaire fournisseurs'}[lang],use_inner_text=True)
    for width in [320,390]:
     page.set_viewport_size({'width':width,'height':844});expect(directory).to_be_visible();assert nav.evaluate("x=>x.firstElementChild.contains(x.querySelector('[data-panel-page=supplier-directory-center]'))")
     box=directory.bounding_box();whole=nav.bounding_box();assert box['y']+box['height']<420,(lang,role,width,box);assert box['width']>=whole['width']-2 and box['height']>=44
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
     assert directory.evaluate('(x)=>getComputedStyle(x).color')=='rgb(255, 255, 255)'
    page.set_viewport_size({'width':1280,'height':844});expect(toggle).to_be_hidden();expect(nav).to_be_visible();expect(picker).to_be_visible();assert picker.evaluate('(x)=>x.nextElementSibling.id')=='management-nav';assert nav.evaluate("x=>x.firstElementChild.contains(x.querySelector('[data-panel-page=supplier-directory-center]'))");assert nav.evaluate("x=>Array.from(x.querySelectorAll('[data-panel-page],[data-operational-link]')).slice(0,3).map(b=>b.dataset.panelPage||b.dataset.operationalLink).join(',')")=='supplier-directory-center,entry-center,new-project';assert nav.evaluate('(x)=>getComputedStyle(x).flexDirection')=='row';assert directory.bounding_box()['y']<350 and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':844});expect(toggle).to_be_visible();expect(nav).to_be_hidden();toggle.click();directory.focus();page.keyboard.press('Escape');expect(nav).to_be_hidden();assert toggle.evaluate('(x)=>document.activeElement===x');toggle.click();directory.click();expect(page).to_have_url('https://example.test/management.html?lang='+lang+'#supplier-directory-center');expect(page.locator('#supplier-directory-center')).to_be_visible();expect(picker).to_be_visible();expect(disclosure).not_to_have_attribute('open','');expect(current).to_contain_text('DEMO-7');expect(directory).to_have_attribute('aria-current','page');expect(nav).to_be_hidden();expect(toggle).to_have_attribute('aria-expanded','false')
    scan=page.locator('#directory-scan-card')
    if role in ['administrator','procurement']:
     expect(scan).to_be_visible();scan.click();expect(page.locator('.card-scan .scan-camera-label')).to_be_visible();expect(page.locator('.card-scan .scan-file-label')).to_be_visible()
    else:expect(scan).to_have_count(0)
    page.go_back();expect(page.locator('#entry-center')).to_be_visible();expect(picker).to_be_visible();expect(current).to_contain_text('DEMO-7');expect(directory).not_to_have_attribute('aria-current','page')
    # Direct hash on a fresh authorization must open only the permitted directory.
    page.goto('https://example.test/management.html?lang='+lang+'&direct=1#supplier-directory-center');page.locator('#auth button').click();expect(page.locator('#supplier-directory-center')).to_be_visible();expect(directory).to_have_attribute('aria-current','page');expect(current).to_contain_text('DEMO-7');assert any(x[0]=='supplier_directory' for x in requests)
    project_rows=[];page.goto('https://example.test/management.html?lang='+lang+'&empty=1#supplier-directory-center');page.locator('#auth button').click();expect(page.locator('#supplier-directory-center')).to_be_visible();expect(picker).to_be_visible();expect(current).to_have_text({'tr':'Aktif Proje Seç','en':'Choose active project','de':'Aktives Projekt wählen','fr':'Choisir le projet actif'}[lang]);expect(disclosure).not_to_have_attribute('open','');expect(toggle).to_be_visible();expect(nav).to_be_hidden()
   assert not errors,errors;page.unroute('**/*',mock)
 print('16 locale/role scenarios: compact active project first, 25 project choices on demand, selected/unselected/empty, mobile header hamburger collapsed/vertical/dismiss, first directory, 320/390 no overflow, desktop full-width horizontal menu, back/direct hash and scanner write gate; finance denied with zero directory requests')
 browser.close()
