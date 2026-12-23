from pathlib import Path
from urllib.parse import urlparse
import os
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
READ=['projects','suppliers','products','project_products','supplier_products','product_compliance','supplier_compliance','quotations','quotation_lines','quotation_costs','quotation_totals','quotation_decisions','purchase_orders','purchase_order_preview','shipments','shipment_packages','shipment_documents','shipment_summary','shipment_events','fx_rates','fx_lookup','cost_entries','cost_conversions','cost_report','dashboard','supplier_directory','supplier_resources','field_rfq','field_survey','users','audit','branding','catalogues']
PROJECT={'id':'p','code':'SYNTH-P','name':'Synthetic project with a very long name for testing','status':'active','country_code':'CA','base_currency':'CAD'}
SUPPLIER={'id':'s','name':'Synthetic supplier with a long name','country_code':'TR','city':'Istanbul','status':'approved'}
def inside(page,selector,vertical=False):
    loc=page.locator(selector)
    expect(loc).to_be_visible()
    if selector=='#help-drawer':loc.evaluate('(e)=>Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{})))')
    box=loc.bounding_box()
    w,h=page.evaluate('[innerWidth,innerHeight]')
    assert box['x']>=-1 and box['x']+box['width']<=w+1,(selector,box,w)
    if vertical:assert box['y']>=-1 and box['y']+box['height']<=h+1,(selector,box,h)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(selector,page.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
def open_login(page,locale):
    page.goto('https://example.test/management.html?lang='+locale)
    page.locator('#auth button').click()
    expect(page.locator('#panel')).to_be_visible()
def run(page,lang,width,height):
    page.set_viewport_size({'width':width,'height':height})
    open_login(page,lang)
    page.evaluate('window.scrollTo(0,0)')
    picker=page.locator('.wk-picker-toggle');picker.click()
    inside(page,'.wk-picker-options',True)
    if os.environ.get('WERKAR_SCREENSHOTS') and lang=='tr' and width==390:page.screenshot(path='/tmp/r39-language-mobile.png')
    assert page.locator('.wk-picker-options a').count()==4
    for opt in page.locator('.wk-picker-options a').all():assert opt.bounding_box()['height']>=44
    page.keyboard.press('Escape');expect(page.locator('.wk-picker-options')).to_be_hidden()
    page.locator('#project-picker-summary').click()
    inside(page,'#project-picker-items')
    page.locator('#project-picker-summary').click()
    page.locator('#project-directory-summary').click()
    inside(page,'#project-directory>.workspace-menu-popover')
    page.locator('#project-directory-summary').click()
    toggle=page.locator('#management-menu-toggle')
    # Each genuine navigation item is activated and its page checked, without performing data writes.
    keys=page.locator('#management-nav [data-operational-link],#management-nav [data-panel-page]').evaluate_all('els=>els.filter(e=>!e.hidden).map(e=>[e.dataset.operationalLink?"operational-link":"panel-page",e.dataset.operationalLink||e.dataset.panelPage])')
    assert len(keys)>=12,(lang,width,keys)
    for attr,key in keys:
      page.evaluate('window.scrollTo(0,0)')
      if toggle.get_attribute('aria-expanded')!='true':toggle.click()
      b=page.locator(f'#management-nav [data-{attr}="{key}"]')
      b.scroll_into_view_if_needed();inside(page,f'#management-nav [data-{attr}="{key}"]')
      b.click()
      if attr=='operational-link':
       expect(page.locator(f'#entry-center [data-operational-page="{key}"]').first).to_be_visible()
      else:expect(page.locator('#'+key)).to_be_visible()
      assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(lang,width,key,page.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
      expect(toggle).to_have_attribute('aria-expanded','false')
    page.evaluate('window.scrollTo(0,0)')
    toggle.click();page.locator('#management-nav [data-panel-page=entry-center]').click()
    page.locator('#project-picker-summary').click()
    page.locator('#project-picker-items [data-project-id=p]').click()
    page.locator('#project-lifecycle-controls button').last.click()
    inside(page,'#project-lifecycle-archive-confirm',True)
    page.locator('#project-lifecycle-archive-confirm [data-lifecycle-close]').click()
    expect(page.locator('#project-lifecycle-archive-confirm')).not_to_be_visible()
    page.evaluate('window.scrollTo(0,0)')
    toggle.click();page.locator('#management-nav [data-operational-link=products]').click()
    card=page.locator('#wk-grid [data-catalog-id=peksan-22]');card.click();inside(page,'#wk-detail',True)
    page.locator('#wk-detail .wk-primary').click();inside(page,'#wk-product-entry',True)
    page.locator('#wk-product-entry label:has([name=category]) [role=combobox]').click();inside(page,'#wk-product-entry #options-products-form-category')
    page.keyboard.press('Escape');page.locator('#wk-product-entry .wk-dialog-close').click()
    page.evaluate('window.scrollTo(0,0)')
    page.locator('#help-launch').click();inside(page,'#help-drawer',True);page.locator('[data-help-close]').click()
    page.locator('#entry-center [data-operational-page=products] h2 .help-icon').click()
    inside(page,'#management-help-popup',True);page.keyboard.press('Escape')
    page.evaluate('window.scrollTo(0,0)');toggle.click();page.locator('#management-nav [data-operational-link=suppliers]').click()
    for sel in ['#supplier-active-sidebar','#supplier-saved-sidebar']:
      page.locator(sel+' summary').click();inside(page,sel+' .workspace-menu-popover');page.locator(sel+' summary').click()
    page.locator('#supplier-active-sidebar summary').click()
    page.locator('#supplier-active-sidebar .workspace-menu-popover button').first.click()
    page.locator('#supplier-status-action').click();inside(page,'#supplier-status-dialog',True)
    page.locator('#supplier-status-cancel').click()
    print(lang,width,height,len(keys),'menu routes plus popovers/dialogs; archive/deactivate canceled',flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for lang in os.environ.get('LANGS','tr,en,de,fr').split(','):
  page=browser.new_page(is_mobile=True,has_touch=True,device_scale_factor=2,viewport={'width':390,'height':844})
  page.set_default_timeout(4500)
  errors=[];writes=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def mock(route):
   u=urlparse(route.request.url);p=u.path
   if u.netloc!='example.test':external.append(u.netloc);return route.abort()
   if p.startswith('/api/'):
    if route.request.method!='GET':writes.append((p,route.request.method));return route.abort()
    key=p.rsplit('/',1)[-1]
    if key=='session':return route.fulfill(json={'read':READ,'write':READ,'roles':['administrator'],'name':'Synthetic User'})
    if key=='projects':return route.fulfill(json={'projects':[PROJECT]})
    if key=='suppliers':return route.fulfill(json={'items':[SUPPLIER]})
    if key=='supplier_directory':return route.fulfill(json={'companies':[],'contacts':[]})
    if key=='branding':return route.fulfill(json={})
    return route.fulfill(json={'items':[]})
   f=ROOT/p.lstrip('/')
   if f.is_file():return route.fulfill(path=str(f))
   return route.abort()
  page.route('**/*',mock)
  sizes=[tuple(map(int,x.split('x'))) for x in os.environ.get('SIZES','320x700,375x812,390x844,430x932,667x375,844x390,932x430').split(',')]
  for width,height in sizes:run(page,lang,width,height)
  assert not writes and not external and not errors,(writes,external,errors)
  page.close()
 browser.close()
