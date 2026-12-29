import test from 'node:test';
import assert from 'node:assert/strict';
import production from '../worker/production.js';
import panel from '../worker/index.js';
import fs from 'node:fs';
const config = JSON.parse(fs.readFileSync(new URL('../wrangler.management.jsonc', import.meta.url)));
const staging = JSON.parse(fs.readFileSync(new URL('../wrangler.staging.jsonc', import.meta.url)));
const host = new URL(config.vars.GOOGLE_REDIRECT_URI).origin;
const paths = ['/supplier-publication', '/supplier-publication.html', '/supplier-publication/'];
const suffix = '?lang=tr';
function setup(role) {
  let assetCalls = [];
  const env = {
    ...config.vars, GOOGLE_CLIENT_ID:'test-client', GOOGLE_CLIENT_SECRET:'test-secret',
    DB:{prepare(sql) {
      return {bind(){return this;}, async first(){return role?{id:1,status:'active'}:null;},
        async all(){assert.match(sql,/management_user_roles/);return {results:[{role}]};}};
    }},
    ASSETS:{async fetch(req){
      const url = new URL(req.url);
      assetCalls.push(url.pathname+url.search);
      // Cloudflare auto-trailing-slash redirects .html to its extensionless URL.
      if(url.pathname==='/supplier-publication.html')return Response.redirect(host+'/supplier-publication'+url.search,308);
      if(url.pathname==='/supplier-publication')return new Response('supplier publication', {headers:{'cache-control':'public,max-age=3600'}});
      return new Response('unknown asset',{status:404});
    }}
  };
  const request = path => new Request(host+path, role?{headers:{cookie:'__Host-werkar-session='+ 'a'.repeat(43)}}:{});
  return {get:(path,worker=production)=>worker.fetch(request(path),env),assetCalls};
}
for(const [name,worker] of [['production',production],['panel',panel]]) {
  test(name+' publication routes require Google authentication',async()=>{
    const {get,assetCalls}=setup(null);
    for(const path of paths){
      const response=await get(path+suffix,worker);
      assert.equal(response.status,303,path);
      assert.equal(response.headers.get('location'),'/auth/google/start');
      assert.equal(response.headers.get('cache-control'),'no-store');
    }
    assert.deepEqual(assetCalls,[]);
  });
  test(name+' publication routes reject non-admin users',async()=>{
    const {get,assetCalls}=setup('procurement');
    for(const path of paths)assert.equal((await get(path+suffix,worker)).status,403,path);
    assert.deepEqual(assetCalls,[]);
  });
  test(name+' admin opens canonical publication and both aliases preserve language',async()=>{
    const {get,assetCalls}=setup('administrator');
    for(const path of paths.slice(1)){
      const redirect=await get(path+suffix,worker);
      assert.equal(redirect.status,303,path);
      assert.equal(redirect.headers.get('location'),paths[0]+suffix);
      assert.equal(redirect.headers.get('cache-control'),'private, no-store');
    }
    const response=await get(paths[0]+suffix,worker);
    assert.equal(response.status,200);
    assert.equal(await response.text(),'supplier publication');
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.deepEqual(assetCalls,[paths[0]+suffix]);
  });
}
test('production does not fall through for unrelated lookalike paths',async()=>{
  const {get,assetCalls}=setup('administrator');
  for(const path of ['/supplier-publication/extra','/supplier-publication%2ehtml','/supplier-publication-old'])
    assert.equal((await get(path)).status,404,path);
  assert.deepEqual(assetCalls,[]);
});
test('staging asset routing sends all publication URL variants through authentication',()=>{
  for(const path of paths)assert.ok(staging.assets.run_worker_first.includes(path),path);
});
