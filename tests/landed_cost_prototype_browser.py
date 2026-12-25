"""Actual isolated Chromium page, no network or persistence."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import os
ROOT=Path(__file__).resolve().parents[1]
PREFIX="/docs/product-supply/review-prototypes/landed-cost/"
MODULES={"/worker/field-rfq-landed-cost.js","/worker/field-rfq-comparison.js","/worker/fx-calculator.js"}
TITLES={"tr":"Teslim dahil maliyet","en":"Delivered cost","de":"Gelieferte Kosten","fr":"Coût livré"}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("WERKAR_CHROMIUM","/tmp/chromium"),args=["--no-sandbox"])
 for lang,title in TITLES.items():
  for width in [320,390,1280]:
   page=browser.new_page(viewport={"width":width,"height":844},has_touch=width<851)
   errors=[];external=[]
   page.on("pageerror",lambda error:errors.append(str(error)))
   def mock(route):
    u=urlparse(route.request.url);f=ROOT/u.path.lstrip("/")
    if u.netloc=="example.test" and route.request.method=="GET" and f.is_file() and (u.path.startswith(PREFIX) or u.path in MODULES):
     return route.fulfill(path=str(f))
    external.append(route.request.url);return route.abort()
   page.route("**/*",mock)
   page.goto("https://example.test"+PREFIX+"index.html?lang="+lang)
   a,b,c=[page.locator('article[data-supplier="'+str(i)+'"]') for i in range(3)]
   expect(page.locator("h1")).to_have_text(title)
   expect(a).to_have_attribute("data-state","complete")
   expect(b).to_have_attribute("data-state","complete")
   expect(c).to_have_attribute("data-state","held")
   expect(a.locator('[data-amount="landed"]')).to_have_text("282.36 CAD")
   expect(b.locator('[data-amount="landed"]')).to_have_text("307.51 CAD")
   expect(a.locator('[data-amount="tax"]')).to_have_text("10.00 CAD")
   expect(a.locator('[data-amount="cash"]')).to_have_text("292.36 CAD")
   assert "CAD" not in c.locator('[data-amount="cash"]').inner_text()
   summary=page.locator("#mobile-compare")
   if width<851:
    expect(summary).to_be_visible()
    expect(summary.locator("tbody tr")).to_have_count(3)
    for i in range(3):expect(summary.locator('tr[data-supplier="'+str(i)+'"]')).to_be_visible()
    expect(summary.locator('tr[data-supplier="0"] td').nth(0)).to_have_text("282.36 CAD")
    expect(summary.locator('tr[data-supplier="1"] td').nth(1)).to_have_text("317.51 CAD")
    assert "CAD" not in summary.locator('tr[data-supplier="2"]').inner_text()
   else:expect(summary).to_be_hidden()
   assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
   page.locator("#choice").select_option("1")
   scope=b.locator('details[data-group="scope"]');source=b.locator('details[data-group="source"]')
   assert scope.get_attribute("open") is None and source.get_attribute("open") is None
   scope.locator("summary").click();source.locator("summary").click()
   expect(scope).to_have_attribute("open","")
   expect(source).to_have_attribute("open","")
   other=next(x for x in TITLES if x!=lang)
   page.locator("#lang").select_option(other)
   expect(page.locator("h1")).to_have_text(TITLES[other])
   expect(page.locator("#choice")).to_have_value("1")
   expect(scope).to_have_attribute("open","")
   expect(source).to_have_attribute("open","")
   page.locator("#date").fill("2027-01-02")
   expect(b).to_have_attribute("data-state","held")
   assert "CAD" not in b.locator('[data-amount="landed"]').inner_text()
   if width<851:
    assert "CAD" not in summary.locator("tbody").inner_text()
   expect(scope).to_have_attribute("open","")
   page.locator("#reset").click()
   expect(a).to_have_attribute("data-state","complete")
   expect(page.locator("#choice")).to_have_value("0")
   assert a.locator('details[data-group="scope"]').get_attribute("open") is None
   assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
   assert not errors and not external,(errors,external)
   if lang=="tr" and width==390:
    page.locator("#lang").select_option("tr");page.screenshot(path="/tmp/werkar-landed-tr-390.png",full_page=True)
   page.close()
   print(lang,width,"OK")
 browser.close()
