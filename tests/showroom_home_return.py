from pathlib import Path
from urllib.parse import urlparse,unquote,parse_qs
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
site='https://arifkosar-source.github.io/werkar-website/'
homes={'tr':('1-index.html','Ana sayfaya dön'),'en':('index.html','Back to home'),'de':('de-index.html','Zurück zur Startseite'),'fr':('fr-index.html','Retour à l’accueil')}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang,(home,back) in homes.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':900});errors=[];writes=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/'))).resolve()
    if r.request.method!='GET':writes.append(r.request.method);return r.abort()
    return r.fulfill(path=str(f)) if u.netloc=='arifkosar-source.github.io' and f.is_relative_to(root) and f.is_file() else r.abort()
   p.route('**/*',serve);p.goto(site+home+'?lang='+lang)
   for product,count in [('doors',104),('windows',12),('winter-gardens',1)]:
    p.locator('#urunler .category[href*="product='+product+'"]').click(position={'x':20,'y':20})
    rows=p.locator('#specs .range-cards article' if product=='winter-gardens' else '.showroom-model-grid article');expect(rows).to_have_count(count)
    expect(p.locator('.wk-category-switch')).to_have_count(0);expect(p.locator('.wk-door-profile-link')).to_have_count(0)
    link=p.locator('#specs .wk-catalog-home-return');expect(link).to_contain_text(back)
    assert home in link.get_attribute('href') and '#urunler' in link.get_attribute('href') and 'lang='+lang in link.get_attribute('href')
    if product=='doors':
     expect(p.locator('.showroom-filters select')).to_have_count(2);assert p.locator('[list=wk-model-series-options]').count()==1
     p.locator('.showroom-filters select').last.select_option('VarioDor')
     assert p.locator('#wk-model-series-options option[value="VarioDor Atlas"]').count()==1
     assert p.locator('#wk-model-series-options option[value="PEKSAN PKS 002"]').count()==0
     p.locator('.showroom-filters input').fill('VarioDor Atlas');expect(rows).to_have_count(1)
     rows.locator('[data-colour=beige]').click();expect(rows.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('page-17.webp$'))
     rows.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(1)
    link.click();expect(p.locator('#urunler .category')).to_have_count(15)
    assert home in p.url and '#urunler' in p.url
   p.locator('.wk-home-door-profiles').click();expect(p.locator('.showroom-model-grid article')).to_have_count(3)
   expect(p.locator('.wk-category-switch')).to_have_count(0);expect(p.locator('.wk-catalog-home-return')).to_contain_text(back)
   assert not errors and not writes,(lang,width,errors,writes)
   print(lang,width,'PASS',flush=True);p.close()
 b.close()
