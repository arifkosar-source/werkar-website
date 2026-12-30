import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const src=readFileSync('js/language-picker.js','utf8');
test('management language picker uses native names and local country flags',()=>{
 for(const [lang,name,flag] of [['tr','Türkçe','turkey'],['en','English','canada'],['de','Deutsch','germany'],['fr','Français','france']]){
  assert.ok(src.includes(`['${lang}','${name}','${flag}']`)); assert.ok(existsSync(`images/flags/${flag}.svg`));
 }
 assert.ok(src.includes('choice[1]'));assert.ok(src.includes("img.src='/images/flags/'"));assert.ok(src.includes('data-wk-language-select'));
});
test('each management route uses the shared accessible language picker',()=>{
 const pages=['management.html','supplier-publication.html','management-pdf-draft/index.html','management-xlsx-draft/index.html'].filter(existsSync);
 for(const page of pages){const html=readFileSync(page,'utf8');assert.match(html,/language-picker\.js/);assert.match(html,/language-picker\.css/);if(page!=='management.html')assert.match(html,/<select[^>]*data-wk-language-select/)}
});
