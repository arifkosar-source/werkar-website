from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from PIL import Image, ImageDraw, ImageFont
import tempfile
scratch=tempfile.TemporaryDirectory(prefix='werkar-preflight-');root=Path(scratch.name)
def card(lines,filename):
 tile=Image.new('RGB',(1500,820),'white');d=ImageDraw.Draw(tile)
 for i,line in enumerate(lines):d.text((70,90+i*160),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',65 if i<2 else 52),fill='#132334')
 frame=Image.new('RGB',(2000,1300),'#596778');frame.paste(tile,(230,230));path=root/filename;frame.save(path);return str(path)
partial=card(['Sample Person','Sales Manager','sample.person@example.invalid'],'partial.png')
different=card(['OTHER LTD','Sample Person','Sales Manager','other.person@example.invalid'],'different.png')
shared=card(['FICTION LTD','Different Person','Sales Manager','Tel: +90 312 555 0123'],'shared.png')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(110000)
 companies=[{'id':'a','name':'FICTION LTD','status':'prospect','version':1},{'id':'b','name':'OTHER LTD','status':'prospect','version':1}]
 contacts=[{'id':'c','company_id':'a','first_name':'Sample','last_name':'Person','title':'Sales Manager','email':'sample.person@example.invalid','phone':'+90 312 555 0123','status':'active','version':1}]
 posts=[];external=[];gets=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.scheme in ('http','https') and not r.request.url.startswith(base):external.append(u.netloc);return r.abort()
  if u.path.startswith('/api/admin/'):
   resource=u.path.rsplit('/',1)[-1]
   if resource=='session':return r.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
   if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
   if resource=='supplier_directory':
    if r.request.method=='POST':posts.append(r.request.post_data_json);return r.fulfill(status=409,json={'error':'Unexpected test POST'})
    gets.append(resource);return r.fulfill(json={'companies':companies,'contacts':contacts})
   return r.fulfill(json={'items':[]})
  r.continue_()
 page.context.route('**/*',route)
 labels={'tr':('Seçilen kartları oku','Mevcut kişi eşleşen bilgilerle doğrulandı','Olası mevcut kişi','Mevcut kişiyi incele'),'en':('Read selected cards','Existing person confirmed','Possible existing person','Review existing contact'),'de':('Ausgewählte Karten lesen','Vorhandener Kontakt anhand','Möglicher bestehender Kontakt','Bestehenden Kontakt prüfen'),'fr':('Lire les cartes choisies','Contact existant confirmé','Contact existant possible','Vérifier le contact existant')}
 for lang,(scan,confirmed,possible,review) in labels.items():
  page.goto(base+'/management.html?lang='+lang);page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng')
  def dismiss():
   if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
  def read(path):
   dismiss()
   page.locator('.scan-file-label input').set_input_files(path);page.get_by_role('button',name=scan).click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
  read(partial);cardnode=page.locator('.scan-card').first
  expect(cardnode.locator('[name=company]')).to_have_value('')
  expect(cardnode.locator('.scan-preflight')).to_contain_text(confirmed)
  expect(cardnode.locator('.scan-preflight')).to_contain_text('Sample · Person · FICTION LTD')
  expect(cardnode.locator('button[type=submit]')).to_be_disabled()
  assert not posts
  # Existing edit opens authenticated latest person, no write.
  expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','duplicate');dismiss();expect(cardnode.locator('form')).to_have_count(0)
  cardnode.get_by_role('button',name=review).click()
  expect(page.locator('.directory-editor [name=first_name]')).to_have_value('Sample')
  read(different)
  expect(cardnode.locator('[name=company]')).to_have_value('OTHER LTD')
  expect(cardnode.locator('.scan-preflight')).to_be_hidden()
  # Manual correction to existing firm and email is rechecked without submit.
  cardnode.locator('[name=company]').fill('FICTION LTD');cardnode.locator('[name=email]').fill('sample.person@example.invalid')
  expect(cardnode.locator('.scan-preflight')).to_contain_text(confirmed)
  expect(cardnode.locator('button[type=submit]')).to_be_disabled()
  read(shared)
  expect(cardnode.locator('.scan-preflight')).to_contain_text(possible)
  expect(page.locator('.scan-result-dialog[open]')).to_have_count(0)
  expect(cardnode.locator('button[type=submit]')).to_be_disabled()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not posts and not external
 print('4 locales: partial OCR second scan confirmed before required company field, current person opened, same name different firm distinct, manual identity change refreshed, shared switchboard possible only, zero POST/outbound')
 b.close()
server.shutdown()
