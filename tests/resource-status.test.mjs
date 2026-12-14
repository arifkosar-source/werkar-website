import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('verified manufacturer does not show pending even when documents are filtered out',()=>{
 const node=()=>({
  children:[],value:'',listeners:{},
  append(...children){this.children.push(...children)},
  replaceChildren(...children){this.children=children},
  addEventListener(type,listener){this.listeners[type]=listener}
 });
 const nodes=new Map();
 const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const href='https://example.test/resource-center.html';
 const WKResources={
  countries:['TR'],categories:['catalogue','technical'],
  manufacturers:[{id:'m1',name:'Verified',country:'TR'},{id:'m2',name:'Pending',country:'TR'}],
  documents:[{manufacturerId:'m1',category:'catalogue',status:'verified',verifiedAt:'2026-12-14',source:'/source',url:'/catalogue.pdf'}],
  translations:{en:{TR:'Türkiye',pending:'Pending verification'}}
 };
 vm.runInNewContext(readFileSync('js/resource-center.js','utf8'),{
  window:{WKResources},location:new URL(href),URL,Option:function(){},
  document:{getElementById:get,createElement:node,documentElement:{},querySelectorAll:()=>[],querySelector:node}
 });
 const status=()=>get('rc-makers').children.map(card=>card.children[2]?.textContent);
 assert.deepEqual(status(),[undefined,'Pending verification']);
 get('rc-category').value='technical';
 get('rc-category').listeners.change();
 assert.deepEqual(status(),[undefined,'Pending verification']);
});
