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
catalog=framed('WERKAR-CATALOG:maker/collection-2027','New Person','NEW FIRM LTD','catalog.png')
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
    page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(110000)
    companies=[];contacts=[];resources=[];posts=[];external=[];resource_write=True;role='administrator';duplicate=False;changeFirm=False
    from urllib.parse import parse_qs
    def route(r):
        u=urlparse(r.request.url)
        if u.scheme in ('http','https') and not r.request.url.startswith(base):external.append(u.netloc);return r.abort()
        if u.path.startswith('/api/admin/'):
            resource=u.path.rsplit('/',1)[-1]
            if resource=='session':
                read=['projects','suppliers','supplier_directory','supplier_resources'];write=['supplier_directory','supplier_resources'] if role=='administrator' and resource_write else ['supplier_directory'] if role=='administrator' else []
                return r.fulfill(json={'read':read,'write':write,'roles':[role],'name':'Synthetic'})
            if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
            if resource=='supplier_directory':
                if r.request.method=='POST':
                    d=r.request.post_data_json;posts.append(('directory',dict(d)));d.update(id='new-'+str(len(posts)),version=1);(companies if d['kind']=='company' else contacts).append(d);return r.fulfill(status=201,json={'id':d['id'],'version':1})
                return r.fulfill(json={'companies':companies,'contacts':contacts})
            if resource=='supplier_resources':
                company=parse_qs(u.query)['company_id'][0]
                if r.request.method=='POST':
                    d=r.request.post_data_json;posts.append(('resource',dict(d)));assert resource_write and d['company_id']==company
                    if duplicate:return r.fulfill(status=409,json={'code':'resource-duplicate','existingId':'existing'})
                    d.update(id='resource-'+str(len(posts)),version=1);resources.append(d);return r.fulfill(status=201,json={'id':d['id'],'version':1})
                return r.fulfill(json={'items':[r for r in resources if r['company_id']==company]})
            return r.fulfill(json={'items':[]})
        r.continue_()
    page.context.route('**/*',route)
    labels={'tr':('Seçilen kartları oku','QR kaynağını firmaya eklemek için incele','Bu firma için kaynağı hazırla'),'en':('Read selected cards','Review QR as a company resource','Prepare resource for this company'),'de':('Ausgewählte Karten lesen','QR als Firmenressource prüfen','Ressource für diese Firma vorbereiten'),'fr':('Lire les cartes choisies','Vérifier le QR comme ressource entreprise','Préparer la ressource pour cette entreprise')}
    def start(language):
        page.goto(base+'/management.html?lang='+language);page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click()
        if role!='administrator':return
        page.locator('#directory-scan-card').click();page.locator('.card-scan select').first.select_option('eng')
    def read(path,language):
        if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
        page.locator('.card-scan input[type=file]').nth(1).set_input_files(str(path))
        page.get_by_role('button',name=labels[language][0]).click()
        expect(page.locator('.scan-card .scan-review input').first).to_be_enabled(timeout=110000)
        expect(page.locator('.scan-qr-review').first).to_be_visible()
        if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
    def choose(language,company_id):
        page.get_by_role('button',name=labels[language][1]).click();picker=page.locator('.supplier-qr-handoff')
        select=picker.locator('[name=qr_company_id]');expect(select).to_have_value('')
        expect(picker.get_by_role('button',name=labels[language][2])).to_be_disabled()
        select.select_option(company_id);picker.get_by_role('button',name=labels[language][2]).click()
        form=picker.locator('.supplier-resource-form');expect(form).to_be_visible(timeout=110000)
        expect(form.locator('[name=kind]')).to_have_value('');expect(form.locator('[name=title]')).to_have_value('')
        expect(form.locator('[name=source]')).to_have_value('qr');expect(form.locator('[name=source]')).to_be_disabled()
        assert form.locator('[name=target]').get_attribute('readonly') is not None
        assert form.evaluate('(x)=>x.parentElement.closest("form")===null')
        return form
    for language in ['tr','en','de','fr']:
        companies[:]=[{'id':'a','name':'Alpha Example','status':'prospect','version':1},{'id':'b','name':'Bravo Example','status':'active','version':1}]
        contacts.clear();resources.clear();posts.clear();start(language);read(link,language)
        assert not posts
        form=choose(language,'b');expect(page.locator('.scan-file-label input')).to_be_disabled();expect(page.locator('.scan-card>form button[type=submit]')).to_be_disabled();expect(form.locator('[name=target]')).to_have_value('https://example.invalid/catalog/doors')
        assert not posts and not external
        form.locator('[name=kind]').select_option('catalog');form.locator('[name=title]').fill('Selected synthetic catalog');form.locator('[name=edition]').fill('2027');form.locator('button[type=submit]').click()
        expect(page.locator('.supplier-qr-handoff .supplier-resource-row')).to_contain_text('Selected synthetic catalog')
        assert len(posts)==1 and posts[0][0]=='resource' and posts[0][1]['company_id']=='b' and posts[0][1]['source']=='qr'
        expect(page.locator('.supplier-qr-handoff a')).to_have_count(0)
        assert not external and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # Explicit source reference can be prepared for a company saved first, without preselecting that company.
    companies.clear();contacts.clear();resources.clear();posts.clear();start('tr');read(catalog,'tr')
    cardnode=page.locator('.scan-card').first
    for k,v in [('company','NEW FIRM LTD'),('first_name','New'),('last_name','Person'),('title','Sales Manager')]:cardnode.locator('[name='+k+']').fill(v)
    expect(cardnode.locator('form').get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled(timeout=110000)
    cardnode.locator('.scan-review input').check();cardnode.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(cardnode.get_by_text('Rehbere kaydedildi')).to_be_visible()
    expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','success');page.locator('.scan-notice-dismiss').click()
    assert len(posts)==2 and posts[0][0]=='directory' and posts[1][0]=='directory'
    company_id=companies[0]['id']
    form=choose('tr',company_id);expect(form.locator('[name=target_kind]')).to_have_value('catalog_ref');expect(form.locator('[name=target]')).to_have_value('maker/collection-2027')
    form.locator('[name=kind]').select_option('catalog');form.locator('[name=title]').fill('New firm catalog');form.locator('button[type=submit]').click()
    expect(page.locator('.supplier-qr-handoff .supplier-resource-row')).to_contain_text('New firm catalog')
    assert len(posts)==3 and posts[-1][1]['company_id']==company_id
    # Duplicate metadata conflict never creates or overwrites file, and source stays QR.
    duplicate=True;start('tr');read(link,'tr');form=choose('tr',company_id);form.locator('[name=kind]').select_option('website');form.locator('[name=title]').fill('Duplicate test');form.locator('button[type=submit]').click()
    expect(page.locator('.supplier-qr-handoff')).to_contain_text('Kaynak zaten var');assert len(resources)==1
    duplicate=False
    # A selected firm changed after the list was displayed; no metadata form or write is allowed.
    start('tr');read(link,'tr');page.get_by_role('button',name=labels['tr'][1]).click();picker=page.locator('.supplier-qr-handoff');picker.locator('[name=qr_company_id]').select_option(company_id)
    companies[0]['name']='CHANGED FIRM LTD';companies[0]['version']=2
    before=len(posts);picker.get_by_role('button',name=labels['tr'][2]).click();expect(picker).to_contain_text('Firma listesi değişti');expect(picker.locator('form')).to_have_count(0);assert len(posts)==before
    # A firm changed after metadata preview and before Save; review must stop, not reassociate.
    start('tr');read(link,'tr');form=choose('tr',company_id);form.locator('[name=kind]').select_option('website');form.locator('[name=title]').fill('Stale company test')
    companies[0]['name']='CHANGED AGAIN LTD';companies[0]['version']=3
    form.locator('button[type=submit]').click();expect(page.locator('.supplier-qr-handoff')).to_contain_text('Firma listesi değişti');assert len(posts)==before
    # Unsafe QR and read-only resource capability never offer the transfer.
    start('tr');read(unsafe,'tr');expect(page.locator('.scan-qr-resource-action')).to_have_count(0)
    resource_write=False;start('tr');read(link,'tr');expect(page.locator('.scan-qr-resource-action')).to_have_count(0)
    role='project_manager';start('tr');expect(page.locator('#directory-scan-card')).to_have_count(0)
    assert not external
    print('QR resource transfer: 4 locales, explicit firm/type/title/edition, existing and newly saved firm, source QR immutable, no nested form, duplicate conflict, role gate, no external target fetch; only synthetic mocked reviewed POSTs')
    b.close()
server.shutdown()
