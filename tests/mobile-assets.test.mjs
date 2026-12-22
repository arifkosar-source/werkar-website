import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const read=url=>readFileSync(url,'utf8');
const window={};
vm.runInNewContext(read(new URL('js/resource-center-data.js',root)),{window});
for(const {url,responsive} of window.WKResources.publishedReaders){
  if(responsive){
    test('Responsive collection opens a catalogue: '+url,()=>{
      const target=new URL(url,root);
      const html=read(target);
      assert.match(html,/name="viewport" content="width=device-width/);
      const card=html.split('<article id="'+target.hash.slice(1)+'">')[1].split('</article>')[0];
      const link=new URL(card.match(/href="([^"]+)"/)[1],target);
      if(link.protocol==='file:')assert.ok(existsSync(link));
      else assert.equal(link.origin,'https://www.yildizentegre.com');
    });
    continue;
  }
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
