from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,tempfile
from PIL import Image,ImageDraw,ImageFont
ROOT=Path.cwd()
scratch=tempfile.TemporaryDirectory(prefix='werkar-card-fixtures-')
names=[]
for i,lines in enumerate([['DEMO PVC LTD','Sample Person','Sales Manager','sample.person@example.invalid','info@example.invalid','Mobile: +1 555 010 1234','PVC windows and doors'],['DEMO GLASS LTD','Example Tester','Export Manager','example.tester@example.invalid','Phone: +1 555 010 4321','Glass glazing']],1):
 im=Image.new('RGB',(1400,870),'white');d=ImageDraw.Draw(im)
 for j,line in enumerate(lines): d.text((70,60+j*104),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',52 if j==0 else 45),fill=(13,29,50))
 file=Path(scratch.name)/f'card-{i}.png';im.save(file);names.append(str(file))

class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=b.new_page(viewport={'width':390,'height':844})
 page.set_default_timeout(60000)
 page.on('pageerror',lambda e:print('ERROR',e,flush=True))
 page.on('console',lambda m:print('CONSOLE',m.text[:180],flush=True) if m.type=='error' else None)
 companies=[];contacts=[];posts=[];external=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.scheme in ('http','https') and not r.request.url.startswith(base):
   external.append(r.request.url);return r.abort()
  if u.path.startswith('/api/admin/'):
   resource=u.path.rsplit('/',1)[-1]
   if resource=='session':return r.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
   if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
   if resource=='supplier_directory':
    if r.request.method=='POST':
     d=r.request.post_data_json;posts.append(dict(d)); d.update(id=str(len(posts)),version=1)
     if d['kind']=='company' and d.get('name')=='DEMO GLASS LTD':
      companies.append(d);return r.fulfill(status=409,json={'code':'directory-company-duplicate','existingId':d['id'],'error':'Duplicate'})
     (companies if d['kind']=='company' else contacts).append(d)
     return r.fulfill(json={'id':d['id'],'version':1},status=201)
    return r.fulfill(json={'companies':companies,'contacts':contacts})
   return r.fulfill(json={'items':[]})
  r.continue_()
 page.context.route('**/*',route)
 def dismiss_notice():
  if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
 page.goto(base+'/management.html?lang=tr')
 page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click()
 expect(page.get_by_role('button',name='Kartvizit tara / aktar').locator('svg')).to_be_visible()
 page.get_by_role('button',name='Kartvizit tara / aktar').click()
 expect(page.locator('.card-scan svg[data-icon=folder]')).to_be_visible()
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(names)
 page.locator('.card-scan select').first.select_option('eng')
 page.get_by_role('button',name='Seçilen kartları oku').click()
 first=page.locator('.scan-card').nth(0); second=page.locator('.scan-card').nth(1)
 expect(first.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_visible(timeout=110000)
 expect(second.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled(timeout=110000)
 expect(first.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled(timeout=110000)
 dismiss_notice() # all-individual-review batch notice may be open
 print('first', first.locator('.scan-raw textarea').first.input_value(),flush=True)
 print('second', second.locator('.scan-raw textarea').first.input_value(),flush=True)
 assert first.locator('[name=email]').input_value()=='sample.person@example.invalid'
 assert first.locator('[name=company_email]').input_value()=='info@example.invalid'
 expect(first.locator('.scan-email-option')).to_have_count(2)
 assert first.locator('.scan-email-option strong').all_text_contents()==['sample.person@example.invalid','info@example.invalid']
 assert first.locator('[name=company]').input_value()=='DEMO PVC LTD'
 assert first.locator('[name=sector]').input_value()=='windows_doors'
 assert second.locator('[name=sector]').input_value()=='glass'
 assert second.locator('[name=email]').input_value()=='example.tester@example.invalid'
 assert not posts
 expect(first.locator('[name=standard_title]')).to_have_value('sales_manager')
 first.locator('[name=title]').fill('Edited by user')
 expect(first.locator('[name=standard_title]')).to_have_value('')
 first.locator('[name=standard_title]').select_option('other')
 first.locator('.scan-review input').check();first.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
 expect(first.get_by_text('Rehbere kaydedildi')).to_be_visible();dismiss_notice()
 assert len(posts)==2 and posts[0]['sector']=='windows_doors' and posts[1]['title']=='Edited by user' and posts[1]['standard_title']=='other'
 assert not external, external
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 second.locator('.scan-review input').check();second.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
 expect(second.locator('.directory-conflict-edit')).to_contain_text('DEMO GLASS LTD')
 expect(second.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_disabled()
 assert len(posts)==3 and posts[-1]['kind']=='company'
 dismiss_notice();second.locator('.directory-conflict-edit').click()
 expect(page.locator('.directory-editor [name=name]')).to_have_value('DEMO GLASS LTD')
 print('Actual OCR, explicit first save, second company race conflict reviewed, no outbound requests passed',flush=True)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(names[0])
 page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(first.locator('[name=email]')).to_have_value('sample.person@example.invalid',timeout=110000)
 expect(first.locator('.scan-preflight')).to_contain_text('Mevcut kişi eşleşen bilgilerle doğrulandı')
 expect(first.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_disabled()
 assert len(posts)==3
 # Turkish-only, deliberate rotated card with large background; user rotates and re-reads.
 im=Image.new('RGB',(1700,950),'#fafafa');draw=ImageDraw.Draw(im)
 tr_lines=['ÖZGÜN İNŞAAT A.Ş.','Çağrı Şen','İhracat Satış Müdürü','test@example.invalid','Tel: +90 312 555 0123']
 for j,line in enumerate(tr_lines):draw.text((120,95+j*135),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',68 if j==0 else 60),fill=(18,30,48))
 framed=Image.new('RGB',(2200,1450),'#dadada');framed.paste(im,(250,250));rotated=framed.rotate(90,expand=True);trfile=Path(scratch.name)/'rotated-turkish.png';rotated.save(trfile)
 page.locator('.card-scan select').first.select_option('tur')
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(trfile))
 page.get_by_role('button',name='Seçilen kartları oku').click()
 card=page.locator('.scan-card').first
 expect(card.locator('.scan-review input')).to_be_visible(timeout=110000)
 page.wait_for_function("document.querySelector('.scan-card [name=company]')?.value.includes('ÖZGÜN')",timeout=110000)
 expect(card.locator('.scan-auto-crop')).to_be_visible()
 expect(card.locator('.scan-auto-direction')).to_be_visible()
 print('Turkish automatic crop/orientation:',card.locator('.scan-raw textarea').first.input_value(),flush=True)
 for name,expected in [('first_name','Çağrı'),('last_name','Şen'),('title','İhracat Satış Müdürü')]:
  expect(card.locator('[name='+name+']')).to_have_value(expected)
 assert card.locator('[name=company]').input_value().rstrip('.')=='ÖZGÜN İNŞAAT A.Ş'
 expect(card.locator('[name=standard_title]')).to_have_value('export_sales_manager')
 assert len(posts)==3 and not external
 # Distant/off-centre 8-card grid, each independent white card on contrasting background.
 import time
 grid=Image.new('RGB',(3400,1750),'#354554')
 people=['Alpha','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel']
 for i,name in enumerate(people):
  tile=Image.new('RGB',(710,390),'#ffffff');d=ImageDraw.Draw(tile)
  for j,line in enumerate([name.upper()+' LTD','Sample '+name,'Sales Manager',name.lower()+'@example.invalid']):
   d.text((36,36+j*82),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',42 if j==0 else 35),fill='#132334')
  if i in (2,5):tile=tile.rotate(180)
  if i==6:tile=tile.rotate(7,expand=True,fillcolor='#354554')
  grid.paste(tile,(100+(i%4)*820,160+(i//4)*760))
 gridfile=Path(scratch.name)/'eight-cards.png';grid.save(gridfile)
 page.locator('.card-scan select').first.select_option('eng')
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(gridfile))
 started=time.monotonic();page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(page.locator('.scan-card')).to_have_count(8,timeout=110000)
 expect(page.locator('.scan-card .scan-review input')).to_have_count(8,timeout=180000)
 page.wait_for_function("!document.querySelector('.scan-card .scan-review input')?.disabled",timeout=180000)
 recognized=page.locator('.scan-card [name=last_name]').evaluate_all('(els)=>els.map(e=>e.value)')
 print('8 detected crops, names:',recognized,'seconds:',round(time.monotonic()-started,1),flush=True)
 assert set(recognized)==set(people),recognized
 assert page.locator('.scan-auto-crop').count()==8
 assert page.locator('.scan-detected-count').count()==8
 # Tap a different detected region, preview real cropped pixels; duplicate-region addition must be refused.
 dismiss_notice();first_grid=page.locator('.scan-card').first;first_grid.locator('.scan-assisted-button').click();canvas=first_grid.locator('.scan-crop-canvas');expect(canvas).to_be_visible();canvas.scroll_into_view_if_needed();box=canvas.bounding_box();canvas.click(position={'x':box['width']*.40,'y':box['height']*.28});expect(first_grid.locator('.scan-assisted-host [role=status]').first).to_have_text('Algılanan kart seçildi; büyütülmüş alanı kontrol edin.');assert first_grid.locator('.scan-crop-preview').evaluate('(c)=>c.width>100&&c.height>100');first_grid.get_by_role('button',name='Bu fotoğraftan ayrı kart ekle').click();expect(first_grid.locator('.scan-assisted-host [role=status]').last).to_contain_text('çakışıyor');expect(page.locator('.scan-card')).to_have_count(8);first_grid.get_by_role('button',name='Seçimi iptal et').click()
 assert len(posts)==3 and not external
 # Maximum ten cards in one photograph, with off-centre placement/rotation.
 grid10=Image.new('RGB',(4200,1750),'#354554')
 people10=people+['India','Juliet']
 for i,name in enumerate(people10):
  tile=Image.new('RGB',(710,390),'white');d=ImageDraw.Draw(tile)
  for j,line in enumerate([name.upper()+' LTD','Sample '+name,'Sales Manager',name.lower()+'@example.invalid']):
   d.text((36,36+j*82),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',42 if j==0 else 35),fill='#132334')
  if i in (1,8):tile=tile.rotate(180)
  grid10.paste(tile,(100+(i%5)*820,130+(i//5)*760))
 grid10file=Path(scratch.name)/'ten-cards.png';grid10.save(grid10file)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(grid10file))
 started=time.monotonic();page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(page.locator('.scan-card')).to_have_count(10,timeout=110000)
 expect(page.locator('.scan-card .scan-review input')).to_have_count(10,timeout=180000)
 page.wait_for_function("!document.querySelector('.scan-card .scan-review input')?.disabled",timeout=180000)
 recognized10=page.locator('.scan-card [name=last_name]').evaluate_all('(els)=>els.map(e=>e.value)')
 print('10 detected crops, names:',recognized10,'seconds:',round(time.monotonic()-started,1),flush=True)
 assert set(recognized10)==set(people10),recognized10
 assert page.locator('.scan-auto-crop').count()==10
 assert page.locator('.scan-detected-count').count()==10
 # Six mixed-color cards on a gray background: black and white cards must remain separate.
 mixed=Image.new('RGB',(2600,1400),'#5a5a5a')
 for i,name in enumerate(people[:6]):
  dark=i in (1,4);tile=Image.new('RGB',(710,390),'#181818' if dark else '#fafafa');d=ImageDraw.Draw(tile)
  for j,line in enumerate([name.upper()+' LTD','Sample '+name,'Sales Manager',name.lower()+'@example.invalid']):d.text((36,36+j*82),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',42 if j==0 else 35),fill='#f2f2f2' if dark else '#132334')
  mixed.paste(tile,(70+(i%3)*840,140+(i//3)*650))
 mixedfile=Path(scratch.name)/'six-mixed.png';mixed.save(mixedfile);dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(mixedfile));page.get_by_role('button',name='Seçilen kartları oku').click();expect(page.locator('.scan-card')).to_have_count(6,timeout=110000);expect(page.locator('.scan-card .scan-review input')).to_have_count(6,timeout=180000);page.wait_for_function("!document.querySelector('.scan-card .scan-review input')?.disabled",timeout=180000);mixednames=page.locator('.scan-card [name=last_name]').evaluate_all('(els)=>els.map(e=>e.value)');assert set(mixednames)==set(people[:6]),mixednames;assert len(posts)==3 and not external;print('Six mixed black/white synthetic cards, exact six names',flush=True)
 # More than ten detected in mixed input stops explicitly before reading/creating review entries.
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files([str(grid10file),names[0]])
 page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(page.locator('.card-scan > [role=status]')).to_contain_text('Çok fazla kart algılandı',timeout=110000)
 expect(page.locator('.scan-card .scan-review input')).to_have_count(0)
 assert len(posts)==3 and not external
 # Two touching cards form an over-wide joined surface: conservative no full-frame OCR.
 overlap=Image.new('RGB',(1800,680),'#354554')
 for i,name in enumerate(['Alpha','Bravo']):
  tile=Image.new('RGB',(800,390),'white');d=ImageDraw.Draw(tile);d.text((30,35),name.upper()+' LTD',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',55),fill='#132334');overlap.paste(tile,(120+i*710,140))
 overlapfile=Path(scratch.name)/'touching.png';overlap.save(overlapfile)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(overlapfile));page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(page.locator('.scan-card').first.get_by_text('Kişileri karıştırmamak için tam fotoğraf okunmadı',exact=False)).to_be_visible(timeout=110000)
 expect(page.locator('.scan-card [name=company]')).to_have_value('')
 expect(page.get_by_role('button',name='Seçilen kartları oku')).to_be_enabled()
 assert len(posts)==3 and not external
 # Textured real-like tabletop synthetic regression: small off-centre card.
 import random
 rng=random.Random(27); textured=Image.new('RGB',(2400,1800));pix=textured.load()
 for y in range(1800):
  for x in range(2400):
   v=95+int(55*((x//47+y//39)%2))+rng.randrange(-12,13);pix[x,y]=(v,v+3,v+5)
 mini=Image.new('RGB',(680,400),'#fafafa');d=ImageDraw.Draw(mini)
 for j,line in enumerate(['TEXTURE LTD','Sample Texture','Sales Manager','texture@example.invalid']):
  d.text((30,33+j*84),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if j==0 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',40),fill='#132334')
 textured.paste(mini,(1350,280));texfile=Path(scratch.name)/'texture.png';textured.save(texfile)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(texfile));page.get_by_role('button',name='Seçilen kartları oku').click()
 card=page.locator('.scan-card').first
 expect(card.locator('.scan-review input')).to_be_visible(timeout=110000)
 expect(page.get_by_role('button',name='Seçilen kartları oku')).to_be_enabled(timeout=110000)
 expect(card.locator('.scan-auto-crop')).to_be_visible()
 expect(card.locator('[name=last_name]')).to_have_value('Texture')
 print('Textured-background off-centre synthetic auto crop/name passed',flush=True)
 # Same-color background defeats edge/contrast detector: user-assisted numeric/touch region.
 white=Image.new('RGB',(2400,1800),'#fafafa');white.paste(mini,(1350,280));manualfile=Path(scratch.name)/'manual.png';white.save(manualfile)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(manualfile));page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(card.locator('.scan-assisted-button')).to_be_enabled(timeout=180000)
 dismiss_notice();card.locator('.scan-assisted-button').click()
 expect(card.locator('.scan-crop-canvas')).to_be_visible()
 card.locator('.scan-crop-fine summary').click()
 # A real emulated touch drag on the lower-right corner enlarges the selection;
 # a second drag inside moves it without changing size. Numeric controls remain accessible.
 canvas=card.locator('.scan-crop-canvas');canvas.scroll_into_view_if_needed();box=canvas.bounding_box();edge=lambda k:float(card.locator('[data-crop-edge='+k+']').input_value());before=(edge('left'),edge('top'),edge('right'),edge('bottom'))
 cdp=page.context.new_cdp_session(page)
 def touch(x,y,dx,dy):
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx,'y':y+dy}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 touch(box['x']+box['width']*before[2]/100,box['y']+box['height']*before[3]/100,box['width']*.08,box['height']*.06);assert edge('right')>before[2] and edge('bottom')>before[3],(before,edge('right'),edge('bottom'));assert card.locator('.scan-crop-preview').evaluate('(c)=>c.width>100&&c.height>100')
 for edge,value in [('left','55'),('top','14'),('right','86'),('bottom','39')]:
  field=card.locator('[data-crop-edge='+edge+']');field.fill(value);field.press('Tab')
 page.on('dialog',lambda d:d.accept())
 card.get_by_role('button',name='Seçili kadrajı oku').click()
 expect(card.locator('.scan-assisted-button')).to_be_enabled(timeout=180000)
 expect(card.locator('.scan-auto-crop')).to_have_text('Elle seçilen kadraj')
 expect(card.locator('[name=last_name]')).to_have_value('Texture')
 expect(card.locator('.scan-processed-label')).to_contain_text('px')
 assert len(posts)==3 and not external
 print('Manual crop numeric edges, processed crop and exact identity passed',flush=True)
 # Blank low-contrast image intentionally yields no safe identity guesses.
 blank=Image.new('RGB',(500,300),'#bbbbbb');blankfile=Path(scratch.name)/'low-quality.png';blank.save(blankfile)
 dismiss_notice();page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(blankfile));page.get_by_role('button',name='Seçilen kartları oku').click()
 expect(card.get_by_text('Okuma kalitesi düşük veya kimlik alanları belirsiz.',exact=False)).to_be_visible(timeout=110000)
 expect(page.get_by_role('button',name='Seçilen kartları oku')).to_be_enabled()
 for name in ['company','first_name','last_name']:expect(card.locator('[name='+name+']')).to_have_value('')
 assert len(posts)==3 and not external
 print('Turkish rotated synthetic exact identity/title and low-quality empty guard passed',flush=True)
 b.close()
server.shutdown()
