from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
import csv,io
root=Path.cwd()
headers=['First Name','Last Name','Organization Name','Organization Title','Phone 1 - Label','Phone 1 - Value','Email 1 - Label','Email 1 - Value','Labels','Notes','Address 1 - Street','Organization Department','Sector']
def csvfile(rows):
 out=io.StringIO();w=csv.writer(out);w.writerow(headers)
 for first,last,firm,phone,email,sector in rows:w.writerow([first,last,firm,'Director','Work',phone,'Work',email,'* myContacts ::: Work','PRIVATE NOTE','PRIVATE HOME ADDRESS','Sales',sector])
 return out.getvalue().encode()
def vcf(rows):
 return '\r\n'.join('\r\n'.join(['BEGIN:VCARD','VERSION:3.0',f'N:{last};{first};;;',f'FN:{first} {last}',f'ORG:{firm}','TITLE:Director',f'TEL;TYPE=WORK:{phone}' if phone else '',f'EMAIL;TYPE=WORK:{email}' if email else '','NOTE:PRIVATE NOTE','ADR;TYPE=HOME:;;PRIVATE HOME ADDRESS;;;;','END:VCARD']) for first,last,firm,phone,email,sector in rows).encode()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=browser.new_page(viewport={'width':390,'height':844});page.set_default_timeout(30000)
 labels={'tr':('Kişi aktar','Uygun kayıtları topluca aktar','Okunan toplam','Uygun','Doğrulanmış mükerrer','İnceleme gerekli','Kaydedildi','Aktarım sonucu'), 'en':('Import contacts','Import eligible contacts in bulk','Detected','Eligible','Confirmed duplicates','Review required','Saved','Import result'),'de':('Kontakte importieren','Geeignete Kontakte gesammelt importieren','Erkannt','Geeignet','Bestätigte Dubletten','Prüfung nötig','Gespeichert','Importergebnis'),'fr':('Importer des contacts','Importer en bloc les contacts admissibles','Détectés','Admissibles','Doublons confirmés','À vérifier','Enregistré','Résultat de l’import')}
 for lang,L in labels.items():
  for fmt in ['csv','vcf']:
   companies=[{'id':'existing-firm','name':'ALPHA LTD','sector':'glass','version':1,'status':'active'}]
   contacts=[{'id':'old-'+str(i),'company_id':'existing-firm','first_name':'Old','last_name':str(i),'email':f'old{i}@example.invalid','phone':'+12025550100','version':1,'status':'active'} for i in range(3)]
   posts=[];external=[];errors=[];nextid=100;race=False;fail=False;hold=False;held=[]
   def mock(route):
    global nextid
    u=urlparse(route.request.url);p=u.path
    if u.netloc!='example.test':external.append(u.netloc);return route.abort()
    if p.startswith('/api/admin/'):
     resource=p.rsplit('/',1)[-1]
     if resource=='session':return route.fulfill(json={'read':['projects','suppliers','supplier_directory'],'write':['supplier_directory'],'roles':['administrator'],'name':'Synthetic'})
     if resource=='projects':return route.fulfill(json={'projects':[]})
     if resource=='supplier_directory':
      if route.request.method=='POST':
       d=route.request.post_data_json;posts.append(dict(d));assert 'PRIVATE' not in str(d)
       if d['kind']=='contact' and d['first_name']=='Race' and race:
        nextid+=1;d.update(id='race-'+str(nextid),version=1);contacts.append(d);return route.fulfill(status=409,json={'code':'directory-person-duplicate','existingId':d['id']})
       if d['kind']=='contact' and d['first_name']=='Fail' and fail:return route.fulfill(status=503,json={'error':'Synthetic failure'})
       if d['kind']=='contact' and d['first_name']=='Hold' and hold:held.append((route,d));return
       nextid+=1;d.update(id='new-'+str(nextid),version=1);(companies if d['kind']=='company' else contacts).append(d);return route.fulfill(status=201,json={'id':d['id'],'version':1})
      return route.fulfill(json={'companies':companies,'contacts':contacts})
     return route.fulfill(json={'items':[]})
    f=root/p.lstrip('/')
    if f.is_file():return route.fulfill(path=str(f))
    return route.abort()
   page.route('**/*',mock);page.on('pageerror',lambda e:errors.append(str(e)));page.set_viewport_size({'width':390,'height':844});page.goto('https://example.test/management.html?lang='+lang+'&format='+fmt+'#supplier-directory-center');page.locator('#auth button').click();expect(page.locator('#supplier-directory-center')).to_be_visible();page.get_by_role('button',name=L[0],exact=True).click()
   transfer=page.locator('.directory-transfer');summary=transfer.locator('.directory-import-counts');bulk=transfer.get_by_role('button',name=L[1]);report=transfer.locator('.directory-import-report');file=transfer.locator('input[type=file]');consent=transfer.locator('.directory-import-consent input')
   def load(rows):
    file.set_input_files({'name':'fiction.'+fmt,'mimeType':'text/csv' if fmt=='csv' else 'text/vcard','buffer':csvfile(rows) if fmt=='csv' else vcf(rows)});expect(transfer.locator('.directory-import-row')).to_have_count(len(rows));expect(summary).to_contain_text(L[2]+': '+str(len(rows)))
   base=[('Old',str(i),'ALPHA LTD','+12025550100',f'old{i}@example.invalid','') for i in range(3)]+[('New',str(i),'NEW LTD','',f'new{i}@example.invalid','') for i in range(5)]
   load(base);expect(summary).to_contain_text(L[3]+': 5');expect(summary).to_contain_text(L[4]+': 3');expect(bulk).to_be_disabled();assert not posts
   for width in [320,390,1280]:
    page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.set_viewport_size({'width':390,'height':844});consent.check();expect(bulk).to_be_enabled();bulk.click();expect(report).to_be_visible();expect(report).to_contain_text(L[6]+': 5');expect(report).to_contain_text(L[4]+': 3');assert len(contacts)==8 and len([p for p in posts if p['kind']=='contact'])==5;assert next(c for c in companies if c['name']=='NEW LTD')['sector']==''
   posts.clear();load(base);expect(summary).to_contain_text(L[3]+': 0');expect(summary).to_contain_text(L[4]+': 8');expect(bulk).to_be_disabled();assert not posts
   mixed=[('Shared','Office','ALPHA LTD','+12025550100','shared@example.invalid',''),('Missing','Company','','','missing@example.invalid',''),('Clean','Person','ALPHA LTD','','clean@example.invalid','')]
   load(mixed);expect(summary).to_contain_text(L[3]+': 1');expect(summary).to_contain_text(L[5]+': 2');consent.check();bulk.click();expect(report).to_be_visible();expect(report).to_contain_text(L[6]+': 1');assert len(contacts)==9
   # Actual fresh 409 conflict is verified and skipped, not counted saved. Network uncertainty stops later rows.
   race=True;fail=True;posts.clear();load([('Race','Person','ALPHA LTD','','race@example.invalid',''),('Fail','Person','ALPHA LTD','','fail@example.invalid',''),('Later','Person','ALPHA LTD','','later@example.invalid','')]);consent.check();bulk.click();expect(report).to_be_visible();expect(report).to_contain_text(L[6]+': 0');expect(report).to_contain_text(L[4]+': 1');assert [p['first_name'] for p in posts if p['kind']=='contact']==['Race','Fail'];assert len(contacts)==10
   if lang=='tr' and fmt=='csv':
    # File duplicate is skipped without writing; explicit canonical sector preserved, not inferred.
    posts.clear();row=('Extra','Person','EXTRA LTD','','extra@example.invalid','hardware');load([row,row]);expect(summary).to_contain_text(L[3]+': 1');expect(summary).to_contain_text(L[4]+': 1');consent.check();bulk.click();expect(report).to_be_visible();expect(report).to_contain_text(L[6]+': 1');assert next(c for c in companies if c['name']=='EXTRA LTD')['sector']=='hardware'
    # Leave the directory during a single in-flight row: no next row may be submitted.
    hold=True;posts.clear();load([('Hold','Person','ALPHA LTD','','hold@example.invalid',''),('After','Person','ALPHA LTD','','after@example.invalid','')]);consent.check();bulk.click()
    for _ in range(100):
     if held:break
     page.wait_for_timeout(30)
    assert len(held)==1
    page.locator('#management-menu-toggle').click();page.locator('[data-panel-page="entry-center"]').click();expect(page.locator('#supplier-directory-center')).to_be_hidden()
    route,d=held.pop();nextid+=1;d.update(id='held-'+str(nextid),version=1);contacts.append(d);route.fulfill(status=201,json={'id':d['id'],'version':1});page.wait_for_timeout(300)
    assert [p['first_name'] for p in posts if p['kind']=='contact']==['Hold']
   assert not external and not errors,errors;page.unroute('**/*',mock)
 print('8 locale/format CSV/VCF scenarios: 8→5/3, second import 8 duplicates, shared switchboard/missing review, 409 duplicate and network stop, explicit consent, no private notes/address writes, no sector guess, 320/390/1280')
 browser.close()
