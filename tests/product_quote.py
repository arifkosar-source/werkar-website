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
    assert p.locator('#productGuide').evaluate('a=>a.href')==f'{base}/product-detail.html?lang={lang}&product={key}#specs'
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,lang,key)
    if lang=='tr' and key=='windows': p.screenshot(path=f'/tmp/pq{width}.png')
    p.click('#quoteBtn')
    p.wait_for_url('**#quoteForm')
    p.wait_for_load_state()
    assert p.locator('html').get_attribute('lang')==lang
    msg=p.locator('#message').input_value()
    assert msg and key in p.url,(msg,p.url)
    print(width,lang,msg.strip(),flush=True)
   p.close()
  browser.close()
