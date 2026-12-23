from pathlib import Path
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for locale in ['tr','en','de','fr']:
  for width,role in [(1366,'administrator'),(390,'administrator'),(320,'auditor')]:
   page=browser.new_page(viewport={'width':width,'height':820});page.set_default_timeout(6000)
   errors=[];posts=[];fail=[True];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   resources=['projects','products','project_products'];project={'id':'p','code':'P','name':'Synthetic project','country_code':'CA','base_currency':'CAD','status':'active'}
   def mock(route):
    u=urlparse(route.request.url);p=u.path
    if u.netloc!='example.test': external.append(u.netloc);return route.abort()
    if p.startswith('/api/'):
     key=p.rsplit('/',1)[-1]
     if route.request.method=='POST' and key=='products':
      posts.append(route.request.post_data_json)
      if fail[0]:return route.fulfill(status=400,json={'error':'Invalid payload'})
      return route.fulfill(status=201,json={'id':'new-product'})
     if key=='session':return route.fulfill(json={'read':resources,'write':resources if role=='administrator' else [],'roles':[role],'name':'Synthetic User'})
     if key=='projects':return route.fulfill(json={'projects':[project]})
     return route.fulfill(json={'items':[]})
    f=ROOT/p.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock)
   # Direct navigation (no lang query) must honour the same persisted language as the flag.
   if width==390:
    page.add_init_script("localStorage.setItem('werkarLang',"+repr(locale)+")")
    page.goto('https://example.test/management.html')
   else:
    page.add_init_script("localStorage.setItem('werkarLang','"+('tr' if locale=='en' else 'en')+"')")
    page.goto('https://example.test/management.html?lang='+locale)
   assert page.locator('html').get_attribute('lang')==locale
   page.locator('#auth button').click()
   expect(page.locator('#panel')).to_be_visible()
   page.evaluate("document.querySelector('[data-operational-link=products]').click()")
   expect(page.locator('#wk-grid button')).to_have_count(93)
   expect(page.locator('#products-form')).not_to_be_visible()
   search=page.locator('#wk-browser input[type=search]')
   search.fill('PKS 045')
   card=page.locator('[data-catalog-id=peksan-22]')
   expect(card).to_be_visible();card.click()
   detail=page.locator('#wk-detail')
   expect(detail).to_be_visible()
   expect(detail.locator('img')).to_have_attribute('src','images/project-catalog/peksan-22.jpg')
   expect(detail.locator('img')).to_be_visible()
   expect(detail.locator('.wk-detail-facts')).to_contain_text('PKS 045')
   expected={'tr':('Ürün detayları','Lake','İç kapı','Ürün adı','08 - Açıklıklar - Kapı ve pencere'),'en':('Product details','Lacquered','Interior door','Product name','08 - Openings - Doors & Windows'),'de':('Produktdetails','Lackiert','Innentür','Produktname','08 - Öffnungen - Türen und Fenster'),'fr':('Détails du produit','Laqué','Porte intérieure','Nom du produit','08 - Ouvertures - Portes et fenêtres')}[locale]
   expect(detail.locator('.wk-dialog-header')).to_contain_text(expected[0])
   expect(detail.locator('.wk-detail-facts')).to_contain_text(expected[2])
   expect(card).to_contain_text(expected[1])
   assert page.evaluate("document.querySelector('.wk-picker-toggle').innerText").startswith(locale.upper())
   result=page.evaluate("""()=>window.werkarCatalogUI.localizedRecord({sku:'WK-PEKSAN-22',name:'PEKSAN Lake · PKS 045',technical_specs:'İç kapı · Lake'})""")
   assert result['technical_specs']==expected[2]+' · '+expected[1]
   assert expected[1] in result['name']
   assert page.evaluate("window.werkarCatalogUI.localizedRecord({sku:'WK-PEKSAN-22',name:'Custom name',technical_specs:'Custom note'}).technical_specs")=='Custom note'
   image=detail.locator('.wk-image-viewport img');old=image.bounding_box()['width']
   detail.locator('.wk-zoom-button').click();expect(detail.locator('.wk-image-viewport')).to_have_class('wk-image-viewport wk-zoomed')
   assert image.bounding_box()['width']>old
   detail.locator('.wk-zoom-button').click();assert image.bounding_box()['width']<=old+2
   assert page.evaluate("document.querySelector('#wk-detail').getBoundingClientRect().width<=innerWidth")
   if width==1366:
    if os.environ.get('WERKAR_SCREENSHOTS') and locale=='tr':page.screenshot(path='/tmp/r37-detail.png')
    bounds=detail.locator('.wk-detail-layout').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length")
    assert bounds==2 and image.bounding_box()['height']>400
   if role=='administrator':
    detail.locator('.wk-primary').click()
    entry=page.locator('#wk-product-entry')
    expect(entry).to_be_visible()
    if os.environ.get('WERKAR_SCREENSHOTS') and locale=='tr' and width==1366:page.screenshot(path='/tmp/r37-entry.png')
    expect(entry.locator('.wk-entry-photo img')).to_have_attribute('src','images/project-catalog/peksan-22.jpg')
    expect(page.locator('#products-form [name=sku]')).to_have_value('WK-PEKSAN-22')
    expect(page.locator('#products-form [name=model]')).to_have_value('PKS 045')
    expect(page.locator('#products-form [name=name]')).to_have_value('PEKSAN '+expected[1]+' · PKS 045')
    expect(page.locator('#products-form [name=technical_specs]')).to_have_value(expected[2]+' · '+expected[1])
    expect(page.locator('#products-form [data-master="products.name"]')).to_contain_text(expected[3])
    expect(page.locator('#products-form label:has([name=category]) input[role=combobox]')).to_have_value(expected[4])
    assert page.evaluate("document.querySelector('#wk-product-entry').getBoundingClientRect().width<=innerWidth")
    page.locator('#products-form [name=name]').fill('Synthetic draft')
    entry.locator('.wk-dialog-close').click()
    expect(entry).not_to_be_visible()
    expect(search).to_have_value('PKS 045')
    expect(card).to_be_focused()
    card.click();detail.locator('.wk-primary').click()
    expect(page.locator('#products-form [name=name]')).to_have_value('Synthetic draft')
    # Request failures stay visible inside the entry panel; confirmed save returns to the filtered list.
    page.locator('#products-form > button[type=submit],#products-form > button[data-master=save]').last.click()
    expect(entry.locator('.wk-entry-status')).not_to_have_text('')
    assert len(posts)==1 and entry.is_visible()
    expect(entry.locator('.wk-dialog-close')).to_be_enabled()
    fail[0]=False
    page.locator('#products-form > button[type=submit],#products-form > button[data-master=save]').last.click()
    expect(entry).not_to_be_visible()
    expect(search).to_have_value('PKS 045');assert len(posts)==2
   else:
    expect(detail.locator('.wk-primary')).to_have_count(0)
    expect(page.locator('#wk-new-product')).not_to_be_visible()
    detail.locator('.wk-dialog-close').click()
   search.fill('PKS 012');page.locator('[data-catalog-id=peksan-36]').click()
   expect(detail.locator('.wk-dialog-header')).to_contain_text(expected[0])
   expect(detail.locator('.wk-detail-facts')).to_contain_text({'tr':'Ahşap kaplama','en':'Wood veneer','fr':'Placage bois','de':'Holzfurnier'}[locale])
   expect(detail.locator('.wk-detail-facts')).to_contain_text({'tr':'İki seride aynı kod var.','en':'Duplicate code.','fr':'Code en double.','de':'Doppelter Code.'}[locale])
   detail.locator('.wk-dialog-close').click()
   search.fill('URB DV 1001');page.locator('[data-catalog-id=kent-53]').click()
   expect(detail.locator('.wk-detail-facts ul li')).to_have_count(3);detail.locator('.wk-dialog-close').click()
   search.fill('INVISIBLE SLIDE');page.locator('[data-catalog-id=catalog-84]').click()
   expect(detail.locator('.wk-detail-facts')).to_contain_text('4000 mm')
   expect(detail.locator('a').last).to_have_attribute('href','https://arifkosar-source.github.io/werkar-website/catalogs/turkey/kleidco/WERKAR_Kleidco_2026-mobile/44.webp')
   detail.locator('.wk-dialog-close').click()
   assert not errors,errors
   assert not external,external
   print(locale,width,role,'pass')
   page.close()
 browser.close()

