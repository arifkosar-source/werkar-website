from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as w:
 for engine,width in [(w.chromium,1440),(w.webkit,390),(w.chromium,320)]:
  b=engine.launch(executable_path='/usr/bin/chromium' if width!=390 else engine.executable_path)
  for lang,file in [('tr','1-index'),('en','index'),('fr','fr-index'),('de','de-index')]:
   p=b.new_page(viewport={'width':width,'height':900})
   p.set_default_timeout(9000)
   p.goto(f'{sys.argv[1]}/{file}.html?lang={lang}',wait_until='domcontentloaded')
   group=p.locator('.feature-switch')
   for n,key in enumerate(['windows','facades','bioclimatic-pergolas','windows']):
    if n==1:group.locator('button').last.click()
    if n==2:group.locator('a:visible').press('ArrowRight')
    if n==3:group.locator('button').last.click()
    group.locator(f'a[href*="product={key}"]:visible').wait_for()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert group.locator('a:visible').count()==1
    assert 'lang='+lang in group.locator('a:visible').get_attribute('href')
    if n==2:assert p.evaluate("document.activeElement.matches('.feature-switch a')")
    if lang=='tr' and n<3:p.locator('.hero').screenshot(path=f'/tmp/hero12-{width}-{n}.png')
   group.locator('button').first.click()
   group.locator('a[href*="bioclimatic"]:visible').wait_for()
   assert p.locator('.category:visible').count()==15
   p.close()
   print(width,lang,'OK',flush=True)
  b.close()
