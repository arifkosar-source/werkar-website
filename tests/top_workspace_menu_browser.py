from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':1280,'height':844})
 for lang in ['tr','en','de','fr']:
  for role in ['administrator','project_manager']:
   page.set_viewport_size({'width':1280,'height':844})
   errors=[];writes=[];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   project={'id':'p','code':'TEST-P','name':'Synthetic Fixed Project','status':'active','country_code':'CA','base_currency':'CAD'}
   suppliers=[{'id':'a','name':'Synthetic Alpha','status':'approved','city':'Alpha City','country_code':'CA'}, {'id':'b','name':'Synthetic Beta','status':'pending','city':'Beta City','country_code':'TR'}]
   def mock(route):
    u=urlparse(route.request.url);p=u.path
    if u.netloc!='example.test':external.append(u.netloc);return route.abort()
    if p.startswith('/api/admin/'):
     if route.request.method!='GET':writes.append(route.request.method);return route.abort()
     resource=p.rsplit('/',1)[-1]
     if resource=='session':return route.fulfill(json={'read':['projects','suppliers','products','supplier_directory'],'write':['suppliers','projects'] if role=='administrator' else [],'roles':[role],'name':'Synthetic User'})
     if resource=='projects':return route.fulfill(json={'projects':[project]})
     if resource=='suppliers':return route.fulfill(json={'items':suppliers})
     if resource=='supplier_directory':return route.fulfill(json={'companies':[],'contacts':[]})
     return route.fulfill(json={'items':[]})
    f=root/p.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock)
   page.goto('https://example.test/management.html?lang='+lang)
   page.locator('#auth button').click()
   expect(page.locator('#panel')).to_be_visible()
   nav=page.locator('#management-nav')
   context=page.locator('#project-picker-current')
   expect(context).to_contain_text(project['name'])
   projects=nav.locator('[data-menu-group=project]')
   operations=nav.locator('[data-menu-group=operations]')
   projects.locator('summary').click();expect(projects).to_have_attribute('open','')
   label={'tr':'Yeni proje oluştur','en':'Create new project','de':'Neues Projekt erstellen','fr':'Créer un nouveau projet'}[lang]
   expect(projects.locator('[data-operational-link=new-project]')).to_have_text(label)
   expect(page.locator('[data-operational-page=new-project] h2')).to_contain_text(label)
   operations.locator('summary').click();expect(projects).not_to_have_attribute('open','')
   operations.locator('[data-operational-link=suppliers]').click()
   expect(page.locator('#route-status')).to_be_hidden()
   expect(context).to_contain_text(project['name'])
   expect(page.locator('#supplier-context-toolbar')).to_be_visible()
   assert page.locator('#panel').evaluate("(p)=>getComputedStyle(p).gridTemplateColumns.split(' ').length")==1
   active=page.locator('#supplier-active-sidebar');saved=page.locator('#supplier-saved-sidebar')
   expect(saved).to_have_attribute('open','')
   expect(saved.locator('#supplier-directory button')).to_have_count(2)
   expect(page.locator('#suppliers-form')).to_be_hidden()
   createLabel={'tr':'Yeni tedarikçi oluştur','en':'Create new supplier','de':'Neuen Lieferanten erstellen','fr':'Créer un nouveau fournisseur'}[lang]
   expect(saved.locator('#supplier-create')).to_have_text(createLabel)
   saved.locator('summary').click()
   for width in [1280,390,320]:
    page.set_viewport_size({'width':width,'height':844})
    active.locator('summary').click();expect(active.locator('button')).to_have_count(1)
    active.locator('button').click();expect(active).not_to_have_attribute('open','')
    expect(page.locator('#supplier-banner')).to_contain_text('Synthetic Alpha')
    saved.locator('summary').click();expect(saved).to_have_attribute('open','')
    expect(saved.locator('#supplier-directory button')).to_have_count(2)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(lang,role,width)
    saved.locator('#supplier-search').fill('Beta');expect(saved.locator('#supplier-directory button')).to_have_count(1)
    saved.locator('#supplier-directory button').click();expect(saved).not_to_have_attribute('open','')
    expect(page.locator('#supplier-banner')).to_contain_text('Synthetic Beta')
    expect(context).to_contain_text(project['name'])
    saved.locator('summary').click();saved.locator('#supplier-search').fill('');expect(saved.locator('#supplier-directory button')).to_have_count(2)
    saved.locator('#supplier-search').press('Escape');expect(saved).not_to_have_attribute('open','')
    assert saved.locator('summary').evaluate('(x)=>document.activeElement===x')
   if role=='administrator':
    saved.locator('summary').click();saved.locator('#supplier-create').click();expect(saved).not_to_have_attribute('open','');expect(page.locator('#suppliers-form')).to_be_visible()
   else:expect(saved.locator('#supplier-create')).to_be_hidden()
   page.set_viewport_size({'width':1280,'height':844})
   nav.locator('[data-panel-page=supplier-directory-center]').click()
   expect(page.locator('#supplier-directory-center')).to_be_visible();expect(context).to_contain_text(project['name'])
   assert not errors and not external and not writes,(lang,role,errors,external,writes)
   page.unroute('**/*',mock)
 print('8 locale/role cases: menu groups exclusive, full-width supplier workspace, active project retained, active/saved supplier popovers at 1280/390/320, search/selection/Escape, new-supplier permission and no writes')
 browser.close()
