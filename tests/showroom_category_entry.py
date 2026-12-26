from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
base='https://werkar-preview.test/'
labels={'tr':'ÖZEL TEST ÖNİZLEMESİ','en':'PRIVATE TEST PREVIEW','de':'PRIVATE TESTVORSCHAU','fr':'APERÇU PRIVÉ DE TEST'}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 for lang in labels:
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':900})
   misses=[];external=[];writes=[];errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    u=urlparse(r.request.url)
    if r.request.method!='GET':writes.append(r.request.method);return r.abort()
    if u.netloc!='werkar-preview.test':external.append(r.request.url);return r.abort()
    f=(root/unquote(u.path.lstrip('/') or 'index.html')).resolve()
    if f.is_relative_to(root) and f.is_file():return r.fulfill(path=str(f))
    misses.append(u.path);r.abort()
   p.route('**/*',route)
   home={'tr':'1-index.html','en':'index.html','de':'de-index.html','fr':'fr-index.html'}[lang]
   p.goto(base+home+'?lang='+lang,wait_until='domcontentloaded')
   expect(p.locator('#wk-category-entry')).to_have_count(0)
   expect(p.locator('#urunler .category-grid a.category')).to_have_count(15)
   p.locator('#urunler .category[href*="product=doors"]').click(position={'x':20,'y':20})
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   typ=p.locator('.showroom-filters select').first;typ.select_option('lacquer');expect(p.locator('.showroom-model-grid article')).to_have_count(42);typ.select_option('wpc');expect(p.locator('.showroom-model-grid article')).to_have_count(1);typ.select_option('');expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   p.goto(base+home+'?lang='+lang,wait_until='domcontentloaded')
   # The original E-catalogue and showroom links from the home page both lead to clear categories.
   catalog_link=p.locator('main a[href*="catalogues.html"]').first
   catalog_link.click()
   expect(p.locator('#wk-category-entry .wk-category-choice')).to_have_count(3)
   expect(p.locator('.wk-global-grid')).to_be_hidden()
   p.locator('#wk-category-entry [data-category=doors]').click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   expect(p.locator('#projectGallerySection')).to_be_hidden()
   expect(p.locator('#technicalSection')).to_be_hidden()
   expected=['PEKSAN','VarioDor','Kent Kapı','TALI DOORS']
   assert p.locator('.wk-vendor-grid').count()==0; assert p.locator('.showroom-filters select').last.locator('option').evaluate_all('(e)=>e.map(x=>x.value).slice(1)')==expected
   first=p.locator('.showroom-model-grid article > small:first-of-type').evaluate_all('(e)=>e.slice(0,4).map(x=>x.textContent)')
   assert first==expected,(first,expected)
   for brand,count in [('PEKSAN',51),('VarioDor',37),('Kent Kapı',14),('TALI DOORS',2)]:
    p.locator('.showroom-filters select').last.select_option(brand)
    expect(p.locator('.showroom-model-grid article')).to_have_count(count)
    assert p.locator('.showroom-model-grid article > small:first-of-type').first.text_content()==brand
   p.locator('.showroom-filters select').last.select_option('')
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   p.locator('.showroom-filters input').fill('VarioDor Atlas')
   expect(p.locator('.showroom-model-grid article')).to_have_count(1)
   a=p.locator('.showroom-model-grid article');a.locator('.model-photo img').scroll_into_view_if_needed();p.wait_for_function("document.querySelector('.showroom-model-grid article .model-photo img')?.naturalWidth > 0")
   a.locator('.model-photo').click()
   expect(p.locator('#model-view')).to_be_visible()
   expect(p.locator('#model-info')).to_be_visible()
   assert '/catalogs/' in p.locator('#model-source').get_attribute('href')
   p.locator('#model-view button').click()
   a.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(1)
   p.locator('.wk-catalog-home-return').click();p.locator('#urunler .category[href*="product=windows"]').click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(12)
   assert p.locator('.wk-vendor-grid').count()==0; assert p.locator('.showroom-filters select').last.locator('option').evaluate_all('(e)=>e.map(x=>x.value).slice(1)')==['Enderpen','KLEIDCO']
   assert p.locator('.showroom-model-grid article[data-model="VarioDor Atlas"]').count()==0
   p.locator('.showroom-filters select').last.select_option('KLEIDCO')
   expect(p.locator('.showroom-model-grid article')).to_have_count(7)
   wmodel=p.locator('.showroom-model-grid article[data-model="KLEIDCO PRIME 90"]')
   wmodel.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(2)
   p.locator('.wk-catalog-home-return').click();p.locator('#urunler .category[href*="product=winter-gardens"]').click()
   expect(p.locator('#specs .range-cards article')).to_have_count(1)
   assert p.locator('.showroom-model-grid').count()==0
   assert p.locator('#specs').inner_text().find('VarioDor')==-1
   assert p.locator('#specs').inner_text().find('KLEIDCO')==-1
   p.locator('.wk-catalog-home-return').click();p.locator('#urunler .category[href*="product=doors"]').click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   expect(p.locator('#quote-list li')).to_have_count(2)
   p.locator('#quote-list .list-links a').last.click()
   expect(p.locator('#message')).to_have_value(__import__('re').compile('VarioDor Atlas[\\s\\S]*KLEIDCO PRIME 90'))
   assert 'basket=' in p.url  # draft only, never submit
   # Home -> showroom -> door, no mixed legacy sections remain visible.
   p.goto(base+home+'?lang='+lang)
   p.locator('main a[href*="showroom.html"]').first.click()
   expect(p.locator('#wk-category-entry .wk-category-choice')).to_have_count(3)
   expect(p.locator('#kapilar')).to_be_hidden();expect(p.locator('#pencereler')).to_be_hidden();expect(p.locator('#urun')).to_be_hidden()
   p.locator('#wk-category-entry [data-category=doors]').click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,width,'doors')
   # Legacy deep links are redirected, and manufacturer link opens exact filter.
   p.goto(base+'catalogues.html?lang='+lang+'&maker=variodor#products')
   expect(p.locator('.showroom-model-grid article')).to_have_count(37)
   assert not writes and not errors,(lang,width,writes,errors)
   print(lang,width,'OK',flush=True)
   p.close()
 b.close()
