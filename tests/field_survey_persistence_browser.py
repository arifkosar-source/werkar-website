"""Synthetic management route tests: no external endpoints or real data."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from urllib.parse import urlparse,parse_qs
import json
root=Path.cwd()
def open_mobile_menu(page):
 expect(page.locator('#panel')).to_be_visible()
 toggle=page.locator('#management-menu-toggle')
 if toggle.is_visible() and toggle.get_attribute('aria-expanded')!='true':toggle.click()


with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--single-process'])
 page=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
 page.on('dialog',lambda d:d.accept())
 for lang in ['tr','en','de','fr']:
  resources=['projects','products','project_products','quotations','field_survey','field_rfq','supplier_directory']
  fixtures={'session':dict(read=resources,write=['projects','field_survey','field_rfq'],roles=['project_manager'],name='Test',auth_provider='google'),'projects':{'projects':[dict(id=i,name='Project '+i,code=i,country_code='CA',base_currency='CAD') for i in ['A','B']]}}
  rows=lambda code: [dict(pos=code,zone='SYNTHETIC',unit='in',width='60 1/8',height='48',qty=1,category='window',basis='opening',type='fixed',material='undecided',scope='both')]
  store={'A':[rows('A1')],'B':[rows('B1')]}
  calls=[];rfqs={}
  def route(r):
   url=urlparse(r.request.url)
   if url.path=='/auth/google/logout':return r.fulfill(status=500,body='Synthetic no navigation')
   if url.path=='/api/admin/supplier_directory':return r.fulfill(json={'companies':[{'id':'s','name':'Private synthetic company','status':'prospect','version':1}],'contacts':[]})
   if url.path=='/api/admin/field_rfq':
    q=parse_qs(url.query); pid=q['project_id'][0]
    if r.request.method=='POST':
     d=r.request.post_data_json;assert set(d)=={'projectId','surveyRevision','language','unit'}
     assert d['projectId']==pid
     p=dict(schema='werkar-rfq-v1',id='snapshot-'+pid,projectId=pid,projectCode='FROZEN-'+pid,projectName='Frozen Project '+pid,surveyRevision=d['surveyRevision'],createdAt='2026-12-23T13:00:00Z',language=d['language'],unit=d['unit'],rows=store[pid][d['surveyRevision']-1])
     rfqs[pid]=dict(snapshot=p,sha256='a'*64);return r.fulfill(status=201,json=rfqs[pid])
    if 'snapshot_id' in q:return r.fulfill(json=rfqs[pid])
    return r.fulfill(json=dict(projectId=pid,items=[dict(id=rfqs[pid]['snapshot']['id'],survey_revision=rfqs[pid]['snapshot']['surveyRevision'],created_at='2026-12-23')] if pid in rfqs else []))
   if url.path=='/api/admin/field_survey':
    q=parse_qs(url.query); pid=q['project_id'][0]
    calls.append((r.request.method,pid))
    if r.request.method=='GET':
     revision=int(q.get('revision',[len(store[pid])])[0])
     return r.fulfill(json=dict(projectId=pid,revision=revision,rows=store[pid][revision-1] if revision else [],history=[dict(revision=i,created_at='2026-12-23') for i in range(len(store[pid]),0,-1)]))
    data=r.request.post_data_json
    assert data['projectId']==pid
    if data['expectedRevision']!=len(store[pid]):
     return r.fulfill(status=409,json={'error':'Conflict'})
    assert all('widthMm' not in r and 'heightMm' not in r for r in data['rows'])
    store[pid].append(data['rows'])
    return r.fulfill(status=201,json=dict(projectId=pid,revision=len(store[pid])))
   if url.path.startswith('/api/'):
    assert r.request.method=='GET',r.request.method
    return r.fulfill(json=fixtures.get(url.path.split('/')[-1],{'items':[]}))
   f=root/url.path.lstrip('/')
   if f.is_file() and r.request.resource_type in ('document','script','stylesheet','fetch','image'):
    return r.fulfill(path=str(f))
   r.abort()
  page.route('**/*',route)
  page.goto('https://example.test/management.html?lang='+lang,wait_until='domcontentloaded')
  page.click('#auth button');expect(page.locator('#panel')).to_be_visible()
  nav=page.locator('[data-panel-page="supplier-directory-center"]');open_mobile_menu(page);expect(nav).to_be_visible();nav.click()
  page.locator('#directory-view-companies').click()
  expect(page.locator('#supplier-directory-center')).to_contain_text('Private synthetic company')
  page.evaluate("window.werkarActiveProject.select('A')")
  open_mobile_menu(page);page.locator('[data-panel-page="entry-center"]').click()
  launch=page.locator('#field-survey-launch');launch.click()
  dlg=page.locator('#field-survey-dialog')
  save=page.locator('#field-survey-save-revision');latest=page.locator('#field-survey-load-latest');history=page.locator('#field-survey-history')
  expect(save).to_be_disabled();assert calls==[]
  expect(save.locator('svg[data-icon=save]')).to_be_visible()
  expect(latest.locator('svg[data-icon=history]')).to_be_visible()
  expect(page.locator('#field-rfq-print svg[data-icon=print]')).to_be_visible()
  for width in [320,390,1280]:
   page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  page.set_viewport_size({'width':390,'height':844})
  page.locator('#field-rfq-create').click();assert not rfqs
  latest.click();expect(save).to_be_enabled();expect(dlg.locator('.survey-card')).to_contain_text('A1')
  page.locator('#field-survey-output-language').select_option('fr')
  page.locator('#field-survey-output-unit').select_option('cm')
  page.evaluate("window.print=()=>{window.captured=document.getElementById('field-survey-print').innerText}")
  page.locator('#field-rfq-create').click();expect(page.locator('#field-rfq-history option')).to_have_count(1)
  assert 'Frozen Project A' in page.evaluate('window.captured') and 'snapshot-A' in page.evaluate('window.captured') and 'R1' in page.evaluate('window.captured') and 'cm' in page.evaluate('window.captured')
  assert page.locator('#field-survey-print').get_attribute('lang')=='fr'
  page.evaluate("window.dispatchEvent(new Event('afterprint'))")
  save.click();expect(history).to_have_count(1);expect(history.locator('option')).to_have_count(2)
  history.select_option('1');page.locator('#field-survey-load-revision').click()
  expect(page.locator('#field-survey-restore')).to_be_visible();expect(save).to_be_disabled()
  page.locator('#field-survey-restore').click();expect(save).to_be_enabled()
  save.click();expect(history.locator('option')).to_have_count(3)
  # A remote actor advances the head. The local request must be rejected without overwriting or discarding local positions.
  store['A'].append(rows('REMOTE'))
  save.click();expect(save).to_be_disabled();expect(dlg.locator('.survey-card')).to_contain_text('A1');assert len(store['A'])==4
  with page.expect_download() as d: dlg.locator('.survey-actions > button').filter(has_text={'tr':'Özel taslağı indir','en':'Export private draft','de':'Privaten Entwurf exportieren','fr':'Exporter le brouillon privé'}[lang]).click()
  assert json.loads(d.value.path().read_text())['rows'][0]['pos']=='A1'
  latest.click();expect(dlg.locator('.survey-card')).to_contain_text('REMOTE')
  page.locator('#field-rfq-list').click();expect(page.locator('#field-rfq-history option')).to_have_count(1)
  page.evaluate("window.captured=''")
  page.locator('#field-rfq-print').click();page.wait_for_function("window.captured.includes('snapshot-A')")
  assert 'A1' in page.evaluate('window.captured') and 'REMOTE' not in page.evaluate('window.captured')
  page.evaluate("window.dispatchEvent(new Event('afterprint'))")
  # Delay an A result and intentionally ignore abort, then switch to B. Stale result must not mutate B.
  page.evaluate("""() => { const original=window.fetch; window.fetch=async (...args)=>{const result=await original(args[0],{...args[1],signal:undefined});if(String(args[0]).includes('field_survey?project_id=A')) await new Promise(r=>window.releaseA=r);return result;}; }""")
  latest.click();page.wait_for_function('Boolean(window.releaseA)')
  page.evaluate("window.werkarActiveProject.select('B')");expect(dlg).not_to_be_visible();launch.click()
  latest.click();expect(dlg.locator('.survey-card')).to_contain_text('B1')
  page.evaluate('window.releaseA()');page.wait_for_timeout(100);expect(dlg.locator('.survey-card')).to_contain_text('B1')
  assert all(c[1] in ('A','B') for c in calls)
  # Simulated logout while a response is delayed, then ensure dialog and all private position content clear.
  page.evaluate("window.werkarActiveProject.select('A')");launch.click()
  page.evaluate("window.releaseA=null");latest.click();page.wait_for_function('Boolean(window.releaseA)')
  page.evaluate("""() => { document.querySelector('#logout').click(); window.releaseA(); }""")
  expect(dlg).not_to_be_visible();expect(dlg.locator('.survey-card')).to_have_count(0)
  expect(page.locator('#supplier-directory-center')).not_to_contain_text('Private synthetic company')
  print(lang,'saved/loaded/history/explicit restore/409/export/delayed project switch/logout passed',flush=True)
  page.unroute('**/*',route)
 b.close()
