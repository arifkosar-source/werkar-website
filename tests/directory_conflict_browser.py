"""Mock two-user race loser: private UI must show only current authorized candidate."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=b.new_page(viewport={'width':390,'height':844})
 for lang in ['tr','en','de','fr']:
  companies=[dict(id='a',name='Example Company',status='active',version=1)]
  contacts=[];attempts=[]
  def mock(r):
   path=urlparse(r.request.url).path
   if path.startswith('/api/admin/'):
    resource=path.rsplit('/',1)[-1]
    if resource=='session':return r.fulfill(json=dict(read=['projects','suppliers','supplier_directory'],write=['supplier_directory'],roles=['administrator'],name='Test'))
    if resource=='projects':return r.fulfill(json={'projects':[]})
    if resource=='supplier_directory':
     if r.request.method=='GET':return r.fulfill(json=dict(companies=companies,contacts=contacts))
     d=r.request.post_data_json;attempts.append(d)
     if d.get('id')=='winner':return r.fulfill(status=409,json={'error':'Record changed; reload before editing'})
     if d['kind']=='company':
      if d['name']=='Partial Company':
       companies.append(dict(id='partial-company',name=d['name'],status='prospect',version=1));return r.fulfill(status=201,json={'id':'partial-company','version':1})
      winner=dict(id='firm-winner-'+str(len(attempts)),name=d['name'],status='prospect',version=4); companies.append(winner)
      return r.fulfill(status=409,json={'code':'directory-company-duplicate','existingId':winner['id'],'error':'Duplicate'})
     winner=dict(id='winner' if d['first_name']=='Race' else 'winner-'+str(len(attempts)),company_id=d['company_id'],first_name=d['first_name'],last_name=d['last_name'],title='Winning revision',status='active',version=3);contacts.append(winner)
     return r.fulfill(status=409,json={'code':'directory-person-duplicate','existingId':winner['id'],'error':'Duplicate'})
    return r.fulfill(json={'items':[]})
   f=root/path.lstrip('/')
   if f.is_file():return r.fulfill(path=str(f))
   r.abort()
  page.route('**/*',mock)
  page.goto('https://example.test/management.html?lang='+lang)
  page.locator('#auth button').click();open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click()
  sec=page.locator('#supplier-directory-center');sec.locator('#directory-view-companies').click()
  sec.locator('summary').filter(has_text='Example Company').click()
  sec.locator('.directory-company > button').nth(1).click()
  form=sec.locator('.directory-editor');form.locator('[name=first_name]').fill('Race');form.locator('[name=last_name]').fill('Winner')
  form.locator('[type=submit]').click()
  conflict=sec.locator('.directory-conflict-edit');expect(conflict).to_contain_text('Race Winner')
  expect(form.locator('[type=submit]')).to_be_disabled();assert len(attempts)==1
  conflict.click();expect(form.locator('[name=title]')).to_have_value('Winning revision')
  form.locator('[name=title]').fill('Stale attempted edit');form.locator('[type=submit]').click()
  expect(conflict).to_contain_text('Race Winner');expect(form.locator('[type=submit]')).to_be_disabled()
  conflict.click();expect(form.locator('[name=title]')).to_have_value('Winning revision')
  # Company conflict: a newly created company by another user is not implicitly reused.
  sec.locator(':scope > button').first.click();form.locator('[name=name]').fill('Race Company');form.locator('[type=submit]').click()
  expect(conflict).to_contain_text('Race Company');expect(form.locator('[type=submit]')).to_be_disabled()
  conflict.click();expect(form.locator('[name=name]')).to_have_value('Race Company');assert len(attempts)==3
  # CSV/VCF import race must stop at company conflict, show existing company, no contact POST.
  sec.locator(':scope > button').last.click();transfer=sec.locator('.directory-transfer')
  vcf='BEGIN:VCARD\r\nVERSION:3.0\r\nN:Example;Import;;;\r\nFN:Import Example\r\nORG:New Import Company\r\nEMAIL;TYPE=WORK:import@example.invalid\r\nEND:VCARD\r\n'
  transfer.locator('input[type=file]').set_input_files({'name':'synthetic.vcf','mimeType':'text/vcard','buffer':vcf.encode()})
  item=transfer.locator('.directory-import-row');item.locator('summary').click();item.locator('button').click()
  expect(item.locator('.directory-conflict-edit')).to_contain_text('New Import Company')
  assert len(attempts)==4 and attempts[-1]['kind']=='company'
  expect(item.locator('button').first).to_be_disabled()
  item.locator('.directory-conflict-edit').click();expect(form.locator('[name=name]')).to_have_value('New Import Company')
  transfer.locator('input[type=file]').set_input_files({'name':'partial.vcf','mimeType':'text/vcard','buffer':vcf.replace('New Import Company','Partial Company').replace('Import Example','Partial Example').replace('N:Example;Import','N:Example;Partial').encode()})
  item=transfer.locator('.directory-import-row');item.locator('summary').click();item.locator('button').click()
  expect(item.locator('.directory-conflict-edit')).to_have_count(2)
  expect(item.locator('.directory-conflict-edit').first).to_contain_text('Partial Example')
  expect(item.locator('.directory-conflict-edit').last).to_contain_text('Partial Company')
  assert len(attempts)==6 and attempts[-2]['kind']=='company' and attempts[-1]['kind']=='contact'
  expect(item.locator('button').first).to_be_disabled()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.unroute('**/*',mock);print(lang,'person/company/revision/VCF race loser reviewed without retry',flush=True)
 b.close()
