"""Real Chromium static entry point, synthetic approved plans, no external/network writes."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import os

ROOT=Path(__file__).resolve().parents[1]
PREFIX="/docs/product-supply/review-prototypes/price-history/"
MODULES={"/worker/supplier-price-version-history.js","/worker/supplier-price-list.js","/worker/supplier-price-xlsx.js","/worker/supplier-variant-review-core.js"}
TITLES={"tr":"Fiyat geçmişi","en":"Price history","de":"Preisverlauf","fr":"Historique des prix"}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("WERKAR_CHROMIUM","/tmp/chromium"),args=["--no-sandbox"])
 for lang,title in TITLES.items():
  for width in [320,390,1280]:
   page=browser.new_page(viewport={"width":width,"height":844},has_touch=width<761)
   page.set_default_timeout(8000)
   errors=[];external=[]
   page.on("pageerror",lambda error:errors.append(str(error)))
   def mock(route):
    u=urlparse(route.request.url)
    f=ROOT/u.path.lstrip("/")
    if u.netloc=="example.test" and route.request.method=="GET" and f.is_file() and (u.path.startswith(PREFIX) or u.path in MODULES):
     return route.fulfill(path=str(f))
    external.append(route.request.url);return route.abort()
   page.route("**/*",mock)
   page.goto("https://example.test"+PREFIX+"index.html?lang="+lang)
   current=page.locator("#current");detail=page.locator("#detail");v=page.locator("#versions")
   expect(current).to_have_attribute("data-status","effective")
   expect(page.locator("h1")).to_have_text(title)
   expect(current).to_contain_text("127.50 CAD")
   expect(v.locator('[data-revision="3"]')).to_have_attribute("data-status","future")
   expect(v.locator('[data-revision="1"]')).to_have_attribute("data-status","previous")
   expect(v.locator('[data-revision="2"]')).to_have_attribute("aria-pressed","true")
   identity=detail.locator('[data-group="identity"]');scope=detail.locator('[data-group="scope"]');source=detail.locator('[data-group="source"]')
   assert identity.get_attribute("open") is None and source.get_attribute("open") is None
   assert (scope.get_attribute("open") is not None)==(width==1280)
   if lang=="tr" and width==390:page.screenshot(path="/tmp/werkar-price-history-tr-390.png",full_page=True)
   identity.locator("summary").click()
   if width<701:scope.locator("summary").click()
   source.locator("summary").click()
   expect(identity.locator("dd").filter(has_text="0007")).to_be_visible()
   expect(source.locator("dd").filter(has_text="DEMO-02")).to_be_visible()
   expect(detail).to_contain_text("DEMO-02");expect(detail).to_contain_text("0007")
   expect(detail).to_contain_text("PriceList / 8");expect(detail).to_contain_text("DAP")
   assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),(lang,width)
   v.locator('[data-revision="1"]').click()
   expect(detail).to_contain_text("111.500001 CAD");expect(current).to_contain_text("127.50 CAD")
   other=next(x for x in TITLES if x!=lang)
   page.locator("#language").select_option(other)
   expect(page.locator("h1")).to_have_text(TITLES[other]);expect(v.locator('[data-revision="1"]')).to_have_attribute("aria-pressed","true")
   expect(detail).to_contain_text("DEMO-01")
   assert all(g.get_attribute("open") is not None for g in [identity,scope,source])
   source.locator("summary").click()
   assert source.get_attribute("open") is None
   page.locator("#language").select_option(lang);expect(page.locator("h1")).to_have_text(title)
   assert identity.get_attribute("open") is not None and scope.get_attribute("open") is not None and source.get_attribute("open") is None
   page.locator("#as-of").fill("2026-12-10");expect(v.locator('[data-revision="3"]')).to_have_attribute("data-status","not_recorded");expect(current).to_contain_text("111.500001 CAD")
   page.locator("#as-of").fill("2027-02-01");expect(current).to_contain_text("132.75 CAD")
   page.locator("#reset").click();expect(current).to_contain_text("127.50 CAD")
   for case,status in [("expired","expired"),("stale","review"),("revoked","revoked"),("none","no_effective_price")]:
    page.locator("#variant").select_option(case)
    expect(current).to_have_attribute("data-status",status)
    assert "CAD" not in current.inner_text(),(lang,width,case)
    if case!="none":
     expect(v.locator('[data-revision="1"]')).to_have_attribute("data-status","previous")
     expect(v.locator('[data-revision="2"]')).to_have_attribute("data-status",status)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
   page.locator("#reset").click();expect(current).to_have_attribute("data-status","effective")
   assert identity.get_attribute("open") is None and source.get_attribute("open") is None and (scope.get_attribute("open") is not None)==(width==1280)
   assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
   assert not errors and not external,(errors,external)
   page.close();print(lang,width,"OK",flush=True)
 browser.close()
