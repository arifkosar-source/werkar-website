import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const read=url=>readFileSync(url,'utf8');
const window={};
vm.runInNewContext(read(new URL('js/resource-center-data.js',root)),{window});
for(const {url} of window.WKResources.publishedReaders){
  test('Mobile pages follow original order: '+url,()=>{
    const original=read(new URL(url,root));
    const mobile=new URL(url.replace(/\.html$/,'-mobile.html'),root);
    assert.ok(original.includes('id="mobile-reader"'));
    const pages=[...read(mobile).matchAll(/<article><img [^>]*src="([^"]+)"/g)].map(m=>m[1]);
    const count=url.endsWith('/index.html') ? Number(original.match(/data-pages="(\d+)"/)[1]) : original.split('data:image/').length-1;
    assert.equal(pages.length,count);
    pages.forEach((path,i)=>{
      assert.equal(path.split('/').pop().split('.')[0],String(i+1));
      assert.ok(existsSync(new URL(path,mobile)));
    });
  });
}
