from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
root=Path(__file__).resolve().parent.parent
with sync_playwright() as w:
 b=w.webkit.launch()
 for lang in ['tr','en','de','fr']:
  p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,service_workers='block')
  p.set_default_timeout(3000)
  def mock(r):
   url=urlsplit(r.request.url)
   if url.hostname!='werkar.test':return r.abort()
   if url.path=='/api/inquiries':
    calls.append(r.request.method)
    if status=='error':return r.fulfill(status=503,json={'ok':False})
    return r.fulfill(status=201,json={'ok':True,'id':'20261212-1315-1','notificationSent':status=='sent'})
   path=(root/url.path.lstrip('/')).resolve()
   if path.is_relative_to(root) and path.is_file():return r.fulfill(path=str(path))
   r.abort()
  p.route('**/*',mock)
  p.goto('https://werkar.test/contact.html?lang='+lang)
  for status in ['saved','sent','error']:
   calls=[]
   p.fill('#name','Test')
   p.fill('#email','test@example.org')
   p.select_option('#category',index=1)
   p.fill('#message','Test details')
   p.evaluate('''() => {
     const form=document.querySelector('#quoteForm');
     form.requestSubmit();
     form.requestSubmit();
   }''')
   p.wait_for_selector('#enquiryStatus button' if status=='error' else '#enquiryStatus.saved')
   assert calls==['POST']
   if status=='error':
    assert p.input_value('#message')=='Test details' and p.is_visible('#copyPanel')
   else:
    assert '20261212-1315-1' in p.inner_text('#enquiryStatus') and not p.input_value('#message')
    assert p.locator('#enquiryStatus a[href^="mailto:info@werkar.ca"]').count()==(status=='saved')
  p.evaluate('''() => {
    window.requests=0;
    window.fetch=(_,options)=>new Promise((resolve,reject)=>{
      window.requests++;
      options.signal.addEventListener('abort',()=>reject(new Error('timeout')));
    });
    const original=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>original(fn,ms===20000?10:ms,...args);
    document.querySelector('#quoteForm').requestSubmit();
  }''')
  p.wait_for_selector('#enquiryStatus button')
  assert p.evaluate('window.requests')==1 and p.input_value('#message')=='Test details'
  assert p.locator('#quoteForm button[type=submit]').first.is_enabled()
  print(lang,'4/4')
  p.close()
 b.close()
