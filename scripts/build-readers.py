"""Build self-contained WERKAR readers with Pillow. Run after changing reader.js or reader.css."""
import base64
import io
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'catalogs'
css = (root/'reader.css').read_text()
js = (root/'reader.js').read_text()

def source(path):
    stream = io.BytesIO()
    with Image.open(path) as image:
        image.convert('RGB').save(stream, 'JPEG', quality=88, optimize=True)
    data = stream.getvalue()
    return 'data:image/jpeg;base64,' + base64.b64encode(data).decode()

for folder, title, count, ext in [
    ('turkey/peksan','PEKSAN 2026',31,'webp'),
    ('china/tali-doors','TALI DOORS',2,'webp'),
    ('turkey/kent-kapi-urban','KENT KAPI Urban Seri',32,'jpg'),
]:
    directory = root/folder
    pages = [source(directory/f'{i}.{ext}') for i in range(1,count+1)]
    html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | WERKAR</title><style>{css}</style></head>
<body data-pages="{count}" data-format="{ext}">
<header><a id="back" href="../../../catalogues.html">← WERKAR</a><strong>{title}</strong><a id="pdf" href="{directory.name}.pdf" download>PDF ↓</a></header>
<main><img id="page" draggable="false" src="{pages[0]}" alt="{title}"></main>
<div id="hint" role="status"><a href="{directory.name}.pdf">PDF ↓</a></div>
<footer><button id="prev">‹</button><input id="num" type="number" value="1" min="1" max="{count}"><span>/ {count}</span><button id="next">›</button><button id="minus">−</button><button id="plus">+</button><button id="full">⛶</button></footer>
<script type="application/json" id="sheets">{json.dumps(pages[1:])}</script>
<script>{js}</script></body></html>
'''
    (directory/'index.html').write_text(html)
