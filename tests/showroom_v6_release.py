from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
homes={'tr':'1-index.html','en':'index.html','de':'de-index.html','fr':'fr-index.html'}
expected={'tr':'boyalı/lake','en':'painted/lacquered','de':'lackierte','fr':'peinte/laquée'}
wpc={'tr':'ahşap-plastik','en':'wood–plastic','de':'Holz-Kunststoff','fr':'bois-plastique'}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 for lang,home in homes.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':900},reduced_motion='reduce')
   failures=[]
   p.on('pageerror',lambda e:failures.append(str(e)))
   def route(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/').lstrip('/') or 'index.html')).resolve()
    if r.request.method=='GET' and u.netloc=='arifkosar-source.github.io' and f.is_relative_to(root) and f.is_file():return r.fulfill(path=str(f))

    if u.netloc=='arifkosar-source.github.io' or r.request.method!='GET':failures.append(r.request.url)
    return r.abort()
   p.route('**/*',route)
   start='https://arifkosar-source.github.io/werkar-website/'+home+'?lang='+lang
   p.goto(start,wait_until='domcontentloaded')
   expect(p.locator('#wk-category-entry')).to_have_count(0)
   expect(p.locator('#urunler .category-grid a.category')).to_have_count(15)
   for key in ['doors','windows','winter-gardens']:
    p.locator('#urunler .category[href*="product='+key+'"]').click(position={'x':20,'y':20})
    p.wait_for_url('**product='+key+'**')
    if key=='doors':
     expect(p.locator('.showroom-model-grid article')).to_have_count(107)
     expect(p.locator('.wk-vendor-grid')).to_have_count(0)
     brand=p.locator('.showroom-filters select').last
     assert brand.locator('option').count()==6
     brand.select_option('VarioDor');expect(p.locator('.showroom-model-grid article')).to_have_count(37)
     palettes=p.locator('.wk-colour-palette')
     expect(palettes).to_have_count(8)
     models=['Atlas','Prisma','Supra','Sole','Aura','Soho','Arya','Vivo']
     keys=['pearl','beige','silk','natural']
     for model_index,model in enumerate(models):
      a=p.locator('.showroom-model-grid article[data-model="VarioDor '+model+'"]')
      expect(a.locator('.wk-colour-buttons button')).to_have_count(4)
      for colour_index,colour in enumerate(keys):
       page=16+model_index*4+colour_index
       btn=a.locator('.wk-colour-buttons button[data-colour="'+colour+'"]')
       btn.click()
       expect(btn).to_have_attribute('aria-pressed','true')
       expect(a.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('page-'+str(page)+'.webp$'))
       expect(a.locator('.wk-colour-selected')).to_contain_text(str(page))
       assert a.locator('.model-photo img').evaluate('(x)=>x.decode().then(()=>x.naturalWidth)')==734
       assert 'page='+str(page) in a.locator('.model-photo').get_attribute('data-model-source')
     atlas=p.locator('.showroom-model-grid article[data-model="VarioDor Atlas"]')
     atlas.locator('.wk-colour-buttons button[data-colour="beige"]').click()
     atlas.locator('.model-photo').click()
     expect(p.locator('#model-view')).to_be_visible()
     assert p.locator('#model-view img').get_attribute('src').endswith('page-17.webp')
     assert 'page=17' in p.locator('#model-source').get_attribute('href')
     p.locator('#model-view button').click()
     atlas.locator('.wk-family-technical summary').click()
     expect(atlas.locator('.wk-family-technical')).to_contain_text('895')
     expect(atlas.locator('.wk-family-technical')).to_contain_text('220 mm')
     expect(atlas.locator('.wk-family-technical a')).to_have_count(4)
     assert 'page=51' in atlas.locator('.wk-family-technical a').first.get_attribute('href')
     brand.select_option('');expect(p.locator('.showroom-model-grid article')).to_have_count(107)
     typ=p.locator('.showroom-filters select').first;typ.select_option('lacquer')
     expect(p.locator('.showroom-model-grid article')).to_have_count(42)
     expect(p.locator('.wk-type-note').first).to_contain_text(expected[lang])
     typ.select_option('wpc');expect(p.locator('.showroom-model-grid article')).to_have_count(1)
     expect(p.locator('.wk-type-note').first).to_contain_text(wpc[lang])
     # PKS012 is one raw printed model code, two source-backed finish choices in both filters.
     typ.select_option('lacquer')
     pks=p.locator('.showroom-model-grid article[data-model="PEKSAN PKS 012"]')
     expect(pks).to_have_count(1);expect(pks.locator('[data-surface="lacquer"]')).to_have_attribute('aria-pressed','true')
     expect(pks.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('pks012-lake.webp$'))
     typ.select_option('veneer');expect(pks).to_have_count(1)
     expect(pks.locator('[data-surface="veneer"]')).to_have_attribute('aria-pressed','true')
     expect(pks.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('pks012-veneer.webp$'))
     pks.locator('[data-surface="lacquer"]').focus();pks.locator('[data-surface="lacquer"]').press('Enter')
     expect(pks.locator('.model-photo img')).to_have_attribute('src',__import__('re').compile('pks012-lake.webp$'))
     typ.select_option('steel-compact');expect(p.locator('.showroom-model-grid article')).to_have_count(14)
     expect(p.locator('.wk-finish-swatches button')).to_have_count(55); expect(p.locator('.wk-coded-variants')).to_have_count(0)
     kentrows=p.locator('.showroom-model-grid article')
     assert kentrows.count()==14
     # Check every code-specific thumbnail and link; then add a non-default code.
     codes=set()
     for rowindex in range(14):
      row=kentrows.nth(rowindex)
      buttons=row.locator('.wk-finish-swatches button')
      for optionindex in range(buttons.count()):
       btn=buttons.nth(optionindex);code=btn.get_attribute('data-code');codes.add(code)
       btn.click();expect(btn).to_have_attribute('aria-pressed','true')
       expect(row.locator('.wk-door-model-code')).to_contain_text(code)
       assert row.locator('.model-photo img').evaluate('(x)=>x.decode().then(()=>x.naturalWidth)')>100
       assert 'kent-urban-coded/' in row.locator('.model-photo img').get_attribute('src')
       assert '/kent-kapi-urban/' in row.locator('.model-photo').get_attribute('data-model-source')
     assert len(codes)==55
     p.locator('.showroom-filters input').fill('URB SF 1002')
     expect(p.locator('.showroom-model-grid article')).to_have_count(1)
     card=p.locator('.showroom-model-grid article')
     expect(card.locator('.wk-finish-swatches button[data-code="URB SF 1002"]')).to_have_attribute('aria-pressed','true')
     card.locator('.wk-finish-swatches button[data-code="URB SF 1001"]').focus();card.locator('.wk-finish-swatches button[data-code="URB SF 1001"]').press('Enter')
     expect(card.locator('.wk-door-model-code')).to_contain_text('URB SF 1001')
     card.locator('.wk-finish-swatches button[data-code="URB SF 1002"]').click()
     card.locator('.showroom-add').click()
     expect(p.locator('#quote-list li')).to_contain_text('URB SF 1002')
     p.locator('.showroom-filters input').fill('')

     typ.select_option('');expect(p.locator('.showroom-model-grid article')).to_have_count(107)
     p.locator('.showroom-model-grid article').first.locator('.showroom-add').click()
     expect(p.locator('#quote-list li')).to_have_count(2)
     p.locator('#quote-list .list-links a').last.click()
     p.wait_for_selector('#message'); assert 'URB SF 1002' in p.locator('#message').input_value()
     assert p.locator('#quoteForm').count()==1 and 'basket=' in p.url
    elif key=='windows':
     expect(p.locator('.showroom-model-grid article')).to_have_count(12)
     expect(p.locator('.wk-vendor-grid')).to_have_count(0)
     expect(p.locator('.showroom-model-grid article img')).to_have_count(12)
     expect(p.locator('#quote-list li')).to_have_count(2)
    else:
     expect(p.locator('#specs .range-cards article')).to_have_count(1);expect(p.locator('.showroom-model-grid')).to_have_count(0)
    p.goto(start,wait_until='domcontentloaded')
   assert not failures,(lang,width,failures)
   print(lang,width,'PASS',flush=True)
   p.close()
 b.close()
