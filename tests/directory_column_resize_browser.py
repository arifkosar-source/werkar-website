from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':1280,'height':844})
 for lang in ['tr','en','de','fr']:
  for role in ['administrator','project_manager','finance']:
   requests=[];external=[];errors=[]
   def mock(route):
    u=urlparse(route.request.url);p=u.path
    if u.netloc!='example.test':external.append(u.netloc);return route.abort()
    if p.startswith('/api/admin/'):
     resource=p.rsplit('/',1)[-1];requests.append((resource,route.request.method));assert route.request.method=='GET'
     if resource=='session':return route.fulfill(json={'read':['projects','suppliers']+(['supplier_directory'] if role!='finance' else []),'write':['supplier_directory'] if role=='administrator' else [],'roles':[role],'name':'Synthetic'})
     if resource=='projects':return route.fulfill(json={'projects':[]})
     if resource=='supplier_directory':
      assert role!='finance';return route.fulfill(json={'companies':[{'id':'f','name':'Fiction Industrial Manufacturing and Distribution Company LTD','status':'active','version':1}],'contacts':[{'id':'p','company_id':'f','first_name':'Very Long First Name','last_name':'Long Family Name','title':'International Business Development and Export Operations Director','phone':'+12025550123','status':'active','version':1}]})
     return route.fulfill(json={'items':[]})
    f=root/p.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock);page.on('pageerror',lambda e:errors.append(str(e)));page.set_viewport_size({'width':1280,'height':844});page.goto('https://example.test/management.html?lang='+lang+'&role='+role+'#supplier-directory-center');page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
   section=page.locator('#supplier-directory-center')
   if role=='finance':expect(section).to_be_hidden();expect(page.locator('#route-status')).to_contain_text('403');assert not any(x[0]=='supplier_directory' for x in requests);page.unroute('**/*',mock);continue
   expect(section).to_be_visible();section.locator('#directory-layout-columns').click();results=section.locator('#directory-results');header=results.locator('.directory-column-head');handles=header.locator('[data-column-resize]');reset=section.locator('.directory-column-reset');expect(handles).to_have_count(4);controls=section.locator('.directory-column-controls');expect(controls.locator('summary')).to_be_visible();controls.locator('summary').click()
   if reset.is_enabled():reset.click()
   expect(reset).to_be_disabled()
   widths=lambda:[int(x) for x in handles.evaluate_all('(els)=>els.map(x=>x.getAttribute("aria-valuenow"))')]
   def aligned():
    h=header.locator('.directory-column-heading');row=results.locator('.directory-person-line').first
    for i,sel in enumerate(['.directory-row-name','.directory-row-company','.directory-row-title','.directory-list-phone']):
     a=h.nth(i).bounding_box();b=row.locator(sel).bounding_box();assert abs(a['x']-b['x'])<=2 and abs(a['width']-b['width'])<=2,(lang,role,i,a,b)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   for width in [1280,2048]:
    page.set_viewport_size({'width':width,'height':844});page.wait_for_timeout(50);aligned();before=widths();h=handles.nth(0);expect(h).to_be_visible();box=h.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+60,y,steps=8);page.mouse.up();expect(h).to_have_attribute('aria-valuenow',str(before[0]+60));assert widths()[1:]==before[1:];aligned()
    second=handles.nth(1);second.focus();page.keyboard.press('ArrowRight');assert widths()[1]==before[1]+16;assert widths()[0]==before[0]+60;page.keyboard.press('Shift+ArrowRight');assert widths()[1]==before[1]+56;page.keyboard.press('Home');assert widths()[1]==170;page.keyboard.press('End');assert widths()[1]==700;assert widths()[2:]==before[2:];aligned();assert results.evaluate('(x)=>x.scrollWidth>=x.clientWidth')
    reset.click();expect(reset).to_be_disabled();aligned()
   # Persist only numeric layout widths, not contacts; grouped same list uses the same tracks.
   third=handles.nth(2);third.focus();page.keyboard.press('ArrowRight');saved=widths();assert page.evaluate("JSON.parse(localStorage.getItem('werkar.directoryColumnWidths.v1'))")==saved
   section.locator('#directory-view-companies').click();expect(handles).to_have_count(4);assert widths()==saved;aligned()
   page.reload();page.locator('#auth button').click();expect(section).to_be_visible();expect(handles).to_have_count(4);assert widths()==saved;aligned();controls.locator('summary').click()
   for width in [320,390]:
    page.set_viewport_size({'width':width,'height':844});expect(handles.first).to_be_hidden();expect(reset).to_be_visible();assert results.evaluate('(x)=>x.scrollWidth>x.clientWidth');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');results.evaluate('(x)=>x.scrollLeft=x.scrollWidth');assert results.evaluate('(x)=>x.scrollLeft>0')
   inputs=controls.locator('input[type=number]');expect(inputs).to_have_count(4);inputs.first.fill('220');inputs.first.press('Tab');assert widths()[0]==220 and widths()[1:]==saved[1:],widths();saved=widths();assert page.evaluate("JSON.parse(localStorage.getItem('werkar.directoryColumnWidths.v1'))")==saved
   inputs.first.fill('');inputs.first.press('Tab');assert widths()==saved
   page.set_viewport_size({'width':1280,'height':844});expect(handles.first).to_be_visible();expect(handles.first).to_have_attribute('aria-valuenow',str(saved[0]));assert widths()==saved;reset.click();expect(reset).to_be_disabled();assert page.evaluate("localStorage.getItem('werkar.directoryColumnWidths.v1')") is None;aligned()
   assert not external and not errors and all(method=='GET' for _,method in requests),(external,errors);page.unroute('**/*',mock)
 print('12 locale/role cases: desktop 1280/2048 pointer/keyboard independent widths, min/max, reset/reload, grouped layout and four exact tracks; 320/390 inner scroll, no page overflow, read-only layout allowed, finance denied, zero writes')
 browser.close()
