from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
site='https://arifkosar-source.github.io/werkar-website/'
homes={'tr':'1-index.html','en':'index.html','de':'de-index.html','fr':'fr-index.html'}
head={'tr':'Kapı profilleri ve teknik sistemler','en':'Door profiles and technical systems','de':'Türprofile und technische Systeme','fr':'Profilés de portes et systèmes techniques'}
doors={'KLEIDCO ICON 75 D','KLEIDCO ICON 70 D','KLEIDCO PANORAMA'}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang,home in homes.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':900});errors=[];writes=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/'))).resolve()
    if r.request.method!='GET': writes.append(r.request.method);return r.abort()
    return r.fulfill(path=str(f)) if u.netloc=='arifkosar-source.github.io' and f.is_relative_to(root) and f.is_file() else r.abort()
   p.route('**/*',serve)
   p.goto(site+home+'?lang='+lang)
   p.locator('#urunler .category[href*="product=doors"]').click(position={'x':20,'y':20})
   rows=p.locator('.showroom-model-grid article');expect(rows).to_have_count(104)
   assert not any(x.startswith('KLEIDCO') for x in rows.evaluate_all('(e)=>e.map(x=>x.dataset.model)'))
   assert len(p.locator('#quote-list select option').all())==146
   expect(p.locator('.wk-coded-variants')).to_have_count(0)
   if width==390: assert len(p.locator('.showroom-model-grid').evaluate('(x)=>getComputedStyle(x).gridTemplateColumns').split())==1
   p.locator('.showroom-filters input').fill('VarioDor Atlas');expect(rows).to_have_count(1)
   rows.locator('[data-colour=pearl]').click();expect(rows.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('page-16.webp$'))
   rows.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(1)
   p.locator('.wk-catalog-home-return').click();p.locator('.wk-home-door-profiles').click();expect(p.locator('#specs h2')).to_have_text(head[lang]);expect(rows).to_have_count(3)
   assert set(rows.evaluate_all('(e)=>e.map(x=>x.dataset.model)'))==doors
   expect(p.locator('.wk-model-material')).to_have_count(3)
   assert p.locator('#quote-list select option').count()==4
   rows.filter(has_text='ICON 75 D').locator('.showroom-add').click()
   expect(p.locator('#quote-list li')).to_have_count(2)
   p.locator('.wk-catalog-home-return').click();p.locator('#urunler .category[href*="product=windows"]').click();expect(rows).to_have_count(12)
   assert not doors.intersection(rows.evaluate_all('(e)=>e.map(x=>x.dataset.model)'))
   expect(p.locator('.wk-material-buttons button')).to_have_count(5)
   p.locator('.wk-material-buttons button[data-material=aluminium]').click();expect(rows).to_have_count(7)
   p.locator('.wk-material-buttons button[data-material=pvc]').click();expect(rows).to_have_count(5)
   rows.first.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(3)
   p.locator('#quote-list .list-links a').last.click();p.wait_for_selector('#message')
   msg=p.locator('#message').input_value();assert 'VarioDor Atlas' in msg and 'KLEIDCO ICON 75 D' in msg and 'Highline Classic' in msg
   p.goto(site+'product-detail.html?lang='+lang+'&product=doors&brand=KLEIDCO#specs');expect(rows).to_have_count(3)
   assert not errors and not writes,(lang,width,errors,writes)
   print(lang,width,'PASS',flush=True);p.close()
 b.close()
