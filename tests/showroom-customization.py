"""Browser regression for the shared door customization flow, no external writes."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=os.getenv('WERKAR_TEST_URL','http://127.0.0.1:4396/')
BRANDS=['peksan','variodor','kent','tali','kleidco','enderpen','saray','kompen']
PREVIEW=Path(os.getenv('WERKAR_PREVIEW_DIR','/workspace/scratch/222c0742f9d7/werkar-door-customization-preview'))
PREVIEW.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 for lang,width in [('tr',1280),('en',390),('de',320),('fr',390)]:
  b=w.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {'executable_path':'/tmp/chromium'} if Path('/tmp/chromium').exists() else {}),args=['--no-sandbox','--single-process','--no-zygote'])
  p=b.new_page(viewport={'width':width,'height':844});errors=[];requests=[]
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
  show=True
  p.route('**/api/public/supplier-publication?*',lambda r:r.fulfill(json={'country':'TR','visible':BRANDS,'sourceVisible':BRANDS,'nameOnlyVisible':['dortek'] if show else []},headers={'access-control-allow-origin':'*'}))
  p.goto(ROOT+'door-studio.html?lang='+lang+'&country=TR',wait_until='domcontentloaded')
  p.wait_for_function("document.querySelector('#models').children.length>=121")
  count=p.locator('#models > article').count()
  assert p.locator('#models .card-actions .primary').count()==count
  assert p.locator('#models .card-actions .secondary').count()==count
  assert p.locator('#models .card-palette').count()==count
  def open_custom(card):
   card.locator('.card-actions .secondary').click()
   assert p.locator('#modelDialog').is_visible() and p.locator('#step3').is_visible()
   assert p.locator('#three').is_visible() and p.locator('#three polygon').count()>0
  def back_gallery():
   p.locator('#galleryReturn').click()
   if p.locator('#modelDialog').is_visible():p.locator('#galleryReturn').click()
   assert not p.locator('#modelDialog').is_visible()
  # All currently visible references and a sample of every normal supplier.
  for model in ['VarioDor Atlas','VarioDor Neo','PEKSAN PKS 002','Kent Kapı','TALI DOORS WPC']:
   card=p.locator('[data-model]').filter(has_text=model).first;open_custom(card)
   assert not p.locator('#referenceDesignNote').is_visible()
   p.locator('#width').fill('95');p.locator('#height').fill('210')
   before=p.locator('#three').inner_html();p.locator('#openingAngle').fill('40')
   assert p.locator('#three').inner_html()!=before
   if model=='PEKSAN PKS 002':
    p.locator('#next').click();assert '(1)' in p.locator('#quoteHeading').inner_text()
   back_gallery()
  refs=p.locator('[data-reference-model]')
  cases=[0,5,11,12,16] if lang!='tr' else list(range(17))
  for i in cases:
   card=refs.nth(i);card.locator('.color-option').nth(1).click();name=card.locator('h3').inner_text()
   open_custom(card);assert name in p.locator('#modelDialogTitle').inner_text()
   assert p.locator('#referenceDesignNote').is_visible() and not p.locator('#source').is_visible()
   assert p.locator('#source').get_attribute('href') is None
   assert p.locator('#colors .color-option').nth(1).get_attribute('aria-pressed')=='true'
   p.locator('#colors .color-option').nth(2).click()
   p.locator('#width').fill('97');p.locator('#height').fill('212')
   p.locator('#thickness').fill('15')
   p.locator('#frame').select_option('frameCustom')
   p.locator('#frameCustomText').fill('RAL test')
   if i==0:
    p.locator('#photoTab').click();assert p.locator('#mainImage').is_visible() and 'dortek-approved' in p.locator('#mainImage').get_attribute('src')
    p.locator('#diagramTab').click();assert p.locator('#diagram').is_visible()
    p.locator('#threeTab').click()
    if lang in ('tr','en'):p.screenshot(path=str(PREVIEW/f'{lang}-customization.png'))
   p.locator('#next').click();assert p.locator('#step4').is_visible()
   assert '(1)' in p.locator('#quoteHeading').inner_text() and not p.locator('#viewStudioQuote').is_visible()
   assert name in p.locator('#summary').inner_text()
   p.locator('#galleryReturn').click();assert p.locator('#step3').is_visible()
   assert p.locator('#width').input_value()=='97';back_gallery()
   assert card.locator('.color-option').nth(2).get_attribute('aria-pressed')=='true'
   if i==0:
    open_custom(card);assert p.locator('#width').input_value()=='97';back_gallery()
  refs.first.locator('.card-actions .primary').click();dlg=p.locator('.dortek-image-dialog');assert dlg.is_visible()
  dlg.locator('.reference-customize').click();assert p.locator('#step3').is_visible() and not dlg.is_visible();back_gallery()
  p.select_option('#brand','name-only:dortek');assert p.locator('#models .card-actions .secondary').count()==17
  if lang=='tr':refs.first.scroll_into_view_if_needed();p.screenshot(path=str(PREVIEW/'tr-gallery.png'))
  show=False;p.reload(wait_until='domcontentloaded');p.wait_for_function("document.querySelector('#models').children.length>=104")
  assert p.locator('[data-reference-model]').count()==0 and p.locator('#models .card-actions .secondary').count()==p.locator('#models > article').count()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not any('dortek.com.tr' in r for r in requests),requests
  assert not errors,errors
  print(lang,width,'PASS: all cards offer both actions; normal quote, reference-only design, dimensions, colors, summary, return and market gate',flush=True)
  b.close()
