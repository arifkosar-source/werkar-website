"""Grouped supplier PDF and position-price acceptance; synthetic bytes remain local."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os, functools, re
ROOT=Path(os.environ.get('WERKAR_DEVICE_ASSETS','/tmp/werkar-device-draft-assets')).resolve()
CSP="default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; font-src data: blob:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy',CSP)
        self.send_header('Cache-Control','private, no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    def log_message(self,*a): pass
    def do_POST(self): self.send_error(405)
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
thread=Thread(target=server.serve_forever,daemon=True);thread.start()
origin=f'http://127.0.0.1:{server.server_port}'
pdfmetrics.registerFont(TTFont('Fixture','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
def make(path,pages):
    c=canvas.Canvas(str(path),pagesize=(850,650))
    for lines in pages:
        c.setFont('Fixture',10)
        for i,line in enumerate(lines): c.drawString(30,600-i*20,line)
        c.showPage()
    c.save()
titles={'tr':'PDF teklif karşılaştırması','en':'PDF quotation comparison','de':'PDF-Angebotsvergleich','fr':'Comparaison des offres PDF'}
try:
 with TemporaryDirectory() as d:
    d=Path(d)
    make(d/'summary.pdf',[['Currency USD','Delivery term EXW','VAT excluded','Total Qty 4','Subtotal 2,400.00','Discount -200.00','Net Total 2,200.00','GST : 2,200.00 x 5% 110.00','Total $2,310.00']])
    make(d/'requested.pdf',[['Quotation currency: CAD (Canadian dollars).','Delivery destination: Sample office'],['Item #: 6','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Item #: 7','SAMPLE SECOND','Quantity: 1','Frame Dimensions:','W: 24 x H: 48 inch'],['Currency EUR','Total 999.00']])
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
        for lang,title in titles.items():
            for width in (390,1280):
                page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<741)
                page.set_default_timeout(45000);denied=[];errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                def restrict(route):
                    r=route.request
                    if r.method!='GET' or not r.url.startswith(origin+'/management-pdf-draft/'):
                        denied.append(r.url);route.abort()
                    else:route.continue_()
                page.route('**/*',restrict)
                page.goto(origin+'/management-pdf-draft/index.html?lang='+lang)
                expect(page.locator('h1')).to_have_text(title)
                expect(page.locator('#docs input[type=file]')).to_have_count(7)
                make(d/'priced.pdf',[['Supplier: Sample Window Works Ltd.','Width Height','W/mm H/mm QTY',"In'' In''",'6 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50','Position: 6 | Unit price: USD 82.50 | Line total: USD 165.00','Currency USD','Delivery term EXW','Total 165.00']])
                make(d/'extra.pdf',[['Poz: 006, SAMPLE','Adt: 3','Currency EUR','Total 999.00']])
                make(d/'supplier2.pdf',[['Seller: Sample Door Works GmbH','Currency CAD','Delivery term DAP','Total Qty 2','Total 250.00']])
                for k,f in [('rfq','requested.pdf'),('table','priced.pdf'),('tableExtra','extra.pdf')]:
                    page.locator(f'#{k}-file').set_input_files(d/f)
                    expect(page.locator(f'#{k}-open')).to_be_enabled()
                expect(page.locator('#compare')).to_be_disabled()
                page.locator('#drawing-file').set_input_files(d/'supplier2.pdf')
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#result')).to_be_visible()
                expect(page.locator('#overview article')).to_have_count(3)
                expect(page.locator('#position-comparison [data-price-stage=held]')).to_have_count(2)
                expect(page.locator('#rows')).to_contain_text('82.50 USD')
                expect(page.locator('#position-comparison [data-supplier=table]')).to_contain_text('Sample Window Works Ltd.')
                expect(page.locator('#position-comparison [data-supplier=drawing]')).to_contain_text('Sample Door Works GmbH')
                expect(page.locator('#position-comparison [data-supplier=table] .check-different')).not_to_have_count(0)
                expect(page.locator('#rows')).to_contain_text('165.00 USD')
                unknown={'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[lang]
                expect(page.locator('#position-comparison article').nth(1)).to_contain_text(unknown)
                expect(page.locator('#position-select option')).to_have_count(2)
                expect(page.locator('#previous-position')).to_be_disabled()
                assert not page.locator('#evidence-details').evaluate('(x)=>x.open')
                page.locator('#next-position').click()
                expect(page.locator('.request-summary')).to_contain_text('SAMPLE SECOND')
                expect(page.locator('#position-comparison')).not_to_contain_text('82.50 USD')
                expect(page.locator('#next-position')).to_be_disabled()
                page.locator('#language').select_option('en' if lang!='en' else 'fr')
                expect(page.locator('#position-select')).to_have_value('1')
                page.locator('#language').select_option(lang)
                page.locator('#previous-position').click()
                expect(page.locator('#position-comparison')).not_to_contain_text('82.50 USD')
                expect(page.locator('#document-totals')).not_to_have_attribute('open','')
                expect(page.locator('#project-totals article')).to_have_count(2)
                # No ranking: document-specific gross totals retain native currency/scope.
                expect(page.locator('#commercial')).to_contain_text('EXW')
                expect(page.locator('#commercial')).to_contain_text('DAP')
                assert '415.00' not in page.locator('#result').inner_text()
                page.locator('#evidence-details > summary').click()
                if lang=='tr':
                    page.locator('#position-comparison').screenshot(path=f'/tmp/werkar-pdf-position-{width}.png')
                    page.locator('#overview').screenshot(path=f'/tmp/werkar-pdf-overview-{width}.png')
                expect(page.locator('#supplementary')).to_contain_text('999.00')
                assert '999.00' not in page.locator('#overview').inner_text()
                expect(page.locator('#supplementary .warning')).to_have_count(3)
                page.locator('#supplementary button').first.click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'));page.locator('#close').click()
                page.locator('#third-file').set_input_files(d/'extra.pdf');expect(page.locator('#third-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#status')).not_to_be_empty()
                page.locator('#third-file').set_input_files(d/'summary.pdf');expect(page.locator('#third-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#overview article')).to_have_count(4)
                (d/'bad.pdf').write_bytes(b'not a PDF')
                page.locator('#third-file').set_input_files(d/'bad.pdf');expect(page.locator('#compare')).to_be_disabled()
                expect(page.locator('#selection-note')).not_to_be_empty()
                page.locator('#third-clear').click();expect(page.locator('#compare')).to_be_enabled()
                page.locator('#table-clear').click();expect(page.locator('#compare')).to_be_disabled()
                expect(page.locator('#selection-note')).not_to_be_empty()
                page.locator('#table-file').set_input_files(d/'priced.pdf');expect(page.locator('#table-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#overview article')).to_have_count(3)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                # Explicit zero is not blank; contradictory currency cannot be shown as a matched price.
                make(d/'zero.pdf',[['Width Height','W/mm H/mm QTY',"In'' In''",'6 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $0.00','Position: 6 | Unit price: USD 0.00 | Line total: USD 0.00','Currency USD','Total 0.00']])
                page.locator('#table-file').set_input_files(d/'zero.pdf');expect(page.locator('#table-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#rows')).to_contain_text('0.00 USD');expect(page.locator('#position-comparison [data-price-stage=held]')).to_have_count(2)
                make(d/'contradictory.pdf',[['Width Height','W/mm H/mm QTY',"In'' In''",'6 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50','Position: 6 | Unit price: USD 82.50 | Line total: USD 165.00','Currency EUR','Total 165.00']])
                page.locator('#table-file').set_input_files(d/'contradictory.pdf');expect(page.locator('#table-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#overview article')).to_have_count(3)
                expect(page.locator('#position-comparison article').first).to_contain_text(unknown)
                assert '82.50 USD' not in page.locator('#position-comparison article').first.inner_text()
                # One explicitly comparable synthetic position can unlock its own price disclosure.
                # No real supplier names, certified claims or price ranking.
                make(d/'eligible-rfq.pdf',[['Currency CAD','Delivery term DAP','Frame material: PVC'],['Item #: 6','Sample picture window','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch','Glazing:','5mm+16Ar+5mm','Uw: 1.4 W/m²K']])
                make(d/'eligible.pdf',[['Supplier: Fixture Company Ltd.','Width Height','W/mm H/mm QTY U-Factor',"In'' In''",'TEST Series Thermal','Fixed/Picture','5mm+16Ar+5mm','6 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50','Position: 6 | Unit price: CAD 82.50 | Line total: CAD 165.00','Position: 6 | Uw: 1.2 W/m²K','Currency CAD','Delivery term DAP','Frame material: PVC','Total 165.00']])
                for k,f in [('rfq','eligible-rfq.pdf'),('table','eligible.pdf')]:
                    page.locator(f'#{k}-file').set_input_files(d/f);expect(page.locator(f'#{k}-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#position-comparison [data-supplier=table] [data-eligibility=eligible]')).to_have_count(1)
                eligible=page.locator('#position-comparison [data-price-stage=eligible]');expect(eligible).to_have_count(1)
                assert not eligible.evaluate('(x)=>x.open')
                eligible.locator('summary').click();expect(eligible).to_contain_text('82.50 CAD')
                page.locator('#reset').click();expect(page.locator('#result')).to_be_hidden();expect(page.locator('#compare')).to_be_disabled()
                assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
                assert not denied,denied
                assert not errors,errors
                page.close();print(lang,width,'passed',flush=True)
        browser.close()
finally:
 server.shutdown();server.server_close()
