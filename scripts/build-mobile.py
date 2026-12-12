"""Run after build-readers.py. Generate native mobile strips from the seven readers."""
from pathlib import Path
import json,base64,re
root=Path(__file__).resolve().parents[1]/'catalogs'
for original in [*root.glob('*/*/index.html'),*root.glob('*/*/WERKAR*.html')]:
    if original.stem.endswith("-mobile"): continue
    src=original.read_text()
    pdf=''
    if original.stem=='index':
        title=src.split('<title>')[1].split(' |')[0]
        images=re.findall(r'data:image/jpeg;base64,([^"]+)',src)
        pdf=f'<a id="pdf" href="{original.parent.name}.pdf">PDF ↓</a>'
    else:
        title=original.stem.replace('WERKAR_','').replace('_',' ')
        sheets=json.JSONDecoder().raw_decode(src.split('const pages=')[1])[0]
        images=[p['src'].split(',')[1] for p in sheets]
    key=original.stem+'-mobile'
    folder=original.parent/key
    folder.mkdir(exist_ok=True)
    rows=[]
    for i,data in enumerate(images,1):
        raw=base64.b64decode(data)
        suffix='webp' if raw.startswith(b'RIFF') else 'jpg'
        name=f'{i}.{suffix}'
        (folder/name).write_bytes(raw)
        load='eager' if i<3 else 'lazy'
        rows.append(f'<article><img loading="{load}" src="{key}/{name}" alt="{i}"><span>{i} / {len(images)}</span></article>')
    output=original.with_name(key+'.html')
    output.write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | WERKAR</title>
<style>{(root/"mobile.css").read_text()}</style></head><body>
<header><a id="back" href="../../../catalogues.html">← WERKAR</a><strong>{title}</strong>{pdf}</header>
<main id="strip">{''.join(rows)}</main><div id="hint"></div>
<footer><button id="prev">‹</button><input id="num" type="number" inputmode="numeric" min="1" max="{len(images)}" value="1"><span>/ {len(images)}</span><button id="next">›</button><button id="minus" disabled>−</button><button id="plus">+</button><button id="full">⛶</button></footer>
<nav><select id="lang"><option>tr</option><option>en</option><option>fr</option><option>de</option></select><a id="classic" href="{original.name}?classic=1">Classic</a></nav>
<script>{(root/'mobile.js').read_text()}</script></body></html>''')
    redirect='''<script id="mobile-reader">if(!new URLSearchParams(location.search).has('classic')&&(navigator.maxTouchPoints>0||matchMedia('(max-width:850px)').matches))location.replace("'''+output.name+'''"+location.search+location.hash)</script>'''
    src=re.sub('<script id="mobile-reader">.*?</script>','',src)
    original.write_text(src.replace('<head>','<head>'+redirect,1))
    print(title,len(images))
