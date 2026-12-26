from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
homes={'tr':'1-index.html','en':'index.html','de':'de-index.html','fr':'fr-index.html'}
al={'tr':'Alüminyum','en':'Aluminium','de':'Aluminium','fr':'Aluminium'}
wood={'tr':'Ahşap','en':'Wood','de':'Holz','fr':'Bois'}
mel={'tr':'Melamin kaplama','en':'Melamine finish','de':'Melaminbeschichtung','fr':'Finition mélaminée'}
empty={'tr':'henüz doğrulanmış pencere katalog ürünü yok','en':'No verified window catalogue item','de':'Noch kein bestätigter Fenster-Katalogeintrag','fr':'Aucun produit fenêtre vérifié'}
shared={'tr':'ortak kapı/pencere sistemi','en':'shared door/window system','de':'gemeinsames Tür-/Fenstersystem','fr':'système commun porte/fenêtre'}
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
   p.route('**/*',route);start='https://arifkosar-source.github.io/werkar-website/'+home+'?lang='+lang
   p.goto(start,wait_until='domcontentloaded')
   expect(p.locator('#wk-category-entry')).to_have_count(0)
   expect(p.locator('#urunler .category-grid a.category')).to_have_count(15)
   p.locator('#urunler .category[href*="product=windows"]').click(position={'x':20,'y':20})
   p.wait_for_url('**product=windows**')
   rows=p.locator('.showroom-model-grid article');expect(rows).to_have_count(12)
   expect(p.locator('.wk-material-buttons button')).to_have_count(5)
   assert p.locator('.wk-material-buttons button').evaluate_all('(e)=>e.map(x=>x.dataset.material)')==['all','aluminium','pvc','wood','melamine']
   expect(p.locator('[data-material="aluminium"].wk-model-material')).to_have_count(7)
   expect(p.locator('[data-material="pvc"].wk-model-material')).to_have_count(5)
   expect(p.locator('.wk-material-buttons button[data-material="wood"]')).to_have_text(wood[lang])
   expect(p.locator('.wk-material-buttons button[data-material="melamine"]')).to_have_text(mel[lang])
   assert p.locator('.showroom-model-grid article h3').evaluate_all('(e)=>e.every(x=>x.nextElementSibling.classList.contains("wk-model-material"))')
   p.locator('.wk-material-buttons button[data-material="aluminium"]').click()
   expect(rows).to_have_count(7)
   expect(p.locator('.wk-window-comparison')).to_be_hidden()
   expect(p.locator('.wk-model-material').first).to_have_text(al[lang])
   expect(rows.filter(has_text=shared[lang])).to_have_count(5)
   assert p.locator('.showroom-model-grid article img').evaluate_all('(e)=>Promise.all(e.map(x=>x.decode().then(()=>x.naturalWidth>0)))')==[True]*7
   brand=p.locator('.showroom-filters select').last;search=p.locator('.showroom-filters input')
   brand.select_option('KLEIDCO');search.fill('PRIME 90 +');expect(rows).to_have_count(1)
   article=rows.first
   article.locator('.model-photo').click();expect(p.locator('#model-view')).to_be_visible()
   expect(p.locator('#model-info')).to_contain_text(al[lang]);expect(p.locator('#model-info')).to_contain_text(shared[lang]);p.locator('#model-view button').click()
   article.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_contain_text('KLEIDCO PRIME 90 +')
   brand.select_option('Enderpen');expect(rows).to_have_count(0)
   p.locator('.wk-clear-filters').click();expect(rows).to_have_count(12)
   p.locator('.wk-material-buttons button[data-material="pvc"]').focus()
   p.locator('.wk-material-buttons button[data-material="pvc"]').press('Enter');expect(rows).to_have_count(5)
   expect(p.locator('.wk-model-material').first).to_have_text('PVC')
   brand.select_option('Enderpen');search.fill('Klasline');expect(rows).to_have_count(3)
   assert p.locator('.showroom-model-grid article img').evaluate_all('(e)=>Promise.all(e.map(x=>x.decode().then(()=>x.naturalWidth>0)))')==[True]*3
   for key in ['wood','melamine']:
    p.locator('.wk-material-buttons button[data-material="'+key+'"]').click();expect(rows).to_have_count(0)
    expect(p.locator('.wk-material-status')).to_contain_text(empty[lang])
    expect(p.locator('.wk-window-comparison')).to_be_hidden()
   p.locator('.wk-clear-filters').click();expect(rows).to_have_count(12)
   expect(p.locator('.wk-material-buttons button[data-material="all"]')).to_have_attribute('aria-pressed','true')
   p.locator('.wk-material-buttons button[data-material="aluminium"]').click();expect(rows).to_have_count(7)
   p.locator('.wk-material-buttons button[data-material="all"]').click();expect(rows).to_have_count(12)
   expect(p.locator('#quote-list li')).to_have_count(1)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   # Switch to doors and retain exact quote; then original home winter garden entry.
   p.locator('.wk-catalog-home-return').click();p.locator('#urunler .category[href*="product=doors"]').click();expect(rows).to_have_count(104)
   expect(p.locator('.wk-material-buttons')).to_have_count(0)
   typ=p.locator('.showroom-filters select').first;typ.select_option('steel-compact');expect(rows).to_have_count(14)
   expect(p.locator('.wk-finish-swatches button')).to_have_count(55); expect(p.locator('.wk-coded-variants')).to_have_count(0)
   p.locator('.showroom-filters input').fill('URB SF 1002');expect(rows).to_have_count(1)
   expect(rows.locator('.wk-finish-swatches button[data-code="URB SF 1002"]')).to_have_attribute('aria-pressed','true')
   rows.locator('.showroom-add').click();expect(p.locator('#quote-list li')).to_have_count(2)
   p.locator('#quote-list .list-links a').last.click();p.wait_for_selector('#message'); assert 'URB SF 1002' in p.locator('#message').input_value() and 'KLEIDCO PRIME 90 +' in p.locator('#message').input_value()
   assert p.locator('#quoteForm').count()==1 and 'basket=' in p.url; assert 'basket=' in p.locator('#onlineForm').get_attribute('href'); expect(p.locator('#quote-basket-transfer button')).to_be_visible()
   p.goto(start,wait_until='domcontentloaded')
   p.locator('#urunler .category[href*="product=winter-gardens"]').click(position={'x':20,'y':20});expect(p.locator('#specs .range-cards article')).to_have_count(1)
   expect(p.locator('.showroom-model-grid')).to_have_count(0)
   assert not failures,(lang,width,failures)
   print(lang,width,'PASS',flush=True);p.close()
 b.close()
