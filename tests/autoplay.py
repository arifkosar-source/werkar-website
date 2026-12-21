import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 for engine,width in [(w.chromium,1440),(w.webkit,390)]:
  b=engine.launch(executable_path='/usr/bin/chromium' if width==1440 else engine.executable_path)
  p=b.new_page(viewport={'width':width,'height':880},reduced_motion='no-preference')
  p.goto(sys.argv[1]+'/1-index.html?lang=tr',wait_until='domcontentloaded')
  for i,src in enumerate(['home-hero','hero-residence','remote-39','home-hero']):
   p.wait_for_function("src=>document.querySelector('.hero-photo.active')?.src.includes(src)",arg=src,timeout=9000)
   p.wait_for_timeout(1100)
   p.locator('.hero').screenshot(path=f'/tmp/v14-{width}-{i}.png')
  pause=p.locator('.rotation')
  pause.click()
  p.wait_for_timeout(6500)
  assert 'home-hero' in p.locator('.hero-photo.active').get_attribute('src')
  pause.click()
  p.wait_for_selector('.hero-photo.active[src*="residence"]',timeout=8500)
  p.emulate_media(reduced_motion='reduce')
  p.wait_for_selector('.rotation[aria-label="Geçişleri başlat"]')
  print(width,'OK',flush=True)
  b.close()
