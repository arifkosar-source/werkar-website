from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
with sync_playwright() as w:
 for engine in [w.webkit,w.chromium]:
  b=engine.launch(**({'executable_path':'/usr/bin/chromium'} if engine==w.chromium else {}))
  for admin in [True,False]:
   page=b.new_page(viewport={'width':390,'height':844},is_mobile=True)
   page.set_default_timeout(2500)
   page.on('pageerror',lambda e:print('ERR',e))
   resources=['projects','products','project_products']
   data={'session':dict(read=resources,write=resources if admin else [],roles=['administrator' if admin else 'auditor'],name='Test'),'projects':{'projects':[dict(id=i,name=i,code=i,country_code='CA',currency='CAD') for i in ['A','B']]},'products':{'items':[dict(id='p',sku='WK-PEKSAN-1',name='Lake · PKS 002 · İç kapı',category='Door')]},'project_products':{'items':[dict(product_id='p',project_id='B',unit='pcs',quantity=1,variant_ids=["a"*64],variants=[dict(qty=1,width=900,height=2100,finish='Meşe')])]}}
   if admin:
    resources.extend(['fx_lookup','suppliers','quotations','quotation_lines','quotation_costs','quotation_totals','purchase_order_preview'])
    data.update(fx_lookup=dict(rate_date='2026-01-02',source_currency='USD',target_currency='CAD',rate_decimal='1.37',source_name='Bank of Canada'),suppliers={'items':[dict(id='s',name='Supplier A · Örnek firma',status='approved')]},
     quotations={'items':[dict(id='q',project_id='B',supplier_id='s',reference='DEMO-001',incoterm='EXW',named_place='İstanbul',quote_date='2026-01-02',currency='USD',status='draft')]},
     quotation_lines={'items':[dict(quotation_id='q',product_id='p',quantity_decimal='1',unit_price_decimal='200',unit='pcs'),dict(quotation_id='other',variant_id='a'*64,product_id='p',quantity_decimal='1',unit_price_decimal='999',unit='pcs')]},
     quotation_costs={'items':[]},quotation_totals=dict(amounts={'USD':'200.00'},lineCount=1,costCount=0))
    resources.append('supplier_products')
    data['suppliers']['items'].append(dict(id='b',name='Supplier B',status='approved'))
    data['supplier_products']={'items':[dict(supplier_id='b',product_id='p',supplier_reference='ALT-01')]}
    data['quotations']['items'].append(dict(data['quotations']['items'][0],id='other',supplier_id='b',reference='Q-B',status='received',valid_until='2099-12-31'))
   posted=[]
   def handle(r):
    path=urlparse(r.request.url).path
    if path=='/api/admin/products' and r.request.method=='POST':
     item=r.request.post_data_json
     posted.append(item)
     if len(posted)==2:return r.fulfill(status=409,json={'error':'Duplicate record'})
     data['products']['items'].append(dict(item,id='created'))
     return r.fulfill(status=201,json={'id':'created'})
    if path.startswith('/api/'):return r.fulfill(json=data.get(path.split('/')[-1],{'items':[]}))
    f=Path(path[1:])
    if f.is_file():return r.fulfill(path=str(f))
    r.fulfill(status=404)
   page.route('**/*',handle)
   page.goto('https://example.test/management.html?lang=tr')
   page.click('#auth button')
   page.wait_for_selector('#wk-grid button',state='attached')
   page.evaluate("document.querySelector('[data-operational-link=products]').click()")
   page.wait_for_function("document.querySelector('#project_products-form select[name=product_id]').options.length>1")
   supplier_filter=page.locator('#wk-browser select').nth(2)
   if admin:
    supplier_filter.select_option('b')
    assert page.locator('#wk-grid button').count()==1
    page.fill('#wk-browser input','alt-01')
    assert 'Supplier B' in page.inner_text('#wk-grid')
    page.fill('#wk-browser input','')
    supplier_filter.select_option('')
    page.locator('#wk-browser select').nth(1).select_option('available')
    assert page.locator('#wk-grid button').count()==1
    page.locator('#wk-browser select').nth(1).select_option('')
    page.locator('#wk-grid button').first.click()
    assert 'ALT-01' in page.inner_text('#wk-detail')
    assert page.locator('#wk-detail select option').count()==2
    page.select_option('#wk-detail select','s')
    page.click('#wk-detail button:has-text("Eşleştirme")')
    assert page.is_visible('#supplier_products-form')
    assert page.input_value('#supplier_products-form [name=supplier_id]')=='s'
    assert page.input_value('#supplier_products-form [name=product_id]')=='p'
    page.evaluate("document.querySelector('[data-operational-link=products]').click()")
   else:
    assert supplier_filter.is_hidden()
   print(engine.name,admin,page.locator('#wk-grid button').count())
   page.locator('#wk-grid button').first.click()
   print(page.inner_text('#wk-detail'))
   if admin:
    page.locator('#wk-detail button').last.click()
    assert page.is_visible('#project_products-form') and page.input_value('#project_products-form [name=product_id]')=='p'
    assert page.is_visible("#project_products-form .wk-preview")
    for i,width in enumerate(['800','900']):
     page.click('.wk-specs + button')
     page.locator('[data-key=width]').nth(i).fill(width)
     page.locator('[data-key=qty]').nth(i).fill(str(2+i))
    assert page.input_value('#project_products-form [name=quantity]')=='5'
    assert page.evaluate("window.werkarVariants.read()")==[dict(qty=2,width=800),dict(qty=3,width=900)]
    page.evaluate("window.werkarActiveProject.select('B');document.querySelector('[data-operational-link=products]').click()")
    assert not page.locator(".wk-specs fieldset").count()
    page.select_option("#quotation_lines-form [name=product_id]","p",force=True)
    assert page.locator("#quotation_lines-form .wk-preview img").count()==1
    page.select_option('#quotation_lines-form [name=quotation_id]','q',force=True)
    def values(qty):
     page.evaluate('''qty=>{
       const f=document.getElementById('quotation_lines-form').elements;
       f.unit.value='pcs'; f.quantity_decimal.value=qty;
       f.quantity_decimal.dispatchEvent(new Event('input',{bubbles:true}));
     }''',qty)
    values('1')
    comparison=page.locator('#quotation_lines-form details').filter(has_text='ALT-01')
    assert not comparison.count()
    page.select_option('#quotation_lines-form [name=variant_id]','a'*64,force=True)
    assert comparison.count()==1 and '999 USD' in comparison.text_content()
    assert not comparison.locator('button').count()
    assert page.locator('#quotation_lines-form .wk-variant-warning').count()==1
    values('2')
    assert not comparison.count()
    page.locator('#wk-grid button').first.click()
    assert not page.locator('#wk-detail button:has-text("Proje formuna aktar")').count()
    page.locator('#wk-detail button').first.click()
    page.locator('#wk-grid button').nth(1).click()
    page.locator('#wk-detail button').last.click()
    print(page.input_value('#products-form [name=category]'))
    assert page.input_value('#products-form [name=category]').startswith('08')
    page.evaluate("document.querySelector('[data-panel-page=orders-center]').click()")
    page.select_option('#order-preview-form [name=quotation_id]','q')
    page.click('#order-preview-status + button')
    page.wait_for_function("document.querySelector('.wk-rates input')?.value==='1.37'")
    assert page.locator('.wk-rates input').last.input_value()=='10'
    for i,v in enumerate(['1,35','30','25']):page.locator('.wk-rates input').nth(i).fill(v)
    assert '400.00' in page.inner_text('#wk-estimate')
    with page.expect_download() as dl:page.click('#wk-estimate button')
    content=dl.value.path().read_text()
    assert 'Supplier A' in content and '999' not in content and '400.00' not in content
    page.locator('#wk-estimate button').nth(1).click()
    paper=page.inner_text('#brand-paper')
    assert 'NOT AN ORDER' in paper and '400.00' not in paper and '999' not in paper
    if engine==w.chromium:page.pdf(path='/tmp/werkar-sample.pdf',format='A4',margin=dict(top='18mm',right='18mm',bottom='18mm',left='18mm'))
    page.evaluate("document.querySelector('#brand-print').close()")
    sale=page.locator('#wk-customer-pdf')
    page.locator('.wk-rates input').last.fill('100')
    assert sale.is_disabled()
    page.locator('.wk-rates input').last.fill('25')
    sale.click()
    assert not page.is_visible('#brand-print')
    for field,value in zip(page.locator('.wk-sales input,.wk-sales textarea').all(),['Örnek Müşteri','WK-100','2099-12-31','Vergi hariç']):
     field.fill(value)
    sale.click()
    text=page.inner_text('#brand-paper')
    assert 'En (mm) 900' in text and 'Boy (mm) 2100' in text
    assert '400.00 CAD' in text and 'Örnek Müşteri' in text and 'Vergi hariç' in text
    assert all(word not in text for word in ['Supplier A','300.00','DEMO-001','USD','999','200.00'])
    if engine==w.chromium:page.pdf(path='/tmp/werkar-customer.pdf',format='A4')
    page.evaluate("document.querySelector('#brand-print').close()")
    page.evaluate("window.werkarActiveProject.select('A')")
    assert page.inner_text('#wk-estimate')==''
    page.evaluate("window.werkarActiveProject.select('B')")
    page.evaluate("document.querySelector('[data-operational-link=products]').click()")
    page.locator('#wk-grid button').first.click()
    page.get_by_text('Teklif hazırla · Supplier B',exact=True).click()
    assert page.is_visible('#quotations-form')
    assert page.input_value('#quotations-form [name=supplier_id]')=='b'
    assert page.input_value('#quotations-form [name=project_id]')=='B'
    page.evaluate("document.querySelector('[data-operational-link=products]').click()")
    assert page.locator('#wk-brand-suggestions option').count()==5
    page.get_by_text('Toplu kayıt önizlemesi',exact=True).click()
    assert page.locator('.wk-import input:disabled').count()==3
    assert page.locator('.wk-import input:checked').count()==0
    for i in range(3):page.locator('.wk-import input:enabled').nth(i).check()
    assert not posted
    page.get_by_text('Seçilen ürünleri kaydet',exact=True).click()
    page.wait_for_selector('#wk-browser p:has-text("1 / 3")')
    assert len(posted)==2 and posted[0]['sku']!='WK-PEKSAN-1'
    page.get_by_text('Toplu kayıt önizlemesi',exact=True).click()
    assert page.locator('.wk-import input:disabled').count()==4
   else:
    assert page.locator('#wk-detail button').count()==1
    assert page.get_by_text('Toplu kayıt önizlemesi',exact=True).is_hidden()
   page.close()
  b.close()
