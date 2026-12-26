from pathlib import Path
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
base='https://werkar.test/werkar-website/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 for lang in ['tr','en','de','fr']:
  for width in [320,1280]:
   p=b.new_page(viewport={'width':width,'height':900})
   p.set_default_timeout(10000)
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(route):
    u=urlparse(route.request.url);f=(root/u.path.removeprefix('/werkar-website/')).resolve()
    if route.request.method!='GET':return route.abort()
    return route.fulfill(path=str(f)) if u.netloc=='werkar.test' and f.is_relative_to(root) and f.is_file() else route.abort()
   p.route('**/*',serve)
   for category,number,model in [('doors',104,'VarioDor Atlas'),('windows',12,'Highline Classic')]:
    p.goto(base+'product-detail.html?product='+category+'&lang='+lang+'#specs',wait_until='domcontentloaded')
    expect(p.locator('.showroom-model-grid article')).to_have_count(number)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert 'undefined' not in p.locator('.showroom-model-grid').inner_text()
    models=p.locator('.showroom-model-grid article').evaluate_all("(x)=>x.map(n=>n.dataset.model)")
    if category=='windows':
     assert len([m for m in models if m.startswith('KLEIDCO')])==7
     assert p.locator('article a[href="https://kleidco.com/en/systems/wds"]').count()==7
     p.locator('.showroom-filters select').select_option('KLEIDCO')
     expect(p.locator('.showroom-model-grid article')).to_have_count(7)
     p.locator('.showroom-filters select').select_option('')
     expect(p.locator('.showroom-model-grid article')).to_have_count(12)
    else:
     assert not any(m in models for m in ['KLEIDCO PRIME 90','KLEIDCO ICON 70 BV','KLEIDCO BASIC 60'])

    p.locator('.showroom-filters input').fill(model)
    expect(p.locator('.showroom-model-grid article')).to_have_count(1)
    a=p.locator('.showroom-model-grid article')
    expect(a).to_have_attribute('data-model',model)
    img=a.locator('.model-photo img');img.scroll_into_view_if_needed()
    expect(img).to_be_visible()
    assert img.evaluate('(x)=>x.complete && x.naturalWidth>0')
    a.locator('.model-photo').click()
    expect(p.locator('#model-view')).to_be_visible()
    expect(p.locator('#model-info')).to_be_visible()
    expect(p.locator('#model-source')).to_be_visible()
    p.locator('#model-view button').click()
    a.locator('.showroom-add').click()
    expect(p.locator('#quote-list li')).to_have_count(1 if category=='doors' else 2)
    assert p.locator('#quote-list select option').count()==(146 if category=='doors' else number+1)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   p.locator('#quote-list .list-links a').last.click()
   p.wait_for_selector('#message')
   assert 'VarioDor Atlas' in p.locator('#message').input_value() and 'Highline Classic' in p.locator('#message').input_value()
   assert not errors,errors
   print(lang,width,'OK',flush=True);p.close()
 b.close()
