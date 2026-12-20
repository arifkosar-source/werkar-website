import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 for engine,width in [(pw.webkit,390),(pw.chromium,1440)]:
  b=engine.launch(executable_path='/usr/bin/chromium' if width==1440 else engine.executable_path)
  p=b.new_page(viewport={'width':width,'height':860})
  p.set_default_timeout(15000)
  for lang in ['tr','fr','de','en']:
   for key in ['sliding-folding','facades','winter-gardens','bioclimatic-pergolas',
               'glass-aluminum','retractable-pergolas','awnings','shower-interior-glass',
               'stairs-railings','renovation-custom','office-partitions','installation','aluminium-fences-garden']:
    p.goto(f'{sys.argv[1]}/product-detail.html?product={key}&lang={lang}',wait_until='domcontentloaded')
    section=p.locator('#specs')
    section.wait_for()
    assert section.get_attribute('data-lang')==lang
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,key)
    photos=section.locator('.model-photo')
    assert photos.count()==(2 if key in ('sliding-folding','facades') else 1)
    for photo in photos.all():
     photo.scroll_into_view_if_needed()
     photo.locator('img').evaluate('img=>img.decode()')
    if lang=='tr':
     section.screenshot(path=f'/tmp/{key}-{width}.png')
     photos.first.click()
     p.click('#model-view button')
     card=section.locator('article').nth(-1 if width==390 else 0)
     name=card.locator('h3' if photos.count()==2 else 'img')
     model=name.inner_text() if photos.count()==2 else name.get_attribute('alt')
     card.locator('.spec-actions a').click()
     p.wait_for_url('**#quoteForm')
     assert model in p.locator('#message').input_value(),model
   print(width,lang,'OK',flush=True)
  b.close()
