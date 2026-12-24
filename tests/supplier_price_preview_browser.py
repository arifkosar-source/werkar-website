"""Synthetic 4-language price preview; no real prices, network or database writes."""
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright,expect
import hashlib,json,os
ROOT=Path(__file__).resolve().parents[1]
DATA=b'PK\x03\x04synthetic-browser-fixture'
labels={
 'tr':('Excel tedarikçi fiyat önizlemesi','İnceleme gerekli','Kesin varyant / ölçü teyit edilmeli','Fiyat yok'),
 'en':('Excel supplier price preview','Review required','Exact variant / size requires review','No price'),
 'de':('Excel-Lieferantenpreisvorschau','Prüfung nötig','Variante / Maß prüfen','Kein Preis'),
 'fr':('Aperçu des prix fournisseurs Excel','Examen requis','Variante / dimensions à vérifier','Sans prix')}
base={'werkar_sku':'WK-PEKSAN-1','manufacturer':'PEKSAN','manufacturer_code':'PKS 002','series_finish':'Lake','supplier_reference':'00045','variant_size':'900x2100 mm','unit':'pcs','currency':'CAD','net_unit_price':'123.456789','minimum_quantity':'1','lead_time_days':'0','valid_from':'2026-12-01','valid_until':'2027-01-01','incoterm':'EXW','named_place':'Synthetic','glass_included':'not_applicable','installation_included':'no','freight_included':'no','tax_included':'no','price_list_reference':'SYNTHETIC','remarks':''}
def response(supplier):
    return {'source_sha256':hashlib.sha256(DATA).hexdigest(),'supplier_id':supplier,'as_of':'2026-12-24','time_zone':'UTC','persisted':False,'summary':{'total':2,'review':1,'no_price':1,'matched_preview':0},'rows':[
        {'index':0,'sku':'WK-PEKSAN-1','sheet_row':8,'status':'review','reasons':['VARIANT_SCOPE_UNCONFIRMED'],'cell_issues':[],'price':None,'productId':None,'currency':None,'submitted':base},
        {'index':1,'sku':'WK-PEKSAN-22','sheet_row':9,'status':'no_price','reasons':['PRICE_NOT_PROVIDED'],'cell_issues':[],'submitted':{**base,'werkar_sku':'WK-PEKSAN-22','net_unit_price':'','currency':''}}]}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for locale in ['tr','en','de','fr']:
  for width,role in [(320,'administrator'),(390,'procurement'),(1280,'administrator'),(390,'finance')]:
   page=browser.new_page(viewport={'width':width,'height':844},has_touch=width<761);page.set_default_timeout(6000)
   errors=[];posts=[];downloads=[];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   permitted=role in ['administrator','procurement']
   def mock(route):
    u=urlparse(route.request.url);p=u.path
    if u.netloc!='example.test':external.append(u.netloc);return route.abort()
    if p.startswith('/api/'):
     k=p.rsplit('/',1)[-1]
     if k=='session':
      read=['projects','products','suppliers']+(['supplier_price_preview'] if permitted else [])
      return route.fulfill(json={'read':read,'write':['products','supplier_price_preview'] if permitted else [],'roles':[role],'name':'Synthetic'})
     if k=='projects':return route.fulfill(json={'projects':[{'id':'p','code':'P','name':'Synthetic project','status':'active','country_code':'CA','base_currency':'CAD'}]})
     if k=='supplier_price_preview':
      assert permitted
      if route.request.method=='GET' and u.query:
       assert parse_qs(u.query)=={'brand':['PEKSAN']};downloads.append('PEKSAN');return route.fulfill(status=200,body=DATA,headers={'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename=WERKAR-PEKSAN-Fiyat-Talebi.xlsx'})
      if route.request.method=='GET':return route.fulfill(json={'suppliers':[{'id':'s1','name':'Synthetic supplier 1','status':'approved'},{'id':'s2','name':'Synthetic supplier 2','status':'pending'}],'brands':['PEKSAN'],'brand_counts':{'PEKSAN':52}})
      assert route.request.method=='POST' and route.request.post_data_buffer==DATA
      assert route.request.headers['content-type']=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      sid=parse_qs(u.query)['supplier_id'][0];posts.append(sid)
      return route.fulfill(json=response(sid))
     assert route.request.method=='GET'
     return route.fulfill(json={'items':[]})
    f=ROOT/p.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock)
   page.goto('https://example.test/management.html?lang='+locale+'#products')
   page.locator('#auth button').click();expect(page.locator('#panel')).to_be_visible()
   launch=page.locator('#supplier-price-preview-launch')
   if not permitted:
    expect(launch).to_be_hidden();assert not posts;page.close();print(locale,width,role,'denied',flush=True);continue
   expect(launch).to_be_visible();expect(launch).to_have_text(labels[locale][0]);launch.click()
   dlg=page.locator('#supplier-price-preview-dialog');expect(dlg).to_be_visible()
   sel=dlg.locator('.price-preview-controls select');file=dlg.locator('input[type=file]');go=dlg.locator('.price-preview-controls > button')
   expect(sel.locator('option')).to_have_count(3);expect(go).to_be_disabled()
   brand=dlg.locator('#supplier-price-template-brand');download=dlg.locator('#supplier-price-template-download')
   expect(brand.locator('option')).to_have_count(2);expect(download).to_have_attribute('aria-disabled','true')
   brand.select_option('PEKSAN');expect(download).to_have_attribute('aria-disabled','false')
   expect(brand.locator('option[value=PEKSAN]')).to_have_text('PEKSAN (52)')
   if locale=='tr' and width==390 and os.environ.get('WERKAR_SCREENSHOTS'):page.screenshot(path='/tmp/p2c-template-download-mobile.png')
   with page.expect_download() as got:download.click()
   assert got.value.suggested_filename=='WERKAR-PEKSAN-Fiyat-Talebi.xlsx' and got.value.path().read_bytes()==DATA
   assert downloads==['PEKSAN'];expect(dlg).to_be_visible();expect(sel).to_have_value('')
   sel.select_option('s1');file.set_input_files({'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':DATA});expect(go).to_be_enabled();go.click()
   expect(dlg.locator('.price-preview-card')).to_have_count(1)
   expect(dlg.locator('.price-preview-card')).to_contain_text(labels[locale][2]);expect(dlg.locator('.price-preview-price')).to_contain_text('123.456789 CAD')
   dlg.locator('.price-preview-card summary').click();expect(dlg.locator('.price-preview-card')).to_contain_text('00045')
   filter=dlg.locator('.price-preview-filter select');filter.select_option('no_price');expect(dlg.locator('.price-preview-card')).to_contain_text(labels[locale][3])
   filter.select_option('all');expect(dlg.locator('.price-preview-card')).to_have_count(2)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(locale,width)
   assert page.evaluate("document.querySelector('#supplier-price-preview-dialog').scrollWidth<=document.querySelector('#supplier-price-preview-dialog').clientWidth+2")
   if locale=='tr' and width==390 and os.environ.get('WERKAR_SCREENSHOTS'):page.screenshot(path='/tmp/p2b-preview-mobile.png')
   # A delayed prior request must not appear after selecting another supplier.
   page.evaluate("""()=>{const original=window.fetch;window.fetch=async(...args)=>{const r=await original(args[0],{...args[1],signal:undefined});if(String(args[0]).includes('supplier_price_preview?supplier_id='))await new Promise(resolve=>window.releasePrice=resolve);return r}}""")
   go.click();page.wait_for_function('Boolean(window.releasePrice)');sel.select_option('s2');page.evaluate('window.releasePrice()');expect(dlg.locator('.price-preview-card')).to_have_count(0)
   dlg.locator('.price-preview-header button').click();expect(dlg).not_to_be_visible();assert posts==['s1','s1'];assert not external and not errors,(external,errors)
   print(locale,width,role,'preview / filter / exact display / stale-response guard',flush=True);page.close()
 browser.close()
