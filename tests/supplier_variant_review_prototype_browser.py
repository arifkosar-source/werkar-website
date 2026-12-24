"""Local-only four-language isolated review prototype; no real HTTP, DB or data."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import os
ROOT=Path(__file__).resolve().parents[1]
URL="https://example.test/docs/product-supply/review-prototypes/variant-review/index.html"
titles={"tr":"Varyant ve ölçü incelemesi","en":"Variant and size review","de":"Varianten- und Maßprüfung","fr":"Examen des variantes et dimensions"}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("WERKAR_CHROMIUM","/tmp/chromium"),args=["--no-sandbox"])
 for lang in titles:
  for width,role in [(320,"administrator"),(390,"procurement"),(1280,"administrator"),(390,"finance")]:
   page=browser.new_page(viewport={"width":width,"height":844},has_touch=width<761)
   page.set_default_timeout(6000);errors=[];external=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   def mock(route):
    u=urlparse(route.request.url)
    if u.netloc!="example.test" or route.request.method!="GET":external.append(route.request.url);return route.abort()
    file=ROOT/u.path.lstrip("/")
    if file.is_file() and (u.path.startswith("/docs/product-supply/review-prototypes/variant-review/") or u.path in ["/worker/supplier-variant-review-plan.js","/worker/supplier-variant-review-core.js"]):
     return route.fulfill(path=str(file))
    external.append(route.request.url);return route.abort()
   page.route("**/*",mock);page.goto(URL)
   expect(page.locator("#launch")).not_to_be_empty()
   page.locator("#language").select_option(lang);page.locator("#role").select_option(role)
   launch=page.locator("#launch");d=page.locator("#review")
   if role=="finance":
    expect(launch).to_be_hidden();expect(page.locator("#denied")).to_be_visible();assert not errors and not external;page.close();print(lang,width,role,"denied",flush=True);continue
   launch.click();expect(d).to_be_visible();expect(page.locator("#review-title")).to_have_text(titles[lang])
   page.locator("#supplier-select").select_option("SYN-S1");page.locator("#case-select").select_option("SYN-B1")
   expect(d).to_contain_text("WK-SYN-1");expect(d).to_contain_text("0001");expect(d).to_contain_text("1200");expect(d).to_contain_text("900")
   expect(page.locator("#preview-button")).to_be_disabled()
   page.locator("#reason").fill("Synthetic review");page.locator("#preview-button").click()
   expect(page.locator("#confirm-demo")).to_be_visible();expect(page.locator("#confirm-demo")).to_be_disabled()
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   assert d.evaluate("(e)=>e.scrollWidth<=e.clientWidth+2"),(lang,width)
   if lang=="tr" and width==320:page.screenshot(path="/tmp/p2d4-variant-mobile.png")
   page.locator("#explicit-confirm").check();page.locator("#confirm-demo").click();expect(page.locator("#review-status")).to_have_class("status ok")
   expect(page.locator("#operation-preview")).to_be_empty()
   page.locator("#case-select").select_option("SYN-B2")
   if role=="procurement":
    expect(page.locator("#preview-button")).to_have_count(0)
   else:
    page.locator("#action-select").select_option("verified");page.locator("#reason").fill("Synthetic verify")
    page.locator("#preview-button").click();expect(page.locator("#confirm-demo")).to_be_visible()
    page.locator("#reason").fill("Changed reason");expect(page.locator("#operation-preview")).to_be_empty()
    page.locator("#preview-button").click();expect(page.locator("#confirm-demo")).to_be_visible()
    page.locator("#action-select").select_option("rejected");expect(page.locator("#operation-preview")).to_be_empty()
    page.locator("#preview-button").click();expect(page.locator("#confirm-demo")).to_be_visible();page.locator("#explicit-confirm").check();page.locator("#confirm-demo").click();expect(page.locator("#review-status")).to_have_class("status ok")
    page.locator("#case-select").select_option("SYN-B3");expect(d).to_contain_text("FIX-01")
    page.locator("#reason").fill("Synthetic revoke");page.locator("#preview-button").click();expect(page.locator("#confirm-demo")).to_be_visible()
    page.locator("#case-select").select_option("SYN-B4");expect(page.locator("#operation-preview")).to_be_empty();expect(d).to_contain_text("WK-SYN-6")
    page.locator("#reason").fill("Synthetic correction");page.locator("#preview-button").click();expect(page.locator("#confirm-demo")).to_be_visible();page.locator("#explicit-confirm").check();page.locator("#confirm-demo").click();expect(page.locator("#review-status")).to_have_class("status ok")
   page.locator("#supplier-select").select_option("SYN-S2");expect(page.locator("#case-select option")).to_have_count(2);page.locator("#case-select").select_option("SYN-B5");expect(d).to_contain_text("WK-SYN-5")
   d.locator(".dlg-header button").click();expect(d).not_to_be_visible();launch.click();expect(page.locator("#supplier-select")).to_have_value("")
   assert not errors and not external,(errors,external);page.close();print(lang,width,role,"review/confirm/cancel/role/back",flush=True)
 # Inject delayed responses only in the isolated fixture; switch supplier or
 # change the reason while a preview/confirmation is in flight.
 page=browser.new_page(viewport={"width":390,"height":844})
 errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
 def delayed_route(route):
  u=urlparse(route.request.url);file=ROOT/u.path.lstrip("/")
  if u.netloc!="example.test" or not file.is_file():return route.abort()
  if file.name=="fixture.js":
   source=file.read_text().replace("preview:(role,input)=>planner.preview(sessions[role],input)","preview:async(role,input)=>{const r=await planner.preview(sessions[role],input);await new Promise(resolve=>window.releasePreview=resolve);return r}").replace("confirm:(role,input)=>planner.confirm(sessions[role],input)","confirm:async(role,input)=>{const r=await planner.confirm(sessions[role],input);await new Promise(resolve=>window.releaseConfirm=resolve);return r}")
   return route.fulfill(body=source,content_type="text/javascript")
  return route.fulfill(path=str(file))
 page.route("**/*",delayed_route);page.goto(URL);expect(page.locator("#launch")).not_to_be_empty()
 page.locator("#launch").click();page.locator("#supplier-select").select_option("SYN-S1");page.locator("#case-select").select_option("SYN-B1")
 page.locator("#reason").fill("Synthetic delayed");page.locator("#preview-button").click();page.wait_for_function("Boolean(window.releasePreview)")
 page.locator("#supplier-select").select_option("SYN-S2");page.evaluate("window.releasePreview();window.releasePreview=null");page.locator("#case-select").select_option("SYN-B5")
 expect(page.locator("#operation-preview")).to_be_empty();page.locator("#reason").fill("New plan");page.locator("#preview-button").click();page.wait_for_function("Boolean(window.releasePreview)");page.evaluate("window.releasePreview();window.releasePreview=null")
 expect(page.locator("#confirm-demo")).to_be_visible();page.locator("#explicit-confirm").check();page.locator("#confirm-demo").click();page.wait_for_function("Boolean(window.releaseConfirm)")
 page.locator("#reason").fill("Changed while confirming");page.evaluate("window.releaseConfirm();window.releaseConfirm=null");expect(page.locator("#operation-preview")).to_be_empty();expect(page.locator("#review-status")).to_be_hidden()
 assert not errors,errors;page.close();print("delayed preview and confirmation ignored",flush=True)
 browser.close()
