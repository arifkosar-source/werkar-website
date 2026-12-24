from pathlib import Path
from urllib.parse import urlparse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from PIL import Image, ImageDraw, ImageFont
import tempfile
scratch=tempfile.TemporaryDirectory(prefix='werkar-batch-fixtures-');root=Path(scratch.name)
def card(firm,first,last,email,filename):
    tile=Image.new('RGB',(1500,820),'white');draw=ImageDraw.Draw(tile)
    for i,line in enumerate([firm,first+' '+last,'Sales Manager',email]):
        draw.text((70,70+i*160),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',65 if i<3 else 48),fill='#182533')
    image=Image.new('RGB',(2000,1300),'#596778');image.paste(tile,(230,230));path=root/filename;image.save(path);return str(path)
files=[card('ALPHA LTD','Sample','Alpha','sample.alpha@example.invalid','a.png'),
       card('BRAVO LTD','Sample','Bravo','sample.bravo@example.invalid','b.png'),
       card('CHARLIE LTD','Sample','Charlie','sample.charlie@example.invalid','c.png')]
dup=card('ALPHA LTD','Sample','Alpha','sample.alpha@example.invalid','d.png')
missing=card('NO COMPANY','Sample','Unknown','unclear@example.invalid','missing.png')
names=['Alpha','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel']
grid=Image.new('RGB',(3400,1750),'#354554')
for i,name in enumerate(names):
 tile=Image.new('RGB',(710,390),'white');d=ImageDraw.Draw(tile)
 for j,line in enumerate([name.upper()+' LTD','Ada '+name,'Sales Manager','ada'+name.lower()+'@ex.invalid']):
  d.text((36,36+j*82),line,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',42 if j<3 else 35),fill='#132334')
 grid.paste(tile,(100+(i%4)*820,160+(i//4)*760))
gridfile=root/'eight-cards.png';grid.save(gridfile)
blank=root/'unreadable.png';Image.new('RGB',(650,350),'#fafafa').save(blank)

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
    page=browser.new_page(viewport={'width':390,'height':844});page.set_default_timeout(110000)
    page.add_init_script('''window.batchChimes=0;window.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={}}createOscillator(){return{frequency:{},connect(){},disconnect(){},start(){window.batchChimes++},stop(){}}}createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}close(){this.state='closed';return Promise.resolve()}}''')
    posts=[];external=[];companies=[];contacts=[];failCompany=None;dialogs=[]
    page.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
    def route(r):
        u=urlparse(r.request.url)
        if u.scheme in ('http','https') and not r.request.url.startswith(base):external.append(u.netloc);return r.abort()
        if u.path.startswith('/api/admin/'):
            resource=u.path.rsplit('/',1)[-1]
            if resource=='session':return r.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
            if resource=='projects':return r.fulfill(json={'projects':[{'id':'p','name':'Test','code':'P','country_code':'CA','base_currency':'CAD'}]})
            if resource=='supplier_directory':
                if r.request.method=='POST':
                    d=r.request.post_data_json;posts.append(dict(d))
                    if d['kind']=='company' and d['name']==failCompany:return r.fulfill(status=409,json={'code':'directory-company-duplicate','existingId':'race','error':'Duplicate'})
                    d.update(id=str(len(posts)),version=1);(companies if d['kind']=='company' else contacts).append(d)
                    return r.fulfill(json={'id':d['id'],'version':1},status=201)
                return r.fulfill(json={'companies':companies,'contacts':contacts})
            return r.fulfill(json={'items':[]})
        r.continue_()
    page.context.route('**/*',route)
    def start(lang='tr'):
        page.goto(base+'/management.html?lang='+lang);page.click('#auth button');open_mobile_menu(page);page.locator('[data-panel-page="supplier-directory-center"]').click();page.locator('#directory-scan-card').click()
        expect(page.locator('.scan-camera-label svg[data-icon=camera]')).to_be_visible()
        expect(page.locator('.scan-file-label svg[data-icon=folder]')).to_be_visible()
        assert page.locator('.scan-camera-label input').get_attribute('capture')=='environment'
        assert page.locator('.scan-file-label input').get_attribute('multiple') is not None
        assert page.locator('.scan-file-label input').get_attribute('capture') is None
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('.card-scan select').first.select_option('eng')
    def dismiss_notice():
        if page.locator('.scan-result-dialog[open]').count():page.locator('.scan-notice-dismiss').click()
    def read(paths,lang='tr'):
        dismiss_notice()
        read_label={'tr':'Seçilen kartları oku','en':'Read selected cards','de':'Ausgewählte Karten lesen','fr':'Lire les cartes choisies'}[lang]
        page.locator('.scan-file-label input').set_input_files(paths);page.get_by_role('button',name=read_label).click()
        expect(page.locator('.scan-card')).to_have_count(len(paths))
        expect(page.locator('.scan-batch')).to_be_visible();expect(page.locator('.scan-file-label input')).to_be_enabled(timeout=110000)
    start();read(files+[missing])
    print('batch summary:',page.locator('.scan-batch').inner_text(),flush=True)
    expect(page.locator('[data-batch-select]')).to_have_count(3)
    expect(page.locator('[data-batch-save]')).to_be_disabled()
    assert not posts
    # Opt out third card, select checkbox, existing directory exact duplicate skips second.
    page.locator('[data-batch-select="2"]').uncheck()
    companies.append({'id':'existing-firm','name':'BRAVO LTD','version':1})
    contacts.append({'id':'existing-contact','company_id':'existing-firm','first_name':'Sample','last_name':'Bravo','email':'sample.bravo@example.invalid','version':1})
    page.locator('[data-batch-review]').check();page.locator('[data-batch-save]').click()
    expect(page.locator('.scan-batch')).to_contain_text('Kaydedilen: 1 · Kaydedilmeyen: 1',timeout=110000)
    assert len(posts)==2 and contacts[-1]['last_name']=='Alpha'
    expect(page.locator('.scan-batch-report')).to_contain_text('Seçilmedi: 1')
    expect(page.locator('.scan-batch-report li').filter(has_text='c.png')).to_contain_text('Seçilmedi')
    # Two identical cards are blocked before write, and missing data is not selected.
    read([files[0],dup,missing]);expect(page.locator('[data-batch-select]')).to_have_count(0);assert len(posts)==2
    # Mock authoritative 409 stops the remaining sequence and leaves the unknown result for manual review.
    companies.clear();contacts.clear();posts.clear();failCompany='BRAVO LTD'
    read(files);expect(page.locator('[data-batch-select]')).to_have_count(3)
    page.locator('[data-batch-review]').check();page.locator('[data-batch-save]').click()
    expect(page.locator('.scan-batch')).to_contain_text('Kaydedilen: 1 · Kaydedilmeyen: 2',timeout=110000)
    assert len(posts)==3 and not any(p.get('name')=='CHARLIE LTD' for p in posts)
    expect(page.locator('.scan-card').nth(1).get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_disabled()
    expect(page.locator('.scan-batch-report li').filter(has_text='b.png')).to_contain_text('Kayıt hatası')
    expect(page.locator('.scan-batch-report li').filter(has_text='c.png')).to_contain_text('Hata sonrası denenmedi')
    # A later individual success in the same selection retains the confirmed
    # first save and the write error, not a misleading 'already processed'.
    dismiss_notice()
    third=page.locator('.scan-card').nth(2)
    third.locator('.scan-review input').check();third.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','mixed')
    expect(page.locator('.scan-count-saved')).to_have_text('Kaydedilen: 2')
    expect(page.locator('.scan-count-skipped')).to_have_text('Kayıt hatası / sonuç belirsiz: 1')
    expect(page.locator('.scan-batch-report')).to_contain_text('Seçili uygun kart: 3 · Kaydedilen: 2')
    expect(page.locator('.scan-batch-report')).to_contain_text('Bu işlemde seçilen: 1')
    expect(page.locator('.scan-batch-report li')).to_have_count(1)
    expect(page.locator('.scan-batch-report li')).to_contain_text('b.png')
    expect(page.locator('.scan-batch-report li')).to_contain_text('Kayıt hatası')
    assert len(contacts)==2 and {c['last_name'] for c in contacts}=={'Alpha','Charlie'}
    dismiss_notice()
    # Homonym with contradictory email and shared email with another identity are not confirmed duplicates.
    companies[:]=[{'id':'same-name-firm','name':'ALPHA LTD','version':1}]
    contacts[:]=[{'id':'same-name','company_id':'same-name-firm','first_name':'Sample','last_name':'Alpha','email':'different@example.invalid','version':1},
                 {'id':'shared-mail','company_id':'same-name-firm','first_name':'Another','last_name':'Person','email':'sample.bravo@example.invalid','version':1}]
    posts.clear();failCompany=None;read(files);page.locator('[data-batch-review]').check();page.locator('[data-batch-save]').click()
    expect(page.locator('.scan-batch-report')).to_contain_text('Kaydedilen: 1 · Doğrulanmış mükerrer: 0 · Okunamayan / bulanık: 0 · Ayrı inceleme: 2',timeout=110000)
    assert len([p for p in posts if p['kind']=='contact'])==1 and not dialogs
    # Individual save within a multi-card scan must report the rest, not a misleading lone green success.
    companies.clear();contacts.clear();posts.clear();read(files+[missing]);first=page.locator('.scan-card').first;first.locator('.scan-review input').check();first.get_by_role('button',name='Kontrol edilen kartı kaydet').click();expect(page.locator('.scan-result-dialog[open] h3')).to_have_text('Tek kart işlem sonucu — fotoğraf özeti');expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','mixed');expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Toplam kart: 4');expect(page.locator('.scan-batch-report')).to_contain_text('Kaydedilen: 1');expect(page.locator('.scan-batch-report li')).to_have_count(3);assert len(contacts)==1;dismiss_notice()
    # A later incomplete card can be corrected and confirmed without redoing the first save or other cards.
    incomplete=page.locator('.scan-card').nth(3)
    for key,value in {'company':'FICTA LTD','first_name':'Sample','last_name':'Unknown','email':'sample.unknown@example.invalid'}.items():incomplete.locator('[name='+key+']').fill(value)
    incomplete.locator('.scan-review input').check();incomplete.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Toplam kart: 4')
    expect(page.locator('.scan-count-saved')).to_have_text('Kaydedilen: 2')
    expect(page.locator('.scan-batch-report')).to_contain_text('Seçili uygun kart: 2 · Kaydedilen: 2')
    expect(page.locator('.scan-batch-report')).to_contain_text('Bu işlemde seçilen: 1')
    expect(page.locator('.scan-batch-report')).to_contain_text('Önceden işlendi: 0')
    expect(page.locator('.scan-batch-report li')).to_have_count(2)
    assert len(contacts)==2 and len(companies)==2;dismiss_notice()
    # A later batch over the remaining two valid cards acknowledges only two
    # writes in this operation, but the cumulative selection has four saves.
    page.locator('[data-batch-review]').check();page.locator('[data-batch-save]').click()
    expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','success')
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Seçili uygun kart: 4 · Kaydedilen: 4')
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Bu işlemde seçilen: 2')
    expect(page.locator('.scan-batch')).to_contain_text('Seçilen kartların sonucu · Kaydedilen: 2 · Kaydedilmeyen: 0')
    expect(page.locator('.scan-batch-report li')).to_have_count(0)
    assert len(contacts)==4 and len(companies)==4
    dismiss_notice()
    # An authoritative review response is not a save or an excluded card.
    # Simulate ambiguity arising after preflight, then another card succeeds.
    companies.clear();contacts.clear();posts.clear();read(files)
    companies.extend([{'id':'a1','name':'ALPHA LTD','version':1},{'id':'a2','name':'ALPHA LTD','version':1}])
    first=page.locator('.scan-card').first
    first.locator('.scan-review input').check();first.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','review')
    assert not posts
    dismiss_notice();companies.clear()
    second=page.locator('.scan-card').nth(1)
    second.locator('.scan-review input').check();second.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(page.locator('.scan-count-saved')).to_have_text('Kaydedilen: 1')
    expect(page.locator('.scan-batch-report')).to_contain_text('Ayrı inceleme: 1')
    expect(page.locator('.scan-batch-report li').filter(has_text='a.png')).to_contain_text('Ayrı inceleme')
    assert len(contacts)==1
    dismiss_notice();first=page.locator('.scan-card').first
    first.locator('[name=company]').fill('ALPHA CORRECTED LTD')
    first.locator('.scan-review input').check()
    expect(first.get_by_role('button',name='Kontrol edilen kartı kaydet')).to_be_enabled()
    first.get_by_role('button',name='Kontrol edilen kartı kaydet').click()
    expect(page.locator('.scan-count-saved')).to_have_text('Kaydedilen: 2')
    expect(page.locator('.scan-batch-report')).to_contain_text('Ayrı inceleme: 0')
    assert len(contacts)==2
    dismiss_notice()
    # One photo with eight cards, three already in the directory: exactly five writes for people.
    companies.clear();contacts.clear();posts.clear();failCompany=None
    for i,name in enumerate(names[:3]):
        companies.append({'id':'existing-'+str(i),'name':name.upper()+' LTD','version':1})
        contacts.append({'id':'contact-'+str(i),'company_id':'existing-'+str(i),'first_name':'Ada','last_name':name,'email':'ada'+name.lower()+'@ex.invalid','version':1})
    def read_grid(paths,card_count):
        dismiss_notice()
        page.locator('.scan-file-label input').set_input_files([str(p) for p in paths]);page.get_by_role('button',name='Seçilen kartları oku').click()
        expect(page.locator('.scan-card')).to_have_count(card_count)
        expect(page.locator('.scan-batch')).to_be_visible(timeout=110000);expect(page.locator('.scan-file-label input')).to_be_enabled(timeout=110000)
    read_grid([gridfile],8)
    print('eight card eligibility',page.locator('.scan-batch').inner_text(),flush=True)
    expect(page.locator('[data-batch-select]')).to_have_count(5)
    expect(page.locator('.scan-preflight')).to_have_count(5)
    expect(page.locator('.scan-duplicate-terminal')).to_have_count(3)
    assert not posts and not page.locator('.scan-result-dialog[open]').count()
    chimes_before=page.evaluate('batchChimes')
    page.locator('[data-batch-review]').check();page.locator('[data-batch-save]').click()
    expect(page.locator('.scan-result-dialog[open]')).to_have_count(1)
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Kaydedilen: 5')
    expect(page.locator('.scan-result-dialog[open]')).to_have_attribute('data-notice-kind','mixed')
    expect(page.locator('.scan-count-saved')).to_contain_text('Kaydedilen: 5')
    expect(page.locator('.scan-count-skipped')).to_contain_text('Doğrulanmış mükerrer: 3')
    assert page.evaluate('batchChimes')==chimes_before+2
    expect(page.locator('.scan-batch-report')).to_contain_text('Seçili uygun kart: 5 · Kaydedilen: 5 · Doğrulanmış mükerrer: 3',timeout=110000)
    expect(page.locator('.scan-batch-report li')).to_have_count(3)
    assert len([p for p in posts if p['kind']=='contact'])==5 and len(contacts)==8 and not dialogs
    assert {p['last_name'] for p in posts if p['kind']=='contact'}==set(names[3:])
    dismiss_notice();expect(page.locator('.scan-card form')).to_have_count(0)
    # All eight duplicates: exactly one outcome dialog and no editable duplicate forms after dismissal.
    posts.clear();read_grid([gridfile],8)
    expect(page.locator('.scan-result-dialog[open]')).to_have_count(1)
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Doğrulanmış mükerrer: 8')
    expect(page.locator('.scan-result-dialog[open]')).not_to_contain_text('Kayıt hatası / sonuç belirsiz: 0')
    dismiss_notice();expect(page.locator('.scan-result-dialog[open]')).to_have_count(0);expect(page.locator('.scan-duplicate-terminal')).to_have_count(8);expect(page.locator('.scan-card form')).to_have_count(0);expect(page.locator('.scan-file-label input')).to_be_enabled();assert not posts
    # Repeat with 8 confirmed matches plus one unreadable picture: all duplicates skipped, blurry reported.
    posts.clear();read_grid([gridfile,blank],9)
    expect(page.locator('[data-batch-select]')).to_have_count(0)
    expect(page.locator('[data-batch-save]')).to_have_count(0)
    expect(page.locator('.scan-batch-report')).to_contain_text('Seçili uygun kart: 0 · Kaydedilen: 0 · Doğrulanmış mükerrer: 8 · Okunamayan / bulanık: 1',timeout=110000)
    expect(page.locator('.scan-batch-report li').filter(has_text='unreadable.png')).to_contain_text('Okunamayan / bulanık')
    assert not posts and not dialogs
    expect(page.locator('.scan-result-dialog[open]')).to_have_count(1)
    expect(page.locator('.scan-result-dialog[open]')).to_contain_text('Doğrulanmış mükerrer: 8')
    dismiss_notice()
    # Actual read/save entrypoint in all other UI languages. A new file
    # selection resets cumulative totals as well as the per-operation count.
    for lang,save_label,saved_label,op_label in [
        ('en','Save this reviewed card','Saved','Selected in this operation'),
        ('de','Geprüfte Karte speichern','Gespeichert','In diesem Vorgang ausgewählt'),
        ('fr','Enregistrer la carte vérifiée','Enregistrées','Sélectionnées pour cette opération'),
    ]:
        companies.clear();contacts.clear();posts.clear();start(lang);read(files[:2],lang)
        for idx in [0,1]:
            candidate=page.locator('.scan-card').nth(idx)
            candidate.locator('.scan-review input').check();candidate.get_by_role('button',name=save_label).click()
            expect(page.locator('.scan-result-dialog[open]')).to_contain_text(f'{saved_label}: {idx+1}')
            if idx:expect(page.locator('.scan-result-dialog[open]')).to_contain_text(f'{op_label}: 1')
            dismiss_notice()
        assert len(contacts)==2
        read(files[:2],lang)
        expect(page.locator('.scan-result-dialog[open]')).to_contain_text(f'{saved_label}: 0')
        dismiss_notice()
    assert not external
    print('batch selection/one explicit review checkbox, directory duplicate skipped, intra-batch duplicates blocked, authoritative 409 stops next record; distinct camera/folder in four locales, no external')
    browser.close()
server.shutdown()
