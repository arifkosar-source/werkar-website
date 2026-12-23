import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const js=readFileSync("js/management.js","utf8");
const html=readFileSync("management.html","utf8");
const start=js.indexOf("const uiTranslations=");
const end=js.indexOf("const translate=s=>",start);
assert.ok(start>=0&&end>start);
const dict=vm.runInNewContext(js.slice(start,end)+";uiTranslations");
test("every dictionary entry has three nonempty translations",()=>{for(const [key,values] of Object.entries(dict)){assert.equal(values.length,3,key);for(const value of values)assert.ok(typeof value==="string"&&value.trim(),key)}});
test("all unkeyed module headings have translations",()=>{for(const match of html.matchAll(/<h2>([^<]+)<\/h2>/g))assert.ok(Object.hasOwn(dict,match[1]),match[1])});
test("report untranslated static interface labels",()=>{const missing=new Set();for(const match of html.matchAll(/<(?:h3|th|button|legend|label)(?:\s[^>]*)?>([^<]+)/g)){const label=match[1].trim();if(label&&!Object.hasOwn(dict,label)&&!/^<|^—$/.test(label))missing.add(label)}console.log("Static labels requiring review (including separately keyed labels):", [...missing].sort().join(" | "))});

test("directory script and stylesheet share the current release cache tag",()=>{assert.deepEqual([...html.matchAll(/js\/management-supplier-directory\.(css|js)\?v=(\d+)/g)].map(m=>[m[1],m[2]]),[["css","36"],["js","36"]]);});
