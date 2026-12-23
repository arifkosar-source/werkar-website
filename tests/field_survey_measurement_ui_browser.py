"""Synthetic R40 measurement UI: no real requests/data; four languages, desktop and mobile."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
import os,json
ROOT=Path(__file__).resolve().parents[1]
LABELS={
 'tr':('En (genişlik) (mm)','Boy (yükseklik) (mm)','Adet (ürün sayısı)','Anlık şematik çizim','ölçü değildir'),
 'en':('Width (mm)','Height (mm)','Quantity','Live schematic preview','not a dimension'),
 'de':('Breite (mm)','Höhe (mm)','Stückzahl','Live-Schema','kein Maß'),
 'fr':('Largeur (mm)','Hauteur (mm)','Quantité (éléments)','Aperçu schématique en direct','pas une dimension')}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for lang in ['tr','en','de','fr']:
  for width in [320,390,1280]:
   page=b.new_page(viewport={'width':width,'height':844},has_touch=width<761,accept_downloads=True)
   page.set_default_timeout(5000)
   errors=[];writes=[];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
   def route(r):
    u=urlparse(r.request.url)
    if u.netloc!='example.test':external.append(u.netloc);return r.abort()
    if u.path.startswith('/api/'):
     if r.request.method!='GET':writes.append(r.request.method);return r.abort()
     key=u.path.split('/')[-1]
     if key=='session':return r.fulfill(json={'read':['projects','products'],'write':['projects'],'roles':['project_manager'],'name':'Synthetic'})
     if key=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Synthetic project','code':'P','country_code':'CA','base_currency':'CAD','status':'active'}]})
     return r.fulfill(json={'items':[]})
    f=ROOT/u.path.lstrip('/')
    if f.is_file():return r.fulfill(path=str(f))
    return r.abort()
   page.route('**/*',route)
   page.goto('https://example.test/management.html?lang='+lang)
   page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
   page.evaluate("window.werkarActiveProject.select('p')")
   page.locator('#field-survey-launch').click()
   dlg=page.locator('#field-survey-dialog');f=dlg.locator('#field-survey-form')
   name=lambda k:f.locator('[name='+k+']')
   label=lambda k:f.locator('[data-survey-field='+k+']')
   pic=f.locator('.survey-live-preview svg');picker=f.locator('#field-survey-system-picker')
   expect(label('width')).to_contain_text(LABELS[lang][0]);expect(label('height')).to_contain_text(LABELS[lang][1]);expect(label('qty')).to_contain_text(LABELS[lang][2]);expect(label('qty')).to_contain_text(LABELS[lang][4]);expect(f.locator('.survey-live-preview h3')).to_have_text(LABELS[lang][3])
   assert name('width').get_attribute('placeholder')=='1500' and name('height').get_attribute('placeholder')=='1200'
   expect(name('width')).to_have_attribute('inputmode','decimal');expect(name('qty')).to_have_value('1');expect(pic).to_have_count(0)
   expect(picker.locator('option[value="Enderpen · Highline Plus"]')).to_have_count(1)
   expect(picker.locator('option[value="KLEIDCO · PRIME 90 +"]')).to_have_count(1)
   expect(picker.locator('option[value="KLEIDCO · INVISIBLE SLIDE"]')).to_have_count(0)
   name('width').fill('1500');expect(pic).to_have_count(0);name('height').fill('1200');expect(pic).to_be_visible()
   expect(pic).to_contain_text('1500 mm');expect(pic).to_contain_text('1200 mm')
   name('qty').fill('');expect(pic).to_be_visible();name('qty').fill('2')
   box=pic.bounding_box();assert box['width']<=width
   if width==390 and lang=='tr' and os.environ.get('WERKAR_SCREENSHOTS'):page.screenshot(path='/tmp/r40-measurement.png')
   name('category').select_option('sliding');name('type').select_option('sliding-right')
   expect(picker.locator('option[value="KLEIDCO · INVISIBLE SLIDE"]')).to_have_count(1)
   expect(picker.locator('option[value="Enderpen · Highline Plus"]')).to_have_count(0)
   picker.select_option('KLEIDCO · INVISIBLE SLIDE');expect(name('series')).to_have_value('KLEIDCO · INVISIBLE SLIDE');expect(name('material')).to_have_value('aluminium');expect(pic.locator('line')).to_have_count(4)
   expect(f.locator('.survey-live-preview')).to_contain_text('KLEIDCO · INVISIBLE SLIDE')
   name('material').select_option('pvc');expect(picker.locator('option')).to_have_count(1);expect(name('series')).to_have_value('KLEIDCO · INVISIBLE SLIDE')
   name('material').select_option('aluminium');expect(picker).to_have_value('KLEIDCO · INVISIBLE SLIDE')
   name('unit').select_option('cm');expect(name('width')).to_have_value('150');expect(name('height')).to_have_value('120');expect(pic).to_contain_text('150 cm')
   name('unit').select_option('in');expect(name('width')).to_have_attribute('placeholder','60 1/8');expect(name('width')).to_have_attribute('inputmode','text')
   name('width').fill('60 1/8');name('height').fill('48');expect(pic).to_contain_text('60 1/8 in')
   name('height').fill('0');expect(pic).to_have_count(0);name('height').fill('48');expect(pic).to_be_visible()
   f.locator('button[type=submit]').click();expect(dlg.locator('.survey-card')).to_have_count(1)
   with page.expect_download() as download:dlg.locator('.survey-actions > button').nth(-2).click()
   rows=json.loads(download.value.path().read_text())['rows']
   assert len(rows)==1 and rows[0]['series']=='KLEIDCO · INVISIBLE SLIDE' and rows[0]['width']=='60 1/8' and rows[0]['qty']==2
   assert 'systemPicker' not in rows[0]
   dlg.locator('.survey-card .survey-actions button').first.click();expect(picker).to_have_value('KLEIDCO · INVISIBLE SLIDE');expect(name('width')).to_have_value('60 1/8');expect(pic).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert not errors and not writes and not external,(errors,writes,external)
   print(lang,width,'unit-specific labels, live drawing, filtered system, saved original',flush=True)
   page.close()
 b.close()
