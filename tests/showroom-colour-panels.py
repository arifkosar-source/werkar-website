"""Browser regression for documented colour panels and safe missing-data state.
Run against repo HTTP server; no real API writes or external product requests."""
import os
from playwright.sync_api import sync_playwright
ROOT=os.getenv('WERKAR_TEST_URL','http://127.0.0.1:4395/')
BRANDS=['peksan','variodor','kent','tali','kleidco','enderpen','saray','kompen']
with sync_playwright() as w:
 for lang,width in [('tr',1280),('en',390),('de',320),('fr',390)]:
  b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--single-process','--no-zygote'])
  p=b.new_page(viewport={'width':width,'height':844});errors=[];requests=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda r:requests.append(r.url))
  show=True
  p.route('**/api/public/supplier-publication?*',lambda r:r.fulfill(json={'country':'TR','visible':BRANDS,'sourceVisible':BRANDS,'nameOnlyVisible':['dortek'] if show else []},headers={'access-control-allow-origin':'*'}))
  p.goto(ROOT+'door-studio.html?lang='+lang+'&brand=Dortek',wait_until='domcontentloaded');p.wait_for_function("document.querySelectorAll('[data-reference-model]').length===17")
  d=p.locator('[data-reference-model]');assert d.locator('.card-palette').count()==17
  assert d.nth(0).locator('.color-option').count()==3 and d.nth(3).locator('.color-option').count()==5 and d.nth(16).locator('.color-option').count()==3
  card=d.first;before=card.locator('img').get_attribute('src');card.locator('.color-option').nth(1).click();assert card.locator('.color-option').nth(1).get_attribute('aria-pressed')=='true';assert card.locator('img').get_attribute('src')==before
  card.locator('.model-photo').click();dlg=p.locator('.dortek-image-dialog');assert dlg.locator('.color-option').nth(1).get_attribute('aria-pressed')=='true';dlg.locator('.color-option').nth(2).click();dlg.locator('.dortek-image-bar button').click();assert card.locator('.color-option').nth(2).get_attribute('aria-pressed')=='true';assert d.locator('a').count()==0
  if lang=='tr': p.screenshot(path='/tmp/werkar-colour-dortek-desktop.png')
  p.select_option('#brand','all');p.wait_for_function("document.querySelector('#models').children.length===121")
  assert p.locator('#models .card-palette').count()==121
  neo=p.locator('[data-model="VarioDor Neo"]');assert neo.locator('.color-option').count()==6;im=neo.locator('.model-photo img').get_attribute('src');neo.locator('.color-option').nth(2).click();assert neo.locator('.model-photo img').get_attribute('src')==im;assert neo.locator('.color-option').nth(2).get_attribute('aria-pressed')=='true'
  atlas=p.locator('[data-model="VarioDor Atlas"]');assert atlas.locator('.color-option').count()==4;im=atlas.locator('.model-photo img').get_attribute('src');atlas.locator('.color-option').first.click();assert atlas.locator('.model-photo img').get_attribute('src')!=im
  assert p.locator('[data-model="PEKSAN PKS 002"] .card-palette .color-option').count()==0;assert p.locator('[data-model="PEKSAN PKS 002"] .card-palette .palette-note').is_visible();assert p.locator('[data-model="PEKSAN PKS 012"] .color-option').count()==2
  p.locator('[data-model="TALI DOORS WPC"] details summary').click();assert p.locator('[data-model="TALI DOORS WPC"] details').get_attribute('open') is not None
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if lang=='tr': neo.scroll_into_view_if_needed();p.screenshot(path='/tmp/werkar-colour-variodor-desktop.png')
  show=False;p.reload(wait_until='domcontentloaded');p.wait_for_function("document.querySelector('#models').children.length===104");assert p.locator('[data-reference-model]').count()==0
  show=True;p.goto(ROOT+'product-detail.html?lang='+lang+'&product=windows#specs',wait_until='domcontentloaded');p.wait_for_function("document.querySelectorAll('[data-model] .wk-colour-palette').length===12")
  window=p.locator('[data-model="Highline Classic"]');assert window.locator('[data-finish]').count()==23;window.locator('[data-finish="base-beige"]').click();assert window.locator('[data-finish="base-beige"]').get_attribute('aria-pressed')=='true';window.locator('details summary').click();window.locator('[data-finish="film-13"]').click();assert window.locator('[data-finish="film-13"]').get_attribute('aria-pressed')=='true'
  assert p.locator('[data-model="KLEIDCO PRIME 90"] .wk-colour-palette').is_visible();assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
  assert not any('dortek.com.tr' in r for r in requests),requests
  if lang=='tr': window.scroll_into_view_if_needed();p.screenshot(path='/tmp/werkar-colour-window-desktop.png')
  print(lang,width,'PASS: 121 doors, 12 windows, model/family/unknown controls, source hidden, no errors or overflow',flush=True);b.close()
