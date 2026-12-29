"""Local browser candidate test: synthetic PDF bytes never leave the browser."""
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
    make(d/'rfq.pdf',[['Item #: 6','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Currency CAD','Delivery destination: Sample office'],['Currency EUR','Delivery destination: Historical depot']])
    make(d/'table.pdf',[['Width Height','W/mm H/mm QTY',"In'' In''",'16 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50'],['Currency CAD','Named place: Sample warehouse']])
    make(d/'drawing.pdf',[['Currency EUR','Delivery term EXW'],['Poz: 006, ALPHA','Adt: 1','900 1200']])
    # Parallel columns must not be silently split/paired; rotated annotation is
    # deliberately present beside unrotated drawing fields.
    c=canvas.Canvas(str(d/'mixed.pdf'),pagesize=(850,650));c.setFont('Fixture',10)
    for i in range(5):
        for x,pos in [(30,1),(425,2)]:
            line=[f'Item #: {pos}','SAMPLE','Quantity: 1','Frame Dimensions:','W: 12 x H: 24 inch'][i]
            c.drawString(x,600-i*20,line)
    c.showPage();c.save()
    c=canvas.Canvas(str(d/'complete-columns.pdf'),pagesize=(850,650));c.setFont('Fixture',10)
    for x,pos in [(30,1),(425,2),(30,1)]:
        for i,line in enumerate([f'Item #: {pos}','SAMPLE','Quantity: 1','Frame Dimensions:','W: 12 x H: 24 inch']):
            c.drawString(x,600-i*20,line)
    for i,line in enumerate(['Item #: 4','INSTALLATION','Quantity: 1']):
        c.drawString(30,400-i*20,line)
    c.showPage();c.save()
    c=canvas.Canvas(str(d/'conflict-columns.pdf'),pagesize=(850,650));c.setFont('Fixture',10)
    for x,q in [(30,1),(425,2)]:
        for i,line in enumerate(['Item #: 1','SAMPLE',f'Quantity: {q}','Frame Dimensions:','W: 12 x H: 24 inch']):
            c.drawString(x,600-i*20,line)
    c.showPage();c.save()
    # Header anchors on the same baseline; specification lives in the
    # quantity column, not the diagram or middle description column.
    for filename,wrong in [('horizontal-header.pdf',False),('wrong-spec-column.pdf',True)]:
        c=canvas.Canvas(str(d/filename),pagesize=(850,650));c.setFont('Fixture',10)
        for pos,y,n in [(5,600,2),(8,400,3),(5,600,2)]:
            for x,line in [(30,f'Item #: {pos}'),(220,'SAMPLE PRODUCT'),(500,f'Quantity: {n}')]:
                c.drawString(x,y,line)
            c.drawString(80,y-25,'diagram annotation')
            sx=220 if wrong and pos==8 else 500
            c.drawString(sx,y-45,'Frame Dimensions:')
            c.drawString(sx,y-65,'W: 12 x H: 24 inch')
        for x,line in [(30,'Item #: 9'),(220,'INSTALLATION'),(500,'Quantity: 1')]:
            c.drawString(x,200,line)
        c.showPage();c.save()
    for filename,wrong,rotate in [('drawing-columns.pdf',False,False),('drawing-wrong-column.pdf',True,False),('drawing-rotated-columns.pdf',False,True)]:
        c=canvas.Canvas(str(d/filename),pagesize=(850,650));c.setFont('Fixture',10)
        for pos,x,n in [(5,30,2),(8,425,3)]:
            c.drawString(x,600,f'Poz: {pos:03}, SAMPLE')
            c.drawString(x,580,'drawing label')
            c.drawString(30 if wrong and pos==8 else x,560,f'Adt: {n}')
        if rotate:
            c.saveState();c.translate(780,500);c.rotate(90);c.drawString(0,0,'annotation');c.restoreState()
        c.showPage();c.save()
    c=canvas.Canvas(str(d/'rotated.pdf'),pagesize=(850,650));c.setFont('Fixture',10)
    c.drawString(30,600,'Poz: 003, SAMPLE');c.drawString(30,580,'Adt: 2')
    c.saveState();c.translate(450,500);c.rotate(90);c.drawString(0,0,'annotation');c.restoreState();c.showPage();c.save()
    make(d/'summary.pdf',[['Currency USD','Delivery term EXW','VAT excluded','Total Qty 4','Subtotal 2,400.00','Discount -200.00','Net Total 2,200.00','GST : 2,200.00 x 5% 110.00','Total $2,310.00']])
    make(d/'requested.pdf',[['Quotation currency: CAD (Canadian dollars).','Delivery destination: Sample office'],['Item #: 6','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Currency EUR','Total 999.00']])
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
        for lang,title in titles.items():
            for width in (320,390,1280):
                page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<741)
                page.set_default_timeout(25000);denied=[];errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                def restrict(route):
                    r=route.request
                    if r.method!='GET' or not r.url.startswith(origin+'/management-pdf-draft/'):
                        denied.append(r.url);route.abort()
                    elif r.url.endswith('/pdf-engine.mjs'):
                        source=(ROOT/'management-pdf-draft/pdf-engine.mjs').read_text()
                        source=source.replace('const remaining=budget-(Date.now()-started);','if(partial&&n===3&&globalThis.__WERKAR_TEST_PAGE_FAILURE)throw Error("synthetic-page-error");const remaining=budget-(Date.now()-started);')
                        route.fulfill(status=200,body=source,content_type='text/javascript')
                    else:route.continue_()
                page.route('**/*',restrict)
                page.goto(origin+'/management-pdf-draft/index.html?lang='+lang)
                expect(page.locator('h1')).to_have_text(title)
                expect(page.locator('#docs input[type=file]')).to_have_count(7)
                assert page.locator('#docs details[open]').count()==0
                for k,f in [('rfq','requested.pdf'),('table','summary.pdf'),('drawing','drawing.pdf')]:
                    page.locator(f'#{k}-file').set_input_files(d/f)
                    expect(page.locator(f'#{k}-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#result')).to_be_visible()
                expect(page.locator('#overview article')).to_have_count(3)
                expect(page.locator('#overview')).to_contain_text('2,310.00')
                expect(page.locator('#commercial')).to_contain_text('2,400.00')
                expect(page.locator('#commercial')).to_contain_text('-200.00')
                expect(page.locator('#commercial')).to_contain_text('110.00')
                assert '999.00' not in page.locator('#commercial').inner_text()
                expect(page.locator('#commercial tr').nth(1)).to_contain_text('CAD')
                expect(page.locator('#commercial tr').nth(1)).to_contain_text('USD')
                page.evaluate('globalThis.__WERKAR_TEST_PAGE_FAILURE=true')
                page.locator('#compare').click()
                expect(page.locator('#overview article').first.locator('.warning')).to_contain_text('2/3')
                expect(page.locator('#commercial tr').nth(1)).to_contain_text('CAD')
                unknown={'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[lang]
                assert page.locator('#overview .value').first.text_content().endswith(unknown)
                page.evaluate('globalThis.__WERKAR_TEST_PAGE_FAILURE=false')
                page.locator('#third-file').set_input_files(d/'summary.pdf')
                expect(page.locator('#third-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#status')).not_to_be_empty()
                page.locator('#third-file').set_input_files(d/'table.pdf')
                expect(page.locator('#third-open')).to_be_enabled()
                page.locator('#compare').click();expect(page.locator('#overview article')).to_have_count(4)
                page.locator('#commercial-details > summary').click()
                page.locator('#manual-editor summary').click()
                page.locator('#manual-side').select_option('drawing')
                page.locator('#manual-value').select_option('CAD')
                page.locator('#manual-save').click();expect(page.locator('#commercial .manual-candidate')).to_have_count(1)
                page.locator('#commercial .manual-candidate button').click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'));page.locator('#close').click()
                page.locator('#language').select_option('en' if lang!='en' else 'fr')
                expect(page.locator('#commercial .manual-candidate')).to_contain_text('CAD')
                page.locator('#language').select_option(lang)
                for f in ['complete-columns.pdf','horizontal-header.pdf','mixed.pdf','wrong-spec-column.pdf','conflict-columns.pdf']:
                    page.locator('#rfq-file').set_input_files(d/f)
                    expect(page.locator('#rfq-open')).to_be_enabled()
                    page.locator('#compare').click();expect(page.locator('#result')).to_be_visible()
                    unknown={'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[lang]
                    val=page.locator('#overview .value').first.text_content()
                    assert val.endswith({'complete-columns.pdf':'2','horizontal-header.pdf':'5'}.get(f,unknown)),(f,val)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#reset').click();expect(page.locator('#result')).to_be_hidden();expect(page.locator('#compare')).to_be_disabled()
                assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
                assert not denied,denied
                assert not errors,errors
                page.close();print(lang,width,'passed',flush=True)
        browser.close()
finally:
 server.shutdown();server.server_close()
