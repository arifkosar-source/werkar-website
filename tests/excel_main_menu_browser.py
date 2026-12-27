from pathlib import Path
from urllib.parse import urlparse,parse_qs
import subprocess,tempfile
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
labels={'tr':'Excel Fiyat Listesi','en':'Excel Price List','de':'Excel-Preisliste','fr':'Liste de prix Excel'}
with tempfile.TemporaryDirectory() as asset:
 subprocess.run(['node','--input-type=module','-e',"import {packageXlsxDraft} from './worker/xlsx-draft-assets.mjs';packageXlsxDraft(process.cwd(),process.argv[1])",asset],check=True)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
  for lang,label in labels.items():
   for width in [390,1280]:
    page=browser.new_page(viewport={'width':width,'height':844});errors=[];writes=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def mock(route):
     u=urlparse(route.request.url);p=u.path
     if u.netloc!='example.test':return route.abort()
     if p.startswith('/api/admin/'):
      if route.request.method!='GET':writes.append(p);return route.abort()
      resource=p.rsplit('/',1)[-1]
      if resource=='session':return route.fulfill(json={'read':['projects','suppliers','products','supplier_directory'],'write':['suppliers','projects'],'roles':['administrator'],'name':'Synthetic User'})
      if resource=='projects':return route.fulfill(json={'projects':[{'id':'p','code':'TEST','name':'Synthetic','status':'active','country_code':'CA','base_currency':'CAD'}]})
      if resource=='supplier_directory':return route.fulfill(json={'companies':[],'contacts':[]})
      return route.fulfill(json={'items':[]})
     if p in ['/management','/management.html']:
      # Simulate exact server-generated protected nav links, not public static HTML.
      html=(root/'management.html').read_text().replace('</nav>', '</nav>',1)
      marker=html.index('</nav>',html.index('id="management-nav"'))
      links=f'<a class="management-pdf-menu" href="/management-pdf-draft/?lang={lang}">PDF</a><a class="management-xlsx-menu" href="/management-xlsx-draft/?lang={lang}">{label}</a>'
      return route.fulfill(body=html[:marker]+links+html[marker:],content_type='text/html')
     if p.startswith('/management-xlsx-draft/'):
      f=Path(asset)/p.lstrip('/')
      if p.endswith('/'):f=f/'index.html'
      if f.is_file():return route.fulfill(path=str(f),content_type='text/javascript' if f.suffix in ['.js','.mjs'] else None)
     f=root/p.lstrip('/')
     if f.is_file():return route.fulfill(path=str(f))
     return route.abort()
    page.route('**/*',mock);page.goto(f'https://example.test/management.html?lang={lang}');page.locator('#auth button').click()
    expect(page.locator('#panel')).to_be_visible()
    nav=page.locator('#management-nav')
    if width<760:page.locator('#management-menu-toggle').click()
    link=nav.locator(':scope > .management-xlsx-menu');expect(link).to_be_visible();expect(link).to_have_text(label)
    assert page.locator('.management-xlsx-menu').count()==1
    expect(nav.locator(':scope > .management-pdf-menu')).to_be_visible();assert page.locator('.management-pdf-menu').count()==1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    link.click();expect(page.locator('h1')).to_have_text(label);expect(page.locator('#brand')).to_be_visible();assert page.locator('#brand option').count()==5
    expect(page.locator('#back')).to_have_attribute('href','/management?lang='+lang)
    page.locator('#back').click();expect(page.locator('#auth')).to_be_visible()
    assert not errors and not writes,(lang,width,errors,writes)
    page.close()
  browser.close()
print('8 locale & viewport synthetic main-menu navigation and workbook return checks passed')
