from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import tempfile
root=Path.cwd()
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()
with tempfile.TemporaryDirectory(prefix='werkar-picker-') as temp:
 files=[]
 for name in ('synthetic-one.png','synthetic-two.png'):
  f=Path(temp)/name;Image.new('RGB',(300,200),'white').save(f);files.append(str(f))
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
  page=browser.new_page(viewport={'width':390,'height':844})
  external=[];posts=[]
  def mock(route):
   u=urlparse(route.request.url)
   if u.netloc!='example.test' and u.scheme in ('http','https'):external.append(u.netloc);return route.abort()
   path=u.path
   if path.startswith('/api/admin/'):
    if route.request.method=='POST':posts.append(route.request.post_data_json)
    resource=path.rsplit('/',1)[-1]
    if resource=='session':return route.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Test'})
    if resource=='projects':return route.fulfill(json={'projects':[{'id':'p','code':'P','name':'Test','country_code':'CA','base_currency':'CAD'}]})
    if resource=='supplier_directory':return route.fulfill(json={'companies':[],'contacts':[]})
    return route.fulfill(json={'items':[]})
   file=root/path.lstrip('/')
   if file.is_file():return route.fulfill(path=str(file))
   return route.abort()
  page.route('**/*',mock)
  labels={'tr':('Kamerayı aç','Dosyadan seç'),'en':('Open camera','Choose file'),'de':('Kamera öffnen','Datei wählen'),'fr':('Ouvrir la caméra','Choisir un fichier')}
  for language,(camera_name,file_name) in labels.items():
   page.goto('https://example.test/management.html?lang='+language);page.locator('#auth button').click();open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click()
   camera=page.locator('.scan-camera-label');gallery=page.locator('.scan-file-label')
   expect(camera).to_contain_text(camera_name);expect(gallery).to_contain_text(file_name)
   expect(camera.locator('svg[data-icon=camera]')).to_be_visible();expect(gallery.locator('svg[data-icon=folder]')).to_be_visible()
   ci=camera.locator('input');fi=gallery.locator('input')
   expect(ci).to_have_attribute('capture','environment');assert fi.get_attribute('capture') is None and fi.get_attribute('multiple') is not None
   for inp in [ci,fi]:
    assert inp.evaluate('(x)=>{const s=getComputedStyle(x),b=x.getBoundingClientRect();return s.opacity==="0"&&s.display!=="none"&&b.width>100&&b.height>=44&&!x.disabled&&x.tabIndex===0}')
   for width in [320,390,1280]:
    page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.set_viewport_size({'width':390,'height':844})
   ci.focus();assert camera.evaluate('(x)=>getComputedStyle(x).outlineWidth')=='3px'
   with page.expect_file_chooser() as event: camera.click()
   chooser=event.value;assert not chooser.is_multiple();chooser.set_files(files[0])
   info=page.locator('.scan-selection-info');expect(info).to_contain_text('synthetic-one.png');expect(info).to_contain_text('1')
   with page.expect_file_chooser() as event: gallery.click()
   chooser=event.value;assert chooser.is_multiple();chooser.set_files(files)
   expect(info).to_contain_text('2');info.locator('summary').click();expect(info).to_contain_text('synthetic-two.png')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert not posts and not external
  print('4 locale native chooser activation, single camera/multiple file, transparent focusable controls, filename/count, 320/390/1280 and zero writes/outbound')
  browser.close()
