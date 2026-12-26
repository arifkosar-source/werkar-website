"""Home toolbar separates doors, windows and sliding systems in every language."""
from pathlib import Path
from urllib.parse import urlparse,unquote,parse_qs
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
site='https://arifkosar-source.github.io/werkar-website/'
homes={'tr':('1-index.html','Kapılar','Pencereler','Sürme ve katlanır'),'en':('index.html','Doors','Windows','Sliding and folding'),'de':('de-index.html','Türen','Fenster','Schiebe- und Faltsysteme'),'fr':('fr-index.html','Portes','Fenêtres','Systèmes coulissants et pliants')}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang,(home,doors,windows,sliding) in homes.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':860});errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/'))).resolve()
    return r.fulfill(path=str(f)) if r.request.method=='GET' and u.netloc=='arifkosar-source.github.io' and f.is_relative_to(root) and f.is_file() else r.abort()
   p.route('**/*',serve);p.goto(site+home+'?lang='+lang)
   buttons=p.locator('.system-filters button');assert buttons.count()==7
   expect(p.locator('[data-group=openings]')).to_have_count(0)
   visible=p.locator('#urunler .category:visible')
   expect(visible).to_have_count(15)
   for group,label,product in [('doors',doors,'doors'),('windows',windows,'windows'),('sliding',sliding,'sliding-folding')]:
    button=p.locator('[data-group='+group+']');expect(button).to_have_text(label);button.click()
    expect(button).to_have_attribute('aria-pressed','true');expect(visible).to_have_count(1)
    assert parse_qs(urlparse(visible.first.get_attribute('href')).query)['product']==[product]
    if group=='doors':
     p.fill('#system-query','Highline');expect(visible).to_have_count(0);p.fill('#system-query','')
     expect(visible).to_have_count(1)
   p.locator('[data-group=all]').click();expect(visible).to_have_count(15)
   p.locator('[data-group=doors]').click();visible.first.click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(104)
   p.goto(site+home+'?lang='+lang);p.locator('[data-group=windows]').click();visible.first.click()
   expect(p.locator('.showroom-model-grid article')).to_have_count(12)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert not errors,errors
   print(lang,width,'PASS',flush=True);p.close()
 b.close()
