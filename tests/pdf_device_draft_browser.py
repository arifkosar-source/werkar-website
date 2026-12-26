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
                expect(page.locator('.intro-steps li')).to_have_count(3)
                assert all(x.strip() for x in page.locator('.intro-steps li').all_text_contents())
                expect(page.locator('.privacy-note')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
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
                # Annotate separate manual candidate based on selected current
                # source; never override automatic CAD, even with differing USD.
                expect(page.locator('#manual-editor')).to_be_visible()
                assert page.locator('#manual-page option').all_text_contents()==[{'tr':'Sayfa','en':'Page','de':'Seite','fr':'Page'}[lang]+' 2']
                page.locator('#manual-save').click()
                expect(page.locator('#manual-editor [role=status]')).not_to_be_empty()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(0)
                page.locator('#manual-value').select_option('USD')
                page.locator('#manual-open').click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'))
                page.locator('#close').click()
                page.locator('#manual-save').click()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(1)
                expect(page.locator('#commercial .manual-candidate')).to_contain_text('USD')
                expect(page.locator('#commercial tr').nth(1)).to_contain_text('CAD')
                page.locator('#commercial .manual-candidate button').click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'))
                assert page.locator('#viewerTitle').inner_text().endswith('2')
                page.locator('#close').click()
                page.locator('#manual-side').select_option('table')
                page.locator('#manual-field').select_option('destination')
                page.locator('#manual-value').fill('Alternative source place')
                page.locator('#manual-save').click()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(2)
                page.locator('#manual-remove').click()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(1)
                assert page.locator('#overview .value').all_text_contents()==['2','2','0']
                page.locator('#language').select_option('en' if lang!='en' else 'fr')
                expect(page.locator('#commercial .manual-candidate')).to_contain_text('USD')
                page.locator('#language').select_option(lang)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#rfq-commercial').fill('2,3')
                expect(page.locator('#result')).to_be_hidden()
                page.locator('#rfq-commercial').fill('2')
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(0)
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
                page.locator('#rfq-file').set_input_files(d/'mixed.pdf')
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#rfq-open').click()
                expect(page.locator('#viewer')).to_be_visible()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'))
                page.locator('#close').click()
                page.locator('#drawing-file').set_input_files(d/'rotated.pdf')
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#rfq-pages').fill('1')
                page.locator('#rfq-commercial').fill('')
                page.locator('#drawing-pages').fill('1')
                page.locator('#drawing-commercial').fill('')
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==[{'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[page.locator('#language').input_value()]]*3
                assert page.locator('#rows .badge').count()>=2
                assert page.locator('#groups p').count()==1
                page.locator('#drawing-open').click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'))
                page.locator('#close').click()
                page.locator('#rfq-file').set_input_files(d/'complete-columns.pdf')
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').first.inner_text()=='2'
                assert page.locator('#rows article').first.locator('table tr').count()==3
                assert page.locator('#rows article').first.locator('table tr').nth(1).locator('button').inner_text().endswith('1')
                page.locator('#rfq-file').set_input_files(d/'conflict-columns.pdf')
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').first.inner_text()=={'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[page.locator('#language').input_value()]
                assert page.locator('#rows article').first.locator('.badge').count()>=1
                # Complete horizontal headers and source-position drawing pairs.
                page.locator('#rfq-file').set_input_files(d/'horizontal-header.pdf')
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#drawing-file').set_input_files(d/'drawing-columns.pdf')
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==['5','5','0']
                assert [a.locator('table tr').count() for a in page.locator('#rows article').all()]==[3,3]
                page.locator('#drawing-file').set_input_files(d/'drawing-wrong-column.pdf')
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                unknown={'tr':'Belirsiz','en':'Unknown','de':'Unklar','fr':'Inconnu'}[page.locator('#language').input_value()]
                assert page.locator('#overview .value').all_text_contents()==['5',unknown,unknown]
                assert page.locator('#rows article').nth(1).locator('table tr').count()==2
                page.locator('#drawing-file').set_input_files(d/'drawing-rotated-columns.pdf')
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==['5',unknown,unknown]
                assert page.locator('#rows article').nth(1).locator('table tr').count()==3
                page.locator('#rfq-file').set_input_files(d/'wrong-spec-column.pdf')
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#overview .value').all_text_contents()==[unknown,unknown,unknown]
                page.locator('#rfq-pages').fill('80')
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#rfq-open')).to_be_enabled()
                expect(page.locator('#drawing-open')).to_be_enabled()
                page.locator('#rfq-open').click()
                expect(page.locator('#canvas')).to_have_attribute('width',re.compile(r'^[1-9][0-9]*$'))
                page.locator('#close').click()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#rfq-pages').fill('1')
                page.locator('#rfq-commercial').fill('1')
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                page.locator('#manual-value').select_option('EUR')
                page.locator('#manual-save').click()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(1)
                page.locator('#rfq-file').set_input_files(d/'horizontal-header.pdf')
                expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#rfq-open')).to_be_enabled()
                page.locator('#compare').click()
                expect(page.locator('#result')).to_be_visible()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(0)
                page.locator('#manual-value').select_option('CAD')
                page.locator('#manual-save').click()
                expect(page.locator('#commercial .manual-candidate')).to_have_count(1)
                page.locator('#reset').click()
                expect(page.locator('#result')).to_be_hidden()
                expect(page.locator('#manual-editor')).to_be_empty()
                expect(page.locator('#compare')).to_be_disabled()
                assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
                assert not denied,denied
                assert not errors,errors
                page.close()
                print(lang,width,'passed',flush=True)
        browser.close()
finally:
 server.shutdown();server.server_close()
