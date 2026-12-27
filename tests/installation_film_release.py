from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright,expect
import hashlib,mimetypes,re
root=Path(__file__).resolve().parents[1]
homes={'tr':'1-index.html','en':'index.html','de':'de-index.html','fr':'fr-index.html'}
site='https://arifkosar-source.github.io/werkar-website/'
def asset(l):return 'images/installation/werkar-'+l+'-v17.mp4'
approved={'tr':'e5fcb1e884c7ffc96d845815d74d012cdf440306b5e780020d9779e7d1b44295','en':'f7bf83c00d3d5571b94b75d47e95e1aad4673b88d6651d17cbdd60ace86370b1','de':'5898a47ba6db4f5cf39e94e05a69230276c1846c67d5c4886bfb667cdc16b417','fr':'3bcab601c52e7ffd631617485de9a4fd06c23fbc783425a8fb891a97a167069b'}
for l,h in approved.items():assert hashlib.sha256((root/asset(l)).read_bytes()).hexdigest()==h
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang,home in homes.items():
  for width in [390,1280]:
   p=b.new_page(viewport={'width':width,'height':844}, reduced_motion='reduce')
   errors=[]; writes=[];missing=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def serve(r):
    u=urlparse(r.request.url);f=(root/unquote(u.path.removeprefix('/werkar-website/') or 'index.html')).resolve()
    if r.request.method!='GET':writes.append(r.request.method);return r.abort()
    if u.netloc!='arifkosar-source.github.io':return r.abort()
    if not f.is_relative_to(root) or not f.is_file():missing.append(u.path);return r.abort()
    if f.suffix=='.mp4':
     data=f.read_bytes();ra=r.request.headers.get('range')
     if ra:
      m=re.fullmatch(r'bytes=(\d+)-(\d*)',ra);a=int(m.group(1));z=int(m.group(2)) if m.group(2) else len(data)-1
      return r.fulfill(status=206,body=data[a:z+1],headers={'content-type':'video/mp4','content-range':f'bytes {a}-{z}/{len(data)}','accept-ranges':'bytes'})
     return r.fulfill(status=200,body=data,content_type='video/mp4')
    return r.fulfill(path=str(f))
   p.route('**/*',serve);p.goto(site+home+'?lang='+lang,wait_until='load')
   expect(p.locator('#urunler .category')).to_have_count(15)
   assert '#installation-film' not in p.url and p.evaluate('window.scrollY')<10,(lang,width,p.url,p.evaluate('window.scrollY'))
   assert p.evaluate("document.querySelector('h1').getBoundingClientRect().top>=0 && document.querySelector('h1').getBoundingClientRect().top<innerHeight")
   v=p.locator('#installation-film video')
   expect(v.locator('source')).to_have_attribute('src',asset(lang))
   expect(v).to_have_attribute('poster','images/installation/poster-'+lang+'-v17.webp')
   assert v.evaluate('(v)=>v.controls&&v.playsInline&&!v.autoplay&&v.paused')
   card=p.locator('#urunler .category[data-product=installation]')
   assert card.get_attribute('href').endswith('#installation-film')
   card.click()
   assert '#installation-film' in p.url
   v.scroll_into_view_if_needed(); r=v.bounding_box()
   assert r['width']<=width and abs(r['width']/r['height']-16/9)<0.05
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   # Validate media decoding through the same origin and native browser player.
   p.evaluate("async()=>{const v=document.querySelector('#installation-film video');await v.play();}")
   p.wait_for_function("document.querySelector('#installation-film video').currentTime>0.05",timeout=15000)
   assert v.evaluate('(v)=>v.duration===75 && !v.error && !v.paused')
   dest={'tr':'en','en':'de','de':'fr','fr':'tr'}[lang]
   p.locator('.wk-picker button').click();link=p.locator('.wk-picker a').filter(has_text={'tr':'Türkçe','en':'English','de':'Deutsch','fr':'Français'}[dest]);print('switch',lang,width,link.get_attribute('href'),flush=True);link.click()
   p.wait_for_load_state('domcontentloaded');print('after',p.url,flush=True);expect(p.locator('#installation-film video source')).to_have_attribute('src',asset(dest),timeout=12000)
   assert p.locator('#installation-film video').evaluate('(v)=>v.paused&&!v.autoplay')
   assert p.evaluate('window.scrollY')<10 and '#installation-film' not in p.url
   assert not errors and not writes and not missing,(lang,width,errors,writes,missing)
   print(lang,width,'PASS (top, manual play, language switch)',flush=True)
   if lang=='en':
    p.goto(site,wait_until='load');assert p.evaluate('window.scrollY')<10 and '#installation-film' not in p.url
    assert p.locator('#installation-film video').evaluate('(v)=>v.paused&&!v.autoplay');print('root',width,'PASS',flush=True)
   p.close()
 b.close()
