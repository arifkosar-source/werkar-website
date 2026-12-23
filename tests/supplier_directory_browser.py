from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
import json
root=Path.cwd()
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
 for lang in ['tr','en','de','fr']:
  for role in ['administrator','project_manager','finance']:
   companies=[{'id':'a','name':'Example Company','status':'prospect','sector':'glass','phone':'+90 312 000 0000','fax':'+90 312 123 4567','website':'www.example.com','email':'office@example.com','version':1},{'id':'solo','name':'ZZZ Solo Firm','status':'prospect','version':1}]
   contacts=[{'id':'c','company_id':'a','first_name':'Sample','last_name':'Person','title':'Sales Manager','standard_title':'sales_manager','status':'active','email':'person@example.com','mobile':'+1 555 555 5555','phone':'+1 604 555 0101','version':1},{'id':'d','company_id':'a','first_name':'Other','last_name':'Contact','status':'active','mobile':'555 1234','version':1}]
   read=['projects','suppliers']+(['supplier_directory'] if role!='finance' else [])
   write=['supplier_directory'] if role=='administrator' else []
   def mock(route):
    path=urlparse(route.request.url).path
    if path.startswith('/api/admin/'):
     resource=path.rsplit('/',1)[-1]
     if resource=='session':return route.fulfill(json={'read':read,'write':write,'roles':[role],'name':'Test'})
     if resource=='projects':return route.fulfill(json={'projects':[{'id':'p','code':'P1','name':'Sample project','country_code':'CA','base_currency':'CAD'}]})
     if resource=='supplier_directory':
      if route.request.method=='POST':
       assert role=='administrator'
       d=route.request.post_data_json
       if d.get('name')=='New Example':assert d.get('phone')=='+903121234567' and d.get('fax')=='+16045550123'
       if d.get('id')=='c':assert 'sector' not in d and 'website' not in d and 'fax' not in d and d.get('mobile')=='+1 555 555 5555' and d.get('title')=='Updated title' and d.get('standard_title')=='other'
       target=companies if d['kind']=='company' else contacts
       if d.get('id'):
        target[:]=[x if x['id']!=d['id'] else d for x in target]
       else:
        d.update(id='new-'+str(len(target)),version=1);target.append(d)
       return route.fulfill(json={'id':d['id'],'version':1},status=201)
      return route.fulfill(json={'companies':companies,'contacts':contacts})
     return route.fulfill(json={'items':[]})
    f=root/path.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock)
   page.goto('https://example.test/management.html?lang='+lang)
   page.locator('#auth button').click()
   expect(page.locator('#panel')).to_be_visible()
   open_mobile_menu(page);nav=page.locator('[data-panel-page="supplier-directory-center"]')
   if role=='finance':
    expect(nav).to_be_hidden()
   else:
    nav.click()
    section=page.locator('#supplier-directory-center')
    expect(section).to_be_visible()
    expect(section.get_by_text('Sample Person')).to_be_visible()
    expect(section.locator('.directory-search svg[data-icon=search]')).to_be_visible()
    expect(section.locator('#directory-view-people svg[data-icon=person]')).to_be_visible()
    expect(section.locator('#directory-view-companies svg[data-icon=building]')).to_be_visible()
    assert section.locator('svg.werkar-icon').evaluate_all("(nodes)=>nodes.every(x=>x.getAttribute('aria-hidden')==='true'&&x.getAttribute('focusable')==='false')")
    for width in [320,390,1280,2048]:
     page.set_viewport_size({'width':width,'height':844})
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
     if width>=1280:
      page.evaluate('window.scrollTo(0,0)');top=page.locator('.project-sidebar').bounding_box();saved=page.locator('#project-directory').bounding_box();center=section.bounding_box();assert abs(top['width']-center['width'])<=2 and saved['y']>=top['y'] and saved['y']+saved['height']<=top['y']+top['height']+2 and center['y']>=top['y']+top['height'],(width,top,saved,center)
    page.set_viewport_size({'width':390,'height':844})
    assert section.locator('.directory-row-name').all_text_contents()==['Other Contact','Sample Person']
    expect(section.locator('a.directory-list-phone[href="tel:+15555555555"]')).to_be_visible()
    section.locator('summary').filter(has_text='Sample Person').focus();page.keyboard.press('Enter')
    expect(section.locator('#directory-person-detail')).to_be_visible()
    expect(section.locator('.directory-detail-name')).to_have_text('Sample Person')
    expect(section.locator('.directory-detail-subtitle')).to_contain_text('Sales Manager')
    linked=section.locator('#directory-person-detail .directory-linked-firm');personal=section.locator('#directory-person-detail .directory-person-fields');glass={'tr':'Cam ve cam sistemleri','en':'Glass & glazing','de':'Glas und Verglasung','fr':'Verre et vitrage'}[lang];hardware={'tr':'Donanım ve aksesuar','en':'Hardware','de':'Beschläge','fr':'Quincaillerie'}[lang];unknown={'tr':'Belirtilmemiş','en':'Unspecified','de':'Nicht angegeben','fr':'Non précisée'}[lang]
    expect(linked.locator('[data-linked-field=sector]')).to_have_text(glass);expect(linked.locator('a[href=\"mailto:office@example.com\"]')).to_be_visible();expect(linked.locator('a[href=\"tel:+903120000000\"]')).to_be_visible();expect(linked.locator('a[href=\"https://www.example.com/\"]')).to_be_visible();expect(linked).to_contain_text('+90 312 123 4567');expect(personal.locator('a[href=\"mailto:person@example.com\"]')).to_be_visible();expect(personal.locator('a[href=\"tel:+16045550101\"]')).to_be_visible();expect(personal.locator('a[href=\"mailto:office@example.com\"]')).to_have_count(0)
    for width in [320,390,1280]:
     page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':844})
    expect(section.get_by_role('link',name='WhatsApp')).to_have_count(1)
    expect(section.get_by_role('link',name='WhatsApp').locator('svg[data-icon=chat]')).to_be_visible()
    expect(section.locator('.directory-back svg[data-icon=back]')).to_be_visible()
    expect(section.locator('a[href="mailto:person@example.com"] svg[data-icon=mail]')).to_be_visible()
    expect(section.get_by_role('link',name='WhatsApp')).to_have_attribute('href','https://wa.me/15555555555')
    expect(section.locator('a[href="mailto:person@example.com"]')).to_have_attribute('href','mailto:person@example.com')
    expect(section.locator('.directory-row-detail a[href="tel:+15555555555"]')).to_be_visible()
    expect(section.locator('a[href="mailto:person@example.com"]')).to_have_text('person@example.com')
    section.locator('.directory-back').click()
    # Firm changed in the shared directory after list load; opening person again fetches latest inherited sector.
    for changed,expected in [('hardware',hardware),('',unknown),('glass',glass)]:
     companies[0]['sector']=changed;section.locator('summary').filter(has_text='Sample Person').click();expect(section.locator('#directory-person-detail .directory-linked-firm [data-linked-field=sector]')).to_have_text(expected);section.locator('.directory-back').click()
    expect(section.locator('.directory-row-name').first).to_have_text('Other Contact')
    section.locator('#directory-view-companies').click()
    expect(section.locator('#directory-view-companies')).to_have_text({'tr':'Firmaya göre','en':'By company','de':'Nach Firma','fr':'Par entreprise'}[lang]);expect(section.locator('#directory-view-people')).to_have_text({'tr':'Kişiye göre','en':'By person','de':'Nach Person','fr':'Par personne'}[lang]);expect(section.locator('.directory-firm-group .directory-firm-people .directory-row-name')).to_have_count(2);expect(section.locator('.directory-firm-group').filter(has_text='ZZZ Solo Firm')).to_be_visible()
    for width in [320,390,1280,2048]:
     page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':844})
    expect(section.locator('.directory-row-name').first).to_have_text('Example Company')
    section.locator('summary').filter(has_text='Example Company').first.click()
    expect(section.locator('a[href="https://www.example.com/"]')).to_be_visible()
    expect(section.get_by_text('+90 312 123 4567',exact=False)).to_be_visible()
    expect(section.locator('a[href="mailto:office@example.com"]')).to_have_text('office@example.com')
    for query in ['www.example.com','903121234567']:
     section.locator('input[type=search]').fill(query);expect(section.locator('.directory-row-name').first).to_have_text('Example Company')
    section.locator('#directory-view-people').click()
    translated={'tr':'Satış müdürü','en':'Sales manager','de':'Vertriebsleitung','fr':'Responsable des ventes'}[lang]
    section.locator('input[type=search]').fill(translated);expect(section.get_by_text('Sample Person',exact=True)).to_be_visible()
    for query in ['Sales Manager','15555555555','person@example.com','Sample Person']:
     section.locator('input[type=search]').fill(query)
     expect(section.get_by_text('Sample Person',exact=True)).to_be_visible()
     expect(section.get_by_text('Other Contact',exact=True)).to_have_count(0)
    section.locator('input[type=search]').fill('glass');expect(section.get_by_text('Sample Person',exact=True)).to_be_visible()
    section.locator('select').first.select_option('food');expect(section.get_by_text('Sample Person',exact=True)).to_have_count(0)
    section.locator('select').first.select_option('')
    section.locator('input[type=search]').fill('Person')
    expect(section.get_by_text('Sample Person')).to_be_visible()
    section.locator('input[type=search]').fill('none')
    expect(section.get_by_text('Sample Person')).to_have_count(0)
    section.locator('input[type=search]').fill('')
    if role=='administrator':
     section.locator(':scope > button').nth(1).click()
     scan=section.locator('.card-scan')
     expect(scan.locator('select').first).to_have_value({'tr':'tur','en':'eng','de':'deu','fr':'fra'}[lang])
     assert set(scan.locator('select').first.locator('option').evaluate_all('(nodes)=>nodes.map(x=>x.value)')) >= {'tur','eng','tur+eng'}
     assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
     scan.locator('.scan-inputs').last.locator('button').last.click()
     section.locator(':scope > button').first.click()
     form=section.locator('form')
     form.locator('[name=name]').fill('New Example')
     phone=form.locator('label[data-field=phone]')
     fax=form.locator('label[data-field=fax]')
     expect(phone.locator('select')).to_have_value('TR')
     assert phone.locator('option').count()>200
     assert phone.locator('option').evaluate_all('(nodes)=>nodes.slice(0,3).map(x=>x.value)')==['TR','CA','US']
     assert phone.locator('option').nth(3).get_attribute('value')==''
     assert phone.locator('option').evaluate_all("(nodes)=>{const names=nodes.slice(4).map(x=>x.textContent);return names.every((x,i)=>!i||names[i-1].localeCompare(x,document.documentElement.lang)<=0)}")
     phone.locator('input').fill('0312 123 45 67')
     fax.locator('input').fill('+1 604 555 0123')
     expect(fax.locator('select')).to_have_value('')
     fax.locator('select').select_option('CA')
     fax.locator('input').fill('604 555 0123')
     assert phone.locator('input').evaluate('(x)=>x.clientWidth>=230')

     form.locator('[name=website]').fill('www.example.com')
     form.locator('[type=submit]').click()
     expect(section.locator('.directory-row-name').filter(has_text='New Example')).to_be_visible()
     original=section.locator('summary').filter(has_text='Example Company').first
     if original.locator('..').get_attribute('open') is None:original.click()
     original.locator('..').locator('.directory-company > button').nth(1).click()
     dup=section.locator('form')
     dup.locator('[name=first_name]').fill('Sample')
     dup.locator('[name=last_name]').fill('Person')
     dup.locator('[name=mobile]').fill('+1 555-555-5555')
     expect(dup.locator('.directory-duplicate')).to_contain_text('Sample Person')
     dup.locator('[type=submit]').click()
     expect(dup.locator('.directory-duplicate')).to_contain_text('Sample Person')
     expect(dup).to_be_visible()
     expect(dup.locator('.directory-match-edit')).to_be_visible()
     dup.locator('button[type=button]').last.click()
     section.locator('#directory-view-people').click()
     page.set_viewport_size({'width':1280,'height':900})
     summary=section.locator('summary').filter(has_text='Sample Person');parent=summary.locator('..')
     if parent.get_attribute('open') is None:summary.click()
     companies[0]['sector']='hardware';section.locator('#directory-person-detail .directory-contact button').click()
     form=section.locator('form')
     expect(form.locator('.directory-linked-firm [data-linked-field=sector]')).to_have_text(hardware);expect(form.locator('[name=sector]')).to_have_count(0);expect(form.locator('.directory-linked-firm input,.directory-linked-firm select')).to_have_count(0)
     mobile=form.locator('label[data-field=mobile]')
     expect(mobile.locator('select')).to_have_value('')
     expect(mobile.locator('input')).to_have_value('+1 555 555 5555')
     assert mobile.locator('input').evaluate('(x)=>x.clientWidth>=215')
     expect(form.locator('[name=standard_title]')).to_have_value('sales_manager')
     form.locator('[name=title]').fill('Export Director')
     expect(form.locator('[name=standard_title]')).to_have_value('export_director')
     form.locator('[name=title]').fill('Updated title')
     expect(form.locator('[name=standard_title]')).to_have_value('')
     form.locator('[name=standard_title]').select_option('other')
     form.locator('[type=submit]').click()
     expect(section.locator('form')).to_have_count(0);assert companies[0]['sector']=='hardware'
     page.set_viewport_size({'width':390,'height':844})
     expect(section.locator('.directory-export-check')).to_have_count(0)
     section.locator(':scope > button').last.click()
     section.locator('.directory-list-row').filter(has_text='Other Contact').locator('input[type=checkbox]').check()
     transfer=section.locator('.directory-transfer')
     with page.expect_download(timeout=10000) as dl:transfer.get_by_role('button',name='vCard (.vcf)').click()
     text=dl.value.path().read_text();assert 'Other' in text and 'Sample Person' not in text and 'NOTE:' not in text
     vcf='BEGIN:VCARD\r\nVERSION:3.0\r\nN:Example;Imported;;;\r\nFN:Imported Example\r\nORG:Import Company\r\nTITLE:Director\r\nEMAIL;TYPE=WORK:imported@example.invalid\r\nEND:VCARD\r\n'
     before=len(contacts)
     transfer.locator('input[type=file]').set_input_files({'name':'synthetic.vcf','mimeType':'text/vcard','buffer':vcf.encode()})
     item=transfer.locator('.directory-import-row');expect(item).to_have_count(1);assert len(contacts)==before
     item.locator('summary').click();item.locator('button').click()
     expect(section.locator('.directory-row-name').filter(has_text='Imported Example')).to_be_visible()
     assert len(contacts)==before+1
    else:
     expect(section.locator(':scope > button')).to_have_count(1)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.unroute('**/*',mock)
   print(lang,role,'passed',flush=True)
 browser.close()
