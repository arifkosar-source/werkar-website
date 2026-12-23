from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from PIL import Image, ImageDraw, ImageFont
from reportlab.graphics.barcode.qr import QrCodeWidget
import tempfile
scratch=tempfile.TemporaryDirectory(prefix='werkar-qr-fixtures-')
root=Path(scratch.name)
def tile(payload,name='Sample Person',firm='FICTION LTD'):
    im=Image.new('RGB',(1500,820),'white')
    d=ImageDraw.Draw(im)
    for i,line in enumerate([firm,name,'Sales Manager']):
        d.text((60,65+i*125),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',56),fill='#142335')
    q=QrCodeWidget(payload);q.qr.make();mat=q.qr.modules;size=10
    qr=Image.new('RGB',((len(mat)+8)*size,)*2,'white');draw=ImageDraw.Draw(qr)
    for y,row in enumerate(mat):
        for x,bit in enumerate(row):
            if bit:draw.rectangle(((x+4)*size,(y+4)*size,(x+5)*size-1,(y+5)*size-1),fill='black')
    qr.thumbnail((620,620),Image.Resampling.NEAREST);im.paste(qr,(800,100))
    return im
vcard='BEGIN:VCARD\nVERSION:3.0\nN:Person;Sample;;;\nFN:Sample Person\nORG:FICTION LTD\nTITLE:Sales Manager\nEMAIL:sample.person@example.invalid\nEND:VCARD'
def framed(payload,name='Sample Person',firm='FICTION LTD',fn='single.png'):
    im=Image.new('RGB',(2200,1450),'#596778');im.paste(tile(payload,name,firm),(270,230));path=root/fn;im.save(path);return path
single=framed(vcard)
conflict=framed(vcard,'Other Person','OTHER LTD','conflict.png')
unsafe=framed('https://user:pass@example.invalid','Other Person','OTHER LTD','unsafe.png')
link=framed('https://example.invalid/catalog/doors','Other Person','OTHER LTD','link.png')
double=Image.new('RGB',(3400,1500),'#596778');double.paste(tile(vcard),(100,250));double.paste(tile(vcard),(1800,250));repeat=root/'repeat.png';double.save(repeat)
distinct=Image.new('RGB',(3400,1500),'#596778');distinct.paste(tile(vcard),(100,250));distinct.paste(tile('MECARD:N:Person,Other;ORG:OTHER LTD;EMAIL:other.person@example.invalid;;','Other Person','OTHER LTD'),(1800,250));multi=root/'multi.png';distinct.save(multi)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
    page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(110000)
    posts=[];external=[]
    def route(r):
        u=urlparse(r.request.url)
        if u.scheme in ('http','https') and not r.request.url.startswith(base):external.append(u.netloc);return r.abort()
        if u.path.startswith('/api/admin/'):
            if r.request.method=='POST':posts.append(r.request.post_data_json)
            resource=u.path.rsplit('/',1)[-1]
            if resource=='session':return r.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
            if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
            if resource=='supplier_directory':return r.fulfill(json={'companies':[],'contacts':[]})
            return r.fulfill(json={'items':[]})
        r.continue_()
    page.context.route('**/*',route)
    page.on('dialog',lambda d:d.accept())
    labels={'tr':('Kartvizit tara / aktar','Seçilen kartları oku'),'en':('Scan / import business cards','Read selected cards'),'de':('Visitenkarten scannen / importieren','Ausgewählte Karten lesen'),'fr':('Scanner / importer des cartes','Lire les cartes choisies')}
    def start(language):
        page.goto(base+'/management.html?lang='+language);page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click()
        # identify stable scan button by SVG business-card icon / dedicated label
        cardbutton=page.locator('#directory-scan-card')
        cardbutton.click();page.locator('.card-scan select').first.select_option('eng')
    def read(path,language='tr'):
        if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
        page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(path))
        page.get_by_role('button',name=labels[language][1]).click()
        expect(page.locator('.scan-card .scan-review input').first).to_be_enabled(timeout=110000)
        expect(page.locator('.scan-qr-review').first).to_be_visible()
        if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    start('tr');read(single)
    card=page.locator('.scan-card').first
    assert card.locator('[name=email]').input_value()==''
    expect(card.locator('[data-qr-field=email]')).to_be_visible()
    card.locator('[data-qr-field=email]').check()
    card.get_by_role('button',name='Seçilen QR alanlarını boş kutulara aktar').click()
    expect(card.locator('[name=email]')).to_have_value('sample.person@example.invalid')
    assert not posts
    read(conflict)
    if card.locator('[data-qr-field=email]').count():
        card.locator('[name=first_name]').fill('Other')
        card.locator('[data-qr-field=email]').check()
        card.get_by_role('button',name='Seçilen QR alanlarını boş kutulara aktar').click()
    expect(card.locator('.scan-qr-review')).to_contain_text('kimlik bilgileri farklı')
    expect(card.locator('[data-qr-field=email]')).to_have_count(0)
    read(unsafe);expect(card.locator('.scan-qr-review')).to_contain_text('güvensiz QR')
    expect(card.locator('.scan-qr-review a')).to_have_count(0)
    read(link);expect(card.locator('.scan-qr-review')).to_contain_text('HTTPS bağlantısı')
    expect(card.locator('.scan-qr-review a')).to_have_count(0)
    read(repeat);expect(page.locator('.scan-qr-review')).to_have_count(2)
    expect(page.locator('.scan-qr-review').first).to_contain_text('birden fazla kadraj')
    expect(page.locator('[data-qr-field=email]')).to_have_count(0)
    read(multi);expect(page.locator('.scan-qr-review')).to_have_count(2)
    expect(page.locator('[data-qr-field=email]')).to_have_count(2)
    for language in ['en','de','fr']:
        start(language);read(link,language)
        expect(page.locator('.scan-qr-review')).to_contain_text('HTTPS')
        expect(page.locator('.scan-qr-review a')).to_have_count(0)
    assert not posts and not external
    print('actual management entry: QR vCard transfer only on explicit review, identity clash blocked, unsafe and HTTPS rendered as text, duplicate crop blocked, distinct vCard/MECARD crops read independently; zero writes/outbound')
    b.close()
server.shutdown()
