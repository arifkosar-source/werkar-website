"""Four-language isolated synthetic review; no real network or DB."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import os
ROOT=Path(__file__).resolve().parents[1]
BASE="/docs/product-supply/review-prototypes/pdf-quote-review/"
URL="https://example.test"+BASE+"index.html"
titles={"tr":"PDF teklif karşılaştırması","en":"PDF quotation comparison","de":"PDF-Angebotsvergleich","fr":"Comparaison des offres PDF"}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("WERKAR_CHROMIUM","/tmp/chromium"),args=["--no-sandbox"])
    for lang,title in titles.items():
        for width in (320,390,1280):
            page=browser.new_page(viewport={"width":width,"height":900},has_touch=width<741)
            page.set_default_timeout(8000)
            errors=[]; denied=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            def route_handler(route):
                u=urlparse(route.request.url)
                if u.netloc!="example.test" or route.request.method!="GET":
                    denied.append(route.request.url);return route.abort()
                allowed=u.path.startswith(BASE) or u.path in ("/worker/quote-pdf-mapping.js","/worker/quote-pdf-commercial-scope.js","/worker/quote-pdf-layouts.js","/worker/quote-pdf-evidence.js","/werkar-logo.png")
                file=ROOT/u.path.lstrip("/")
                if allowed and file.is_file():return route.fulfill(path=str(file))
                denied.append(route.request.url);return route.abort()
            page.route("**/*",route_handler)
            page.goto(URL)
            expect(page.locator("body")).to_have_attribute("data-ready","true")
            page.locator("#language").select_option(lang)
            expect(page.locator("#title")).to_have_text(title)
            expect(page.locator("#overview .number")).to_have_count(3)
            assert [x.split()[0] for x in page.locator("#overview .number").all_text_contents()]==["7","7","5"]
            expect(page.locator("#add-link")).to_be_disabled()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (lang,width)
            if lang=="tr" and width==1280 and os.environ.get("WERKAR_SCREENSHOT"):
                page.set_viewport_size({"width":1280,"height":1360})
                page.screenshot(path=os.environ["WERKAR_SCREENSHOT"],full_page=False)
                page.set_viewport_size({"width":width,"height":900})
            # Choose grouped candidate then explicit note.
            page.locator("#suggestions button").first.click()
            expect(page.locator("#selection input:checked")).to_have_count(3)
            page.locator("#note").fill("Synthetic test")
            expect(page.locator("#add-link")).to_be_enabled()
            next_lang="en" if lang!="en" else "fr"
            page.locator("#language").select_option(next_lang)
            expect(page.locator("#selection input:checked")).to_have_count(3)
            expect(page.locator("#note")).to_have_value("Synthetic test")
            page.locator("#language").select_option(lang)
            page.locator("#add-link").click()
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(1)
            expect(page.locator("#selection input:disabled")).to_have_count(3)
            expect(page.locator("#reviewed-row-list .badge")).to_have_count(2)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            # Switch to offer B, choose last reference hint (4 requested versus 2 offered).
            page.locator("#supplier").select_option("drawing")
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(0)
            page.locator("#suggestions button").last.click()
            expect(page.locator("#selection input:checked")).to_have_count(2)
            page.locator("#note").fill("Drawing quantity scope")
            page.locator("#add-link").click()
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(1)
            expect(page.locator("#reviewed-row-list .badge")).to_have_count(4)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("#supplier").select_option("table")
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(1)
            page.locator("#reviewed-row-list button").click()
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(0)
            expect(page.locator("#selection input:disabled")).to_have_count(0)
            page.locator("#supplier").select_option("drawing")
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(1)
            page.locator("#reset").click()
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(0)
            page.reload()
            expect(page.locator("body")).to_have_attribute("data-ready","true")
            expect(page.locator("#reviewed-row-list .linked")).to_have_count(0)
            assert not errors,errors
            assert not denied,denied
            assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
            page.close(); print(lang,width,"passed",flush=True)
    browser.close()
