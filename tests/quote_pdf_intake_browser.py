"""Actual loopback browser upload, native PDF parsing and explicit review. Synthetic only."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import subprocess, json, os
ROOT=Path(__file__).resolve().parents[1]
titles={'tr':'PDF teklif yükleme ve karşılaştırma','en':'PDF quotation upload and comparison','de':'PDF-Angebote hochladen und vergleichen','fr':'Importer et comparer les offres PDF'}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
    for lang,title in titles.items():
        for width in (320,390,1280):
            p=subprocess.Popen(['node','tests/helpers/quote-pdf-browser-fixture.mjs'],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
            try:
                f=json.loads(p.stdout.readline()); origin=f['origin']; directory=Path(f['dir'])
                page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<741,extra_http_headers={'Authorization':'fixture-b'})
                page.set_default_timeout(15000)
                errors=[]; denied=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                def restrict(route):
                    if not route.request.url.startswith(origin+'/'):
                        denied.append(route.request.url);route.abort()
                    else:route.continue_()
                page.route('**/*',restrict)
                page.add_init_script("window.fixtureUrls={created:[],revoked:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=b=>{const u=create(b);fixtureUrls.created.push(u);return u};URL.revokeObjectURL=u=>{fixtureUrls.revoked.push(u);revoke(u)};")
                page.goto(origin+'/intake/index.html')
                expect(page.locator('body')).to_have_attribute('data-ready','true')
                page.locator('#language').select_option(lang)
                expect(page.locator('h1')).to_have_text(title)
                expect(page.locator('#rfq-file-face')).to_have_text({'tr':'Dosya seç','en':'Choose file','de':'Datei wählen','fr':'Choisir un fichier'}[lang])
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (lang,width)
                for i,k in enumerate(('rfq','table','drawing')):
                    page.locator(f'#{k}-file').set_input_files(directory/f'{i}.pdf')
                    page.locator(f'#{k}-commercialPages').fill('3' if k=='drawing' else '2')
                    page.locator(f'#{k}-register').click()
                    expect(page.locator(f'#{k}-receipt')).to_have_attribute('data-status','registered')
                page.locator('#preview').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#summary .number').all_text_contents()==['2','2','0']
                expect(page.locator('#currentCommercial tr[data-field=destination]')).to_have_attribute('data-status','different')
                expect(page.locator('#currentCommercial tr[data-field=destination]')).to_contain_text('Sample office')
                expect(page.locator('#currentCommercial tr[data-field=destination]')).to_contain_text('Sample warehouse')
                assert 'Historical location' not in page.locator('#currentCommercial').inner_text()
                expect(page.locator('#currentCommercial tr[data-field=leadEnd]')).to_have_attribute('data-status','different')
                # Actual authorized visual raster from the current commercial page.
                page.locator('#currentCommercial tr[data-field=destination] button[data-side=rfq]').click()
                expect(page.locator('#pageViewer')).to_be_visible()
                expect(page.locator('#pageImage img')).to_be_visible()
                page.wait_for_function("document.querySelector('#pageImage img')?.naturalWidth > 0")
                assert page.locator('#pageImage img').get_attribute('src').startswith('blob:')
                assert page.evaluate("document.querySelector('#pageViewer').scrollWidth <= document.querySelector('#pageViewer').clientWidth + 1")
                page.locator('#closeViewer').click()
                expect(page.locator('#pageViewer')).to_be_hidden()
                expect(page.locator('#pageImage img')).to_have_count(0)
                # Product-page source via a selected page button.
                page.locator('#rows .selected-source-pages button[data-side=offer][data-page="1"]').click()
                expect(page.locator('#pageImage img')).to_be_visible()
                page.wait_for_function("document.querySelector('#pageImage img')?.naturalWidth > 0")
                page.keyboard.press('Escape')
                expect(page.locator('#pageViewer')).to_be_hidden()
                expect(page.locator('#pageImage img')).to_have_count(0)
                assert page.evaluate('fixtureUrls.created.length===2 && fixtureUrls.created.every(x=>fixtureUrls.revoked.includes(x))')
                # Source-backed human interpretation for prose not recognized by the automatic parser.
                page.locator('#manual-field').select_option('packaging')
                page.locator('#manual-load').click()
                source_line=page.locator('.manual-lines label').filter(has_text='Cartons are included in the quoted price.')
                expect(source_line).to_be_visible()
                source_line.locator('input').check()
                page.locator('#manual-interpretation').fill('Packaging included — reviewer')
                page.locator('#manual-note').fill('Checked current source')
                expect(page.locator('#manual-submit')).to_be_disabled()
                page.locator('#manual-confirm').check()
                page.locator('#manual-submit').click()
                expect(page.locator('.manual-candidate[data-field=packaging]')).to_have_count(1)
                expect(page.locator('.manual-candidate[data-field=packaging]')).to_contain_text('Cartons are included in the quoted price.')
                expect(page.locator('#currentCommercial tr[data-field=packaging]')).to_have_attribute('data-status','unknown')


                page.locator('#selection input[data-side=a]').first.check()
                page.locator('#selection input[data-side=b]').first.check()
                page.locator('#note').fill('Synthetic checked')
                page.locator('#language').select_option('en' if lang!='en' else 'fr')
                expect(page.locator('#note')).to_have_value('Synthetic checked')
                expect(page.locator('.manual-candidate[data-field=packaging]')).to_have_count(1)
                expect(page.locator('#selection input:checked')).to_have_count(2)
                page.locator('#language').select_option(lang)
                page.locator('#link').click()
                expect(page.locator('#reviewed .linked')).to_have_count(1)
                expect(page.locator('#selection input:disabled')).to_have_count(2)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (lang,width)
                if lang=='tr' and width==1280 and os.environ.get('WERKAR_SCREENSHOT'):
                    page.screenshot(path=os.environ['WERKAR_SCREENSHOT'],full_page=True)
                page.locator('#supplier').select_option('drawing')
                expect(page.locator('#result')).to_be_hidden()
                page.locator('#preview').click()
                expect(page.locator('#result')).to_be_visible()
                assert page.locator('#summary .number').all_text_contents()==['2','1','-1']
                expect(page.locator('#currentCommercial tr[data-field=grossShipmentWeight]')).to_have_attribute('data-status','unknown')
                expect(page.locator('#currentCommercial tr[data-field=netProfileWeight]')).to_contain_text('100 kg')
                page.locator('#selection input[data-side=a]').check()
                page.locator('#selection input[data-side=b]').check()
                page.locator('#note').fill('Quantity differs')
                page.locator('#link').click()
                expect(page.locator('#reviewed .linked')).to_have_count(1)
                page.locator('#supplier').select_option('table')
                expect(page.locator('#reviewed .linked')).to_have_count(1)
                # Invalid/changed page selection clears earlier comparison.
                page.locator('#table-pages').fill('99')
                expect(page.locator('.manual-candidate')).to_have_count(0)
                expect(page.locator('#result')).to_be_hidden()
                page.locator('#preview').click()
                expect(page.locator('#result')).to_be_hidden()
                page.locator('#table-pages').fill('1')
                page.locator('#preview').click()
                expect(page.locator('#result')).to_be_visible()
                # Force fixture authorization loss, not client simulation of successful response.
                page.set_extra_http_headers({'Authorization':'fixture-c'})
                page.locator('#rows .selected-source-pages button[data-side=rfq][data-page="1"]').click()
                expect(page.locator('#pageNotice')).to_have_text({'tr':'Kaynak sayfa doğrulanamadı. Karşılaştırmayı yeniden açın.','en':'Source page not verified. Reopen the comparison.','de':'Quellseite nicht bestätigt. Vergleich erneut öffnen.','fr':'Page source non confirmée. Rouvrez la comparaison.'}[lang])
                expect(page.locator('#pageImage img')).to_have_count(0)
                page.locator('#closeViewer').click()

                page.locator('#selection input[data-side=a]').check()
                page.locator('#selection input[data-side=b]').check()
                page.locator('#note').fill('Rejected')
                page.locator('#link').click()
                expect(page.locator('#result')).to_be_hidden()
                # A server-rejected upload must not become a registered receipt.
                page.locator('#table-file').set_input_files([])
                page.locator('#table-file').set_input_files(directory/'1.pdf')
                page.locator('#table-register').click()
                expect(page.locator('#table-receipt')).to_have_attribute('data-status','error')
                expect(page.locator('#preview')).to_be_disabled()
                assert not errors, errors
                assert not denied, denied
                assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.close(); print(lang,width,'passed',flush=True)
            finally:
                p.terminate()
                try:p.wait(timeout=15)
                except subprocess.TimeoutExpired:p.kill();p.wait()
    browser.close()
