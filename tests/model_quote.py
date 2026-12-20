from playwright.sync_api import sync_playwright
import sys
base=sys.argv[1]
with sync_playwright() as pw:
 for engine,width in [(pw.chromium,1440),(pw.webkit,390)]:
  browser=engine.launch(executable_path='/usr/bin/chromium' if engine==pw.chromium else engine.executable_path)
  for lang in ['tr','en','de','fr']:
   p=browser.new_page(viewport={'width':width,'height':880})
   p.set_default_timeout(16000)
   for key,anchor in [('windows','pencereler'),('doors','kapilar')]:
    p.goto(f'{base}/product-detail.html?product={key}&lang={lang}')
    assert p.locator('html').get_attribute('lang')==lang,(lang,p.title())
    assert p.locator('#productGuide').evaluate('a=>a.href')==f'{base}/showroom.html?lang={lang}#{anchor}'
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,lang,key)
    if lang=='tr' and key=='windows': p.screenshot(path=f'/tmp/pq{width}.png')
    p.wait_for_selector('#specs:visible')
    assert p.locator('#specs .spec-actions a').count()==2
    assert p.locator('#specs a[target="_blank"]').count()==(1 if key=='windows' else 2)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    photos=p.locator('#specs .model-photo')
    assert photos.count()==2
    for photo in photos.all():
     photo.scroll_into_view_if_needed()
     photo.locator('img').evaluate('img=>img.decode()')
     photo.click()
     p.locator('#model-view[open] img').evaluate('img=>img.decode()')
     assert p.locator('#model-view img').get_attribute('src')==photo.evaluate('a=>a.href')
     p.click('#model-view button')
    if lang=='tr':p.locator('#specs').screenshot(path=f'/tmp/s7-{width}-{key}.png')
    button=p.locator('#specs .spec-actions a').nth(int(width==390))
    model=button.text_content().split(' →')[0]
    button.click()
    p.wait_for_url('**#quoteForm')
    p.wait_for_load_state()
    assert p.locator('html').get_attribute('lang')==lang
    msg=p.locator('#message').input_value()
    assert model in msg and key in p.url,(msg,p.url)
    print(width,lang,msg.strip(),flush=True)
   p.close()
  browser.close()
