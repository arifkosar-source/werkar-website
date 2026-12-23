from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageDraw,ImageFont
import tempfile
scratch=tempfile.TemporaryDirectory(prefix='werkar-notice-');root=Path(scratch.name)
tile=Image.new('RGB',(1500,820),'white');d=ImageDraw.Draw(tile)
for i,line in enumerate(['FICTION LTD','Sample Person','Sales Manager','sample.person@example.invalid']):
 d.text((60,70+i*165),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',65 if i<3 else 50),fill='#182533')
im=Image.new('RGB',(2000,1300),'#596778');im.paste(tile,(230,230));file=root/'fiction.png';im.save(file)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844});page.set_default_timeout(110000)
 page.add_init_script('''
 window.testAudio={starts:0,resumes:0,blocked:false};
 window.AudioContext=class{
  constructor(){this.state='suspended';this.currentTime=0;this.destination={}}
  resume(){window.testAudio.resumes++;if(window.testAudio.blocked)return Promise.reject(Error('blocked'));this.state='running';return Promise.resolve()}
  createOscillator(){return {frequency:{value:0},connect(){},disconnect(){},start(){window.testAudio.starts++},stop(){}}}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}
  close(){this.state='closed';return Promise.resolve()}
 };
 ''')
 posts=[];companies=[];contacts=[];external=[];errors=[];fake_existing_id=False
 page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  u=urlparse(r.request.url)
  if u.scheme in ('http','https') and not r.request.url.startswith(base):external.append(u.netloc);return r.abort()
  if u.path.startswith('/api/admin/'):
   resource=u.path.rsplit('/',1)[-1]
   if resource=='session':return r.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
   if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
   if resource=='supplier_directory':
    if r.request.method=='POST':
     d=r.request.post_data_json;posts.append(dict(d));
     if fake_existing_id and d['kind']=='contact':return r.fulfill(status=201,json={'id':contacts[0]['id'],'version':1})
     d.update(id=str(len(posts)),version=1);(companies if d['kind']=='company' else contacts).append(d);return r.fulfill(status=201,json={'id':d['id'],'version':1})
    return r.fulfill(json={'companies':companies,'contacts':contacts})
   return r.fulfill(json={'items':[]})
  r.continue_()
 page.context.route('**/*',route)
 labels={'tr':('Seçilen kartları oku','Kontrol edilen kartı kaydet','Kayıt başarılıdır','Mükerrer kayıt, kaydedilmedi'),'en':('Read selected cards','Save this reviewed card','Contact saved','Duplicate record — not saved'),'de':('Ausgewählte Karten lesen','Geprüfte Karte speichern','Kontakt gespeichert','Doppelter Eintrag – nicht gespeichert'),'fr':('Lire les cartes choisies','Enregistrer la carte vérifiée','Contact enregistré','Doublon — non enregistré')}
 for lang,(scan,save,saved,duplicate) in labels.items():
  companies.clear();contacts.clear();posts.clear();page.goto(base+'/management.html?lang='+lang);page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng')
  def read():
   page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name=scan).click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
  def dismiss(kind,title):
   alert=page.locator('dialog.scan-result-dialog[open]');expect(alert).to_be_visible();expect(alert).to_have_attribute('data-notice-kind',kind);expect(alert.locator('h3')).to_have_text(title)
   assert alert.locator('h3').evaluate('(x)=>getComputedStyle(x).backgroundColor')==('rgb(20, 99, 56)' if kind=='success' else 'rgb(161, 32, 38)')
   assert alert.locator('h3').evaluate('(x)=>getComputedStyle(x).color')=='rgb(255, 255, 255)'
   expect(alert.locator('svg.scan-result-icon')).to_have_attribute('aria-hidden','true')
   page.set_viewport_size({'width':320,'height':680});assert alert.evaluate('(x)=>x.getBoundingClientRect().width<=innerWidth&&x.scrollWidth<=x.clientWidth');page.set_viewport_size({'width':390,'height':844})
   assert alert.locator('.scan-notice-dismiss').evaluate('(x)=>document.activeElement===x')
   alert.locator('.scan-notice-dismiss').click();expect(alert).to_have_count(0)
  expect(page.locator('.card-scan > [data-scan-build=R27]')).to_be_visible();assert page.evaluate('testAudio.starts')==0 and page.evaluate('testAudio.resumes')==0
  read();assert not posts
  page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name=save).click();dismiss('success',saved)
  assert len(posts)==2 and len(contacts)==1 and page.evaluate('testAudio.starts')==2
  read();expect(page.locator('dialog.scan-result-dialog[open]')).to_contain_text({'tr':'aynı tek kartvizit dosyası','en':'exact single-card file','de':'identische Einzelkarten-Datei','fr':'même fichier de carte unique'}[lang]);dismiss('duplicate',duplicate)
  expect(page.get_by_role('button',name=save)).to_have_count(0);expect(page.locator('.scan-duplicate-terminal')).to_be_visible();expect(page.locator('.scan-card form')).to_have_count(0);expect(page.locator('.scan-file-label input')).to_be_enabled();expect(page.get_by_role('button',name=scan)).to_be_disabled();assert len(posts)==2 and len(contacts)==1 and page.evaluate('testAudio.starts')==4
  # Mute is explicit and prevents sound, while the modal stays available.
  page.locator('.scan-sound-toggle input').uncheck();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng');read();expect(page.locator('dialog.scan-result-dialog[open]')).to_contain_text({'tr':'aynı tek kartvizit dosyası','en':'exact single-card file','de':'identische Einzelkarten-Datei','fr':'même fichier de carte unique'}[lang]);dismiss('duplicate',duplicate);assert page.evaluate('testAudio.starts')==4 and len(contacts)==1
  # Re-enable for next locale; sound never depends on audio availability.
  page.locator('.scan-sound-toggle input').check()
  expect(page.locator('.scan-result-dialog[open]')).to_have_count(0);expect(page.locator('.scan-duplicate-terminal .scan-duplicate-view')).to_be_visible()
  assert not external and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 # A duplicate appears after initial OCR check; fresh save guard refuses, and popup is still explicit.
 companies.clear();contacts.clear();posts.clear();page.goto(base+'/management.html?lang=tr');page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng')
 page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
 companies.append({'id':'late-company','name':'FICTION LTD','status':'prospect','version':1});contacts.append({'id':'late-person','company_id':'late-company','first_name':'Sample','last_name':'Person','email':'sample.person@example.invalid','status':'active','version':1})
 page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
 expect(page.locator('dialog.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','duplicate',timeout=110000);expect(page.locator('dialog.scan-result-dialog[open] h3')).to_have_text('Mükerrer kayıt, kaydedilmedi')
 assert not posts and len(contacts)==1 and page.evaluate('testAudio.starts')==2
 page.locator('.scan-notice-dismiss').click();expect(page.locator('.scan-card form')).to_have_count(0);expect(page.locator('.scan-result-dialog[open]')).to_have_count(0);expect(page.locator('.scan-duplicate-terminal')).to_be_visible()
 # A late exact company-name ambiguity has its own observed reason, not an invented person match.
 companies.clear();contacts.clear();posts.clear();page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
 companies.extend([{'id':'firm-a','name':'FICTION LTD','status':'prospect','version':1},{'id':'firm-b','name':'FICTION LTD','status':'prospect','version':1}])
 page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name='Kontrol edilen kartı kaydet').click();expect(page.locator('dialog.scan-result-dialog[open]')).to_contain_text('Bu adla birden fazla firma eşleşiyor.',timeout=110000);assert not posts;page.locator('.scan-notice-dismiss').click();expect(page.locator('.scan-result-dialog[open]')).to_have_count(0)
 companies.clear();companies.append({'id':'late-company','name':'FICTION LTD','status':'prospect','version':1});contacts.append({'id':'late-person','company_id':'late-company','first_name':'Sample','last_name':'Person','email':'sample.person@example.invalid','status':'active','version':1})
 # Blocked/suspended audio still shows duplicate dialog and no exception.
 page.goto(base+'/management.html?lang=tr');page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng');page.evaluate('testAudio.blocked=true')
 read=lambda:None
 page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('dialog.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','duplicate',timeout=110000)
 assert page.evaluate('testAudio.starts')==0 and not errors and len(contacts)==1
 page.locator('.scan-notice-dismiss').click();expect(page.locator('.scan-card form')).to_have_count(0)
 # Actual missing data vs unreadable are separate observed reasons, not speculative lists.
 companies.clear();contacts.clear();partial=root/'missing-company.png';tmp=Image.new('RGB',(1500,820),'white');draw=ImageDraw.Draw(tmp)
 for i,line in enumerate(['Sample Person','Sales Manager','sample.person@example.invalid']):draw.text((60,70+i*165),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',65 if i<2 else 50),fill='#182533')
 frame=Image.new('RGB',(2000,1300),'#596778');frame.paste(tmp,(230,230));frame.save(partial)
 page.locator('.scan-file-label input').set_input_files(str(partial));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-review-hint')).to_contain_text('Zorunlu bilgiler eksik: Firma',timeout=110000);expect(page.locator('.scan-card .scan-review input')).to_be_enabled();expect(page.locator('.scan-result-dialog[open]')).to_have_count(0);page.locator('.scan-card input[name=company]').fill('FICTION LTD');expect(page.locator('.scan-card form')).to_be_visible();expect(page.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled();page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name='Kontrol edilen kartı kaydet').click();expect(page.locator('dialog.scan-result-dialog[open] h3')).to_have_text('Kayıt başarılıdır');expect(page.locator('dialog.scan-result-dialog[open]')).to_have_attribute('data-scan-build','R27');page.locator('.scan-notice-dismiss').click();expect(page.locator('.scan-result-dialog[open]')).to_have_count(0)
 blank=root/'blank.png';Image.new('RGB',(600,350),'white').save(blank);page.locator('.scan-file-label input').set_input_files(str(blank));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('dialog.scan-result-dialog[open] h3')).to_have_text('Kart okunamadı, kaydedilmedi',timeout=110000);page.locator('.scan-notice-dismiss').click();expect(page.locator('.scan-card form')).to_be_visible()
 # Simulate OCR drift: first reviewed card deliberately corrects OCR identity fields.
 companies.clear();contacts.clear();posts.clear();page.goto(base+'/management.html?lang=tr');page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng')
 page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
 for key,val in {'company':'CORRECTED LTD','first_name':'Corrected','last_name':'Identity','email':'corrected@example.invalid'}.items():page.locator('.scan-card input[name='+key+']').fill(val)
 expect(page.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled();page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name='Kontrol edilen kartı kaydet').click();expect(page.locator('dialog.scan-result-dialog[open] h3')).to_have_text('Kayıt başarılıdır');page.locator('.scan-notice-dismiss').click()
 page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng');page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('dialog.scan-result-dialog[open]')).to_contain_text('aynı tek kartvizit dosyası',timeout=110000);page.locator('.scan-notice-dismiss').click();page.locator('.scan-duplicate-view').click();expect(page.locator('.directory-editor [name=first_name]')).to_have_value('Corrected');assert len(contacts)==1 and len(posts)==2
 page.evaluate("document.dispatchEvent(new CustomEvent('werkar:active-project',{detail:'different-synthetic-project'}))");page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng');page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000);expect(page.locator('.scan-result-dialog[open]')).to_have_count(0);assert len(contacts)==1 and len(posts)==2 and not external
 # A misleading 201 returns an existing ID instead of creating a new person: never green, no retry.
 fake_existing_id=True;companies.clear();contacts.clear();posts.clear();companies.append({'id':'old-firm','name':'OLD LTD','status':'prospect','version':1});contacts.append({'id':'old-contact','company_id':'old-firm','first_name':'Different','last_name':'Person','email':'other@example.invalid','status':'active','version':1})
 page.goto(base+'/management.html?lang=tr');page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng');page.locator('.scan-file-label input').set_input_files(str(file));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card .scan-review input')).to_be_enabled(timeout=110000)
 page.locator('.scan-card .scan-review input').check();page.get_by_role('button',name='Kontrol edilen kartı kaydet').click();expect(page.locator('dialog.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','error');expect(page.locator('dialog.scan-result-dialog[open]')).to_contain_text('Bu oturumda doğrulanan yeni kişi kaydı: 0');page.locator('.scan-notice-dismiss').click();expect(page.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_disabled();assert len(contacts)==1
 print('4 locales: first saved then same card popup, duplicate no extra contact, focus/dismiss, local chime invoked, mute, blocked audio fallback, no external')
 browser.close()
server.shutdown()
