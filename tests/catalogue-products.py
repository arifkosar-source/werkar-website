"""Legacy catalogue product links must never offer the old mixed model library."""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
site='https://arifkosar-source.github.io/werkar-website/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang in ['tr','en','de','fr']:
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':844});errors=[];writes=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/'))).resolve()
    if r.request.method!='GET':writes.append(r.request.method);return r.abort()
    return r.fulfill(path=str(f)) if u.netloc=='arifkosar-source.github.io' and f.is_relative_to(root) and f.is_file() else r.abort()
   p.route('**/*',serve)
   # Old archive product link goes to categories, never the mixed library.
   p.goto(site+'catalogues.html?archive=1&lang='+lang+'#products')
   expect(p.locator('#wk-category-entry .wk-category-choice')).to_have_count(3)
   assert p.locator('#product-library:visible').count()==0
   p.locator('#wk-category-entry [data-category=doors]').click()
   rows=p.locator('.showroom-model-grid article');expect(rows).to_have_count(107)
   assert 'v=20261226r2' in p.url
   assert rows.filter(has_text='Highline').count()==0 and rows.filter(has_text='Klasline').count()==0
   assert rows.filter(has_text='KLEIDCO PRIME 90').count()==0
   if width<768:assert len(p.locator('.showroom-model-grid').evaluate('(x)=>getComputedStyle(x).gridTemplateColumns').split())==1
   p.goto(site+'catalogues.html?archive=1&lang='+lang+'&maker=enderpen#products');expect(rows).to_have_count(5)
   assert 'product=windows' in p.url;expect(p.locator('.wk-model-material')).to_have_count(5)
   p.goto(site+'catalogues.html?archive=1&lang='+lang+'&maker=variodor#products');expect(rows).to_have_count(37)
   assert 'product=doors' in p.url
   p.goto(site+'catalogues.html?archive=1&lang='+lang+'&category=doors&maker=kleidco#products');expect(rows).to_have_count(3)
   p.goto(site+'products.html?lang='+lang)
   door=p.locator('a[href*="product=doors"]').first
   assert 'v=20261226r2' in door.get_attribute('href') and '#specs' in door.get_attribute('href')
   door.click();expect(rows).to_have_count(107)
   assert '#specs' in p.url
   p.goto(site+'catalogues.html?archive=1&lang='+lang)
   expect(p.locator('.wk-global-card:visible')).not_to_have_count(0)
   expect(p.locator('#product-library:visible')).to_have_count(0)
   assert p.locator('.wk-global-card[data-maker=enderpen]').get_attribute('data-category')=='windows'
   p.select_option('#maker','enderpen');expect(p.locator('.wk-global-card:visible')).to_have_count(1)
   assert 'Enderpen' in p.locator('.wk-global-card:visible').first.inner_text()
   assert not errors and not writes,(lang,width,errors,writes)
   print(lang,width,'PASS',flush=True);p.close()
 b.close()
