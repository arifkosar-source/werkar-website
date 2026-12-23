from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844})
 for language in ['tr','en','de','fr']:
  for role in ['administrator','procurement','project_manager','finance']:
   read=['projects','suppliers']+(['supplier_directory','supplier_resources'] if role!='finance' else [])
   write=['supplier_directory','supplier_resources'] if role in ['administrator','procurement'] else []
   companies=[{'id':'a','name':'Alpha Example','status':'prospect','version':1},{'id':'b','name':'Bravo Example','status':'passive','version':1}]
   items=[{'id':'r','company_id':'a','kind':'catalog','title':'Original catalog','target_kind':'https','target':'https://example.invalid/catalog','edition':'2026','source':'existing','status':'active','version':1},{'id':'b1','company_id':'b','kind':'technical','title':'Other company resource','target_kind':'catalog_ref','target':'maker/technical-2026','edition':'','source':'manual','status':'active','version':1}]
   requests=[];posts=[];external=[];hold=[];delay=False
   def mock(route):
    u=urlparse(route.request.url);path=u.path
    if u.netloc!='example.test' and u.scheme in ('http','https'):external.append(u.netloc);return route.abort()
    if path.startswith('/api/admin/'):
     resource=path.rsplit('/',1)[-1]
     if resource=='session':return route.fulfill(json={'read':read,'write':write,'roles':[role],'name':'Test'})
     if resource=='projects':return route.fulfill(json={'projects':[{'id':'p','code':'P1','name':'Sample project','country_code':'CA','base_currency':'CAD'}]})
     if resource=='supplier_directory':return route.fulfill(json={'companies':companies,'contacts':[]})
     if resource=='supplier_resources':
      company=parse_qs(u.query)['company_id'][0];requests.append((company,route.request.method))
      if route.request.method=='POST':
       d=route.request.post_data_json;posts.append(d);assert role in ['administrator','procurement'] and d['company_id']==company
       if d['title']=='Duplicate':return route.fulfill(status=409,json={'code':'resource-duplicate','existingId':'r'})
       if d['title']=='Stale':return route.fulfill(status=409,json={'code':'resource-revision-conflict'})
       if d.get('id'):
        assert d['version']==1 and d['id']=='r';items[:]=[dict(d,version=2) if x['id']=='r' else x for x in items];return route.fulfill(status=200,json={'id':'r','version':2})
       d.update(id='new',version=1);items.append(d);return route.fulfill(status=201,json={'id':'new','version':1})
      if delay:hold.append(route);return
      # Malicious/unexpected other-company row deliberately returned, UI must filter.
      return route.fulfill(json={'items':items})
     return route.fulfill(json={'items':[]})
    f=root/path.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock);page.goto('https://example.test/management.html?lang='+language);page.locator('#auth button').click()
   open_mobile_menu(page);nav=page.locator('[data-panel-page="supplier-directory-center"]')
   if role=='finance':
    expect(nav).to_be_hidden();assert not requests
   else:
    nav.click();section=page.locator('#supplier-directory-center');section.locator('#directory-view-companies').click()
    section.locator('summary').filter(has_text='Alpha Example').first.click()
    resource=section.locator('.supplier-resource-details').first
    expect(resource).to_be_visible();assert not requests
    resource.locator('summary').click();expect(resource.locator('.supplier-resource-row')).to_have_count(1)
    expect(resource.locator('summary')).to_contain_text('(1)')
    expect(resource.locator('a')).to_have_attribute('href','https://example.invalid/catalog')
    expect(resource.locator('a')).to_have_attribute('rel','noopener noreferrer')
    expect(resource).not_to_contain_text('Other company resource');assert not external
    for width in [320,390,1280]:
     page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':844})
    controls=resource.locator('.supplier-resource-content>.supplier-resource-controls')
    if role=='project_manager':
     expect(controls.locator('button')).to_have_count(1);expect(resource.locator('.supplier-resource-row button')).to_have_count(0);assert not posts
    else:
     controls.locator('button').nth(1).click();form=resource.locator('form')
     form.locator('[name=title]').fill('New technical reference');form.locator('[name=kind]').select_option('technical');form.locator('[name=target_kind]').select_option('catalog_ref');form.locator('[name=target]').fill('../private');form.locator('button[type=submit]').click();assert not posts
     form.locator('[name=target]').fill('maker/2027');form.locator('[name=edition]').fill('2027');form.locator('button[type=submit]').click();expect(resource.locator('.supplier-resource-row')).to_have_count(2);expect(resource.locator('summary')).to_contain_text('(2)')
     assert len(posts)==1 and posts[0]['target']=='maker/2027'
     card=resource.locator('.supplier-resource-row').filter(has_text='Original catalog');card.locator('button').click()
     form.locator('[name=status]').select_option('archived');form.locator('button[type=submit]').click()
     expect(resource.locator('summary')).to_contain_text('(1)');expect(resource.locator('.supplier-resource-row')).to_have_count(2);expect(card.locator('a')).to_have_count(0)
     assert len(posts)==2
     controls.locator('button').nth(1).click();form.locator('[name=title]').fill('Duplicate');form.locator('[name=target]').fill('https://example.invalid/catalog');form.locator('button[type=submit]').click()
     expect(form).to_have_count(0);expect(controls.locator('button').nth(1)).to_be_disabled()
     assert len(posts)==3;controls.locator('button').first.click();expect(controls.locator('button').nth(1)).to_be_enabled()
     resource.locator('.supplier-resource-row').filter(has_text='Original catalog').locator('button').click();form.locator('[name=title]').fill('Stale');form.locator('button[type=submit]').click()
     expect(form).to_have_count(0);expect(controls.locator('button').nth(1)).to_be_disabled();assert len(posts)==4
     controls.locator('button').first.click();expect(controls.locator('button').nth(1)).to_be_enabled()
    resource.locator('summary').click();delay=True;resource.locator('summary').click()
    page.wait_for_timeout(200)
    page.locator('#logout').click()
    if hold:
     try:hold[-1].fulfill(json={'items':items})
     except:pass
    expect(section.locator('.supplier-resource-row')).to_have_count(0)
    assert not external
   page.unroute_all(behavior='ignoreErrors')
 print('supplier resource management: 16 locale/role scenarios, scoped GET, explicit metadata create/archive, duplicate stop, inert link, no external, logout stale response ignored')
 browser.close()
