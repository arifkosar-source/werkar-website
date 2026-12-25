from pathlib import Path
import json,io,zipfile,subprocess,tempfile,os
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
ROOT=Path.cwd()
catalogue=json.loads((ROOT/'js/project-catalog-data.js').read_text().strip().removeprefix('window.werkarCatalog=').removesuffix(';'))
p=next(x for x in catalogue if sum(y['brand']==x['brand'] and y['code']==x['code'] for y in catalogue)==1)
cols="werkar_sku manufacturer manufacturer_code series_finish supplier_reference variant_size unit currency net_unit_price minimum_quantity lead_time_days valid_from valid_until incoterm named_place glass_included installation_included freight_included tax_included price_list_reference remarks".split()
vals=[p['sku'],p['brand'],p['code'],p['series'],'00045','900x2100','pcs','CAD','123.456789','1','0','2020-01-01','2099-01-01','EXW','Sample','yes','no','no','no','SAMPLE','']
from xml.sax.saxutils import escape
def data(duplicate=False,formula=False,external=False,missing_field=None):
 ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
 def row(n,values):return '<row r="%d">'%n+''.join('<c r="%s%d" t="inlineStr"><is><t>%s</t></is></c>'%(chr(66+i),n,escape(v)) for i,v in enumerate(values) if v)+'</row>'
 sheet=lambda body:'<worksheet xmlns="'+ns+'"><sheetData>'+body+'</sheetData></worksheet>'
 primary=[v if k!=missing_field else '' for k,v in zip(cols,vals)]
 rows=row(7,cols)+row(8,primary)+row(9,([catalogue[1]['sku'],catalogue[1]['brand'],catalogue[1]['code'],catalogue[1]['series'],'00099',*vals[5:8],'',*vals[9:]] if not duplicate else vals))
 if formula:rows+='<row r="10"><c r="J10"><f>1+1</f><v>2</v></c></row>'
 book='<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+''.join('<sheet name="%s" sheetId="%d" r:id="r%d"/>'%(s,i,i) for i,s in enumerate(['PriceList','Guide','Catalogue'],1))+'</sheets></workbook>'
 rels='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+''.join('<Relationship Id="r%d" Type="%s/worksheet" Target="worksheets/sheet%d.xml"/>'%(i,rel,i) for i in [1,2,3])+('<Relationship Id="bad" Type="'+rel+'/externalLink" TargetMode="External" Target="https://example.invalid"/>' if external else '')+'</Relationships>'
 parts={'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>','xl/workbook.xml':book,'xl/_rels/workbook.xml.rels':rels,'xl/worksheets/sheet1.xml':sheet(rows),'xl/worksheets/sheet2.xml':sheet(''),'xl/worksheets/sheet3.xml':sheet('')}
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
  for k,v in parts.items():z.writestr(k,v)
 return out.getvalue()
with tempfile.TemporaryDirectory() as dest:
 subprocess.run(['node','--input-type=module','-e',"import {packageXlsxDraft} from './worker/xlsx-draft-assets.mjs';packageXlsxDraft(process.cwd(),process.argv[1])",dest],check=True)
 root=Path(dest)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('WERKAR_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
  for lang in ['tr','en','de','fr']:
   for width in [320,390,1280]:
    page=b.new_page(viewport={'width':width,'height':844});bad=[]
    def route(r):
     u=urlparse(r.request.url);f=root/u.path.lstrip('/')
     if u.netloc!='stage.example' or r.request.method!='GET' or not f.is_file():bad.append(r.request.url);return r.abort()
     return r.fulfill(path=str(f),headers={'Content-Security-Policy':"default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; connect-src 'none';"})
    page.route('**/*',route);page.goto('https://stage.example/management-xlsx-draft/index.html?lang='+lang)
    with page.expect_download() as download:page.locator('#download').click()
    blank=download.value.path().read_bytes()
    def load(raw):page.locator('#file').set_input_files({'name':'sample.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':raw})
    load(blank);expect(page.locator('#rows article[data-status=blank]').first).to_be_visible(timeout=20000)
    load(data());expect(page.locator('#rows article')).to_have_count(2,timeout=20000);expect(page.locator('#rows article[data-status=candidate]')).to_have_count(1);expect(page.locator('#rows article[data-status=blank]')).to_have_count(1);expect(page.locator('#rows article').first).to_contain_text('123.456789')
    page.locator('#rows summary').first.click();expect(page.locator('#rows article').first).to_contain_text('00045')
    for field in ['supplier_reference','variant_size']:
     load(data(missing_field=field));expect(page.locator('#rows article[data-status=held]')).to_have_count(1,timeout=20000);expect(page.locator('#rows article[data-status=candidate]')).to_have_count(0)
    load(data(duplicate=True));expect(page.locator('#rows article[data-status=held]')).to_have_count(2,timeout=20000)
    for raw in [data(formula=True),data(external=True),b'not xlsx']:
     load(raw);expect(page.locator('#status')).to_have_text({'tr':'Excel dosyası geçersiz, güvensiz veya çok büyük; dosya işlenmedi.','en':'Excel file is invalid, unsafe or oversized; file was not processed.','de':'Excel-Datei ungültig, unsicher oder zu groß; Datei nicht verarbeitet.','fr':'Fichier Excel invalide, dangereux ou trop volumineux ; fichier non traité.'}[lang],timeout=20000)
     expect(page.locator('#rows article')).to_have_count(0)
    page.locator('#reset').click();expect(page.locator('#status')).to_have_text('');page.evaluate('Object.defineProperty(window, "DecompressionStream", {value: undefined})');load(data());expect(page.locator('#status')).to_have_text({'tr':'Bu tarayıcı gerekli yerel Excel okuma özelliklerini desteklemiyor.','en':'This browser does not support the required local Excel reading features.','de':'Dieser Browser unterstützt die erforderlichen lokalen Excel-Lesefunktionen nicht.','fr':'Ce navigateur ne prend pas en charge les fonctions locales requises de lecture Excel.'}[lang]);page.locator('#reset').click();assert page.evaluate('localStorage.length===0 && sessionStorage.length===0 && document.documentElement.scrollWidth<=innerWidth'),(lang,width)
    assert not bad,bad
    page.close();print(lang,width,'OK',flush=True)
  b.close()
