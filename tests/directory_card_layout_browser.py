from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':1280,'height':844})
 for lang in ['tr','en','de','fr']:
  errors=[];external=[];calls=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  firms=[{'id':'f'+str(i),'name':s,'status':'active','version':1} for i,s in enumerate(['Alpha','Änder','Aster','Eagle','Élite','Ember'])]
  names=['Adam','Äda','Adnan','Aria','Émile','Edward','Evelyn','Çınar','Cem','İpek','Irmak','Ömer','Ozan','Şule','Sena','Ümit','Umut','Ğasim','Gani']
  contacts=[{'id':str(i),'company_id':firms[i%len(firms)]['id'],'first_name':name,'last_name':'Synthetic','title':'Sample','status':'active','version':1} for i,name in enumerate(names)]
  def mock(route):
   url=urlparse(route.request.url);p=url.path
   if url.netloc!='example.test':external.append(url.netloc);return route.abort()
   if p.startswith('/api/admin/'):
    assert route.request.method=='GET'
    resource=p.rsplit('/',1)[-1];calls.append(resource)
    if resource=='session':return route.fulfill(json={'read':['projects','supplier_directory'],'write':[],'roles':['project_manager'],'name':'Synthetic'})
    if resource=='projects':return route.fulfill(json={'projects':[]})
    if resource=='supplier_directory':return route.fulfill(json={'companies':firms,'contacts':contacts})
    return route.fulfill(json={'items':[]})
   file=root/p.lstrip('/')
   if file.is_file():return route.fulfill(path=str(file))
   return route.abort()
  page.route('**/*',mock);page.set_viewport_size({'width':1280,'height':844})
  page.goto('https://example.test/management.html?lang='+lang+'#supplier-directory-center');page.locator('#auth button').click()
  section=page.locator('#supplier-directory-center');expect(section).to_be_visible()
  cards=section.locator('#directory-layout-cards');columns=section.locator('#directory-layout-columns')
  expect(cards).to_have_attribute('aria-pressed','true')
  results=section.locator('#directory-results');expect(results.locator('.directory-person-line')).to_have_count(len(names));expect(section.locator('.directory-column-controls')).to_be_hidden()
  ordered=results.locator('.directory-row-name').all_text_contents()
  assert set(ordered)==set(name+' Synthetic' for name in names)
  def groups_unique():
   headings=results.locator('.directory-letter').all_text_contents();assert len(headings)==len(set(headings)),(lang,headings)
   if lang=='tr':assert all(x in headings for x in ['Ç','Ğ','I','İ','Ö','Ş','Ü']),headings
   else: assert all(x not in headings for x in ['Ä','É','Ç','Ğ','İ','Ö','Ş','Ü']),headings
  groups_unique()
  for width in [1060,1280,1366,390,320]:
   page.set_viewport_size({'width':width,'height':844})
   a=results.locator('.directory-letter-cards').first.locator('.directory-person-line')
   assert a.count()>=2
   first=a.nth(0).bounding_box();second=a.nth(1).bounding_box()
   assert abs(first['y']-second['y'])<=1 and second['x']>first['x']+first['width']-1,(lang,width,first,second)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  results.locator('summary').filter(has_text='Äda Synthetic').click();expect(section.locator('.directory-detail-name')).to_have_text('Äda Synthetic');section.locator('.directory-back').click()
  columns.click();expect(columns).to_have_attribute('aria-pressed','true');expect(section.locator('.directory-column-controls')).to_be_visible();expect(results.locator('.directory-column-head')).to_be_visible();assert results.locator('.directory-row-name').all_text_contents()==ordered;groups_unique()
  assert results.evaluate('(x)=>x.scrollWidth>x.clientWidth')
  cards.click();assert results.locator('.directory-row-name').all_text_contents()==ordered
  section.locator('#directory-view-companies').click();expect(results.locator('.directory-firm-group')).to_have_count(len(firms));assert len(results.locator('.directory-letter').all_text_contents())==2
  headings=results.locator('.directory-letter').all_text_contents();assert headings==['A','E'],headings
  section.locator('#directory-view-people').click()
  section.locator('.directory-search input').fill('Émile');expect(results.locator('.directory-row-name')).to_have_text('Émile Synthetic')
  section.locator('.directory-search input').fill('');columns.click()
  page.reload();page.locator('#auth button').click();expect(columns).to_have_attribute('aria-pressed','true');expect(results.locator('.directory-person-line')).to_have_count(len(names))
  assert not errors and not external,(errors,external)
  cards.click();page.unroute('**/*',mock)
 print('4 locales: 19 accented names unchanged; unique locale alphabet headings, dense side-by-side 1060/1280/1366/390/320 cards, same exact table order, company grouping/search/detail and persisted layout, no writes')
 browser.close()
