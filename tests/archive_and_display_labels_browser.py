from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
 labels={'tr':('Arşivlenen projeleri göster','Geri yükle','Kişi aktar'),'en':('Show archived projects','Restore','Import contacts'),'de':('Archivierte Projekte anzeigen','Wiederherstellen','Kontakte importieren'),'fr':('Afficher les projets archivés','Restaurer','Importer des contacts')}
 for lang,(archiveLabel,restore,importLabel) in labels.items():
  projects=[{'id':'archived-test','code':'WRK-5470-TEST','name':'Synthetic archived test','status':'archived','country_code':'CA','base_currency':'CAD'}, {'id':'keep-one','code':'KEEP1','name':'Keep one','status':'active','country_code':'CA','base_currency':'CAD'}, {'id':'keep-two','code':'KEEP2','name':'Keep two','status':'draft','country_code':'CA','base_currency':'CAD'}]
  companies=[{'id':'f','name':'Fiction LTD','status':'active','sector':'windows_doors','version':1}]
  contacts=[{'id':str(i),'company_id':'f','first_name':first,'last_name':last,'status':'active','version':1} for i,(first,last) in enumerate([('🇨🇳Beryl','Stone'),('🇹🇷 Adnan','Example'),('CN Celine','Legacy'),('TR Deniz','Legacy'),('AL Alex','Other'),('Trudy','Plain')])]
  requests=[];external=[];errors=[]
  def mock(route):
   u=urlparse(route.request.url);p=u.path
   if u.netloc!='example.test':external.append(u.netloc);return route.abort()
   if p.startswith('/api/admin/'):
    resource=p.rsplit('/',1)[-1];requests.append((resource,route.request.method));assert route.request.method=='GET'
    if resource=='session':return route.fulfill(json={'read':['projects','supplier_directory','suppliers'],'write':['projects','supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
    if resource=='projects':return route.fulfill(json={'projects':projects})
    if resource=='supplier_directory':return route.fulfill(json={'companies':companies,'contacts':contacts})
    return route.fulfill(json={'items':[]})
   f=root/p.lstrip('/')
   if f.is_file():return route.fulfill(path=str(f))
   return route.abort()
  page.route('**/*',mock);page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script("sessionStorage.setItem('werkar.activeProject','archived-test')")
  page.goto('https://example.test/management.html?lang='+lang);page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
  picker=page.locator('#project-picker-items');saved=page.locator('#project-directory-items');toggle=page.locator('#project-show-archived');summary=page.locator('#project-picker-current')
  expect(summary).to_contain_text('Keep one');expect(toggle).not_to_be_checked();expect(page.locator('#project-show-archived-label')).to_have_text(archiveLabel);expect(picker.locator('button')).to_have_count(2);expect(saved.locator('button')).to_have_count(2);expect(saved.locator('[data-project-id=archived-test]')).to_have_count(0)
  page.locator("#project-directory-summary").click();toggle.check();expect(saved.locator('button')).to_have_count(3);expect(picker.locator('button')).to_have_count(2);saved.locator('[data-project-id=archived-test]').click();expect(summary).to_contain_text('Synthetic archived test');expect(page.locator('#project-lifecycle-controls').get_by_role('button',name=restore,exact=True)).to_be_visible();assert page.evaluate('window.werkarActiveProject.get()')=='archived-test'
  page.locator("#project-directory-summary").click();toggle.uncheck();expect(summary).to_contain_text('Keep one');expect(saved.locator('button')).to_have_count(2);assert sorted(saved.locator('button').evaluate_all('(nodes)=>nodes.map(x=>x.dataset.projectId)'))==['keep-one','keep-two']
  page.locator('#project-directory-summary').click();page.locator('#management-menu-toggle').click();page.locator('[data-panel-page="supplier-directory-center"]').click();section=page.locator('#supplier-directory-center');expect(section).to_be_visible()
  expected=page.evaluate("()=>['Beryl Stone','Adnan Example','Celine Legacy','Deniz Legacy','AL Alex Other','Trudy Plain'].sort(new Intl.Collator(document.documentElement.lang,{sensitivity:'base',numeric:true}).compare)")
  assert section.locator('.directory-row-name').all_text_contents()==expected;assert set(section.locator('.directory-letter').all_text_contents())==set('ABCDT')
  section.locator('summary').filter(has_text='Adnan Example').click();expect(section.locator('.directory-detail-name')).to_have_text('Adnan Example');expect(section.locator('.directory-original-name')).to_contain_text('🇹🇷 Adnan Example');section.locator('.directory-back').click();section.locator('#directory-view-companies').click();assert section.locator('.directory-firm-people .directory-row-name').all_text_contents()==expected;section.locator('#directory-view-people').click()
  section.locator('.directory-search input').fill('🇹🇷 Adnan');expect(section.locator('.directory-row-name')).to_have_text('Adnan Example');section.locator('.directory-search input').fill('')
  section.get_by_role('button',name=importLabel,exact=True).click();section.locator('.directory-list-row').filter(has_text='Adnan Example').locator('.directory-export-check input').check()
  with page.expect_download() as download:section.get_by_role('button',name='vCard (.vcf)').click()
  text=download.value.path().read_text();assert '🇹🇷 Adnan' in text and '🇨🇳Beryl' not in text
  assert not external and not errors and all(method=='GET' for _,method in requests),(external,errors);page.unroute('**/*',mock)
 print('4 locales: archived test hidden from normal lists; initial archived selection falls back; opt-in restore visible, other two unchanged; TR/CN display-only names sorted A/B, original detail/search/export preserved, no writes')
 browser.close()
