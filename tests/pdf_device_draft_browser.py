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
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
        for lang,title in titles.items():
            for width in (320,390,1280):
                page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<741)
                page.set_default_timeout(20000)
                requests=[]; denied=[]; errors=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                def restrict(route):
                    r=route.request;requests.append((r.method,r.url))
                    if r.method!='GET' or not r.url.startswith(origin+'/management-pdf-draft/'):
                        denied.append(r.url);route.abort()
                    else:route.continue_()
                page.route('**/*',restrict)
                page.goto(origin+'/management-pdf-draft/index.html?lang='+lang)
                expect(page.locator('body')).to_have_attribute('data-ready','true')
                expect(page.locator('body')).to_have_attribute('data-pdfjs','6.5.438')
                expect(page.locator('h1')).to_have_text(title)
                for k in ('rfq','table','drawing'):
                    page.locator(f'#{k}-file').set_input_files(d/f'{k}.pdf')
                    expect(page.locator(f'#{k}-status')).to_have_text({'tr':'Cihazda açıldı','en':'Opened locally','de':'Lokal geöffnet','fr':'Ouvert localement'}[lang]+f" · {3 if k=='rfq' else 2} "+{'tr':'Sayfa','en':'Page','de':'Seite','fr':'Page'}[lang])
                    page.locator(f'#{k}-commercial').fill('1' if k=='drawing' else '2')
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==['2','2','0']
                expect(page.locator('#commercial')).to_contain_text('Sample office')
                expect(page.locator('#commercial')).to_contain_text('Sample warehouse')
                assert 'Historical depot' not in page.locator('#commercial').inner_text()
                page.locator('#rows article').first.locator('button').first.click()
                expect(page.locator('#viewer')).to_be_visible()
                expect(page.locator("#canvas")).to_have_attribute("width",re.compile(r"^[1-9][0-9]*$"))
                page.locator('#close').click()
                expect(page.locator('#viewer')).to_be_hidden()
                assert page.locator('#canvas').get_attribute('width')=='0'
                page.locator('#supplier').select_option('drawing')
                expect(page.locator('#result')).to_be_hidden()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==['2','1','-1']
                page.locator('#language').select_option('en' if lang!='en' else 'fr')
                expect(page.locator('#result')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#reset').click()
                expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#compare')).to_be_disabled()
                assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
                assert not denied,denied
                assert not errors,errors
                page.close()
                print(lang,width,'passed',flush=True)
        browser.close()
finally:
 server.shutdown();server.server_close()
