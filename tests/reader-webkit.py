"""Compare actual WebKit screenshots against each PDF. Requires Playwright, PyMuPDF and Pillow."""
import io
import os
from pathlib import Path

import fitz
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

base = os.getenv("SITE", "http://127.0.0.1:8151/")


def references(pdf):
    result = []
    for sheet in pdf:
        pix = sheet.get_pixmap(matrix=fitz.Matrix(.14, .14))
        result.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples).resize((56, 40)))
    return result


def verify(tab, expected, refs):
    tab.wait_for_function("""n => document.querySelector('#num').value == n &&
        document.querySelector('#page').naturalWidth > 0 &&
        !document.querySelector('#page').getAnimations().some(a => a.playState === 'running')""", arg=expected)
    capture = tab.locator("#page").screenshot()
    image = Image.open(io.BytesIO(capture)).convert("RGB").resize((56, 40))
    # Allow different rasterization, but reject a better match to another page.
    errors = [sum(ImageStat.Stat(ImageChops.difference(image, ref)).mean)/3 for ref in refs]
    assert errors[expected-1] < 15 and errors[expected-1] <= min(errors)+.5, (tab.url, expected, errors)


with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    tab = browser.new_page(viewport={"width":390, "height":844}, has_touch=True, is_mobile=True)
    for file in Path("catalogs").glob("*/*/*.pdf"):
        with fitz.open(file) as pdf:
            refs = references(pdf)
        tab.goto(base + str(file.parent) + "/index.html?lang=tr&v=4")
        verify(tab, 1, refs)
        for n in range(2, len(refs)+1):
            tab.tap("#next")
            verify(tab, n, refs)
        tab.tap("#prev")
        verify(tab, len(refs)-1, refs)
        print(file.stem, len(refs), "pages matched", flush=True)
    browser.close()
