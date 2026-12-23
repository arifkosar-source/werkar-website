import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";

const production=JSON.parse(readFileSync("wrangler.website.jsonc","utf8"));
const staging=JSON.parse(readFileSync("wrangler.staging.jsonc","utf8"));

test("Production Worker configuration remains unchanged and isolated from staging",()=>{
  assert.equal(production.name,"werkar-website");
  assert.equal(production.d1_databases.find(x=>x.binding==="DB")?.database_id,"a0fc9dff-7e0d-412b-8532-45da8b6b1230");
  assert.notEqual(production.name,staging.name);
  assert.notEqual(production.d1_databases.find(x=>x.binding==="DB")?.database_id,staging.d1_databases.find(x=>x.binding==="DB")?.database_id);
});

test("Staging Worker has its own D1 database and protected route handling",()=>{
  assert.equal(staging.name,"werkar-management-staging");
  assert.equal(staging.workers_dev,true);
  assert.equal(staging.preview_urls,false);
  assert.equal(staging.d1_databases.find(x=>x.binding==="DB")?.database_id,"e54154b3-f3d0-4b86-8761-c1579933ff01");
  for(const path of ["/api/*","/auth/google/*","/management.html","/management","/management/"])
    assert.ok(staging.assets.run_worker_first.includes(path),path);
});

test("D1 migration binding and contiguous migration sequence",()=>{
  const db=staging.d1_databases.find(x=>x.binding==="DB");
  assert.ok(db);
  assert.equal(db.migrations_dir,"database");
  const files=readdirSync(db.migrations_dir).filter(x=>x.endsWith(".sql")).sort();
  assert.ok(files.length>=15);
  files.forEach((file,i)=>assert.equal(Number(file.split("_")[0]),i+1,file));
});

test("Backend and private admin files are excluded from Cloudflare static assets",()=>{
  const lines=readFileSync(".assetsignore","utf8").split(/\r?\n/).map(x=>x.replace(/^\//,""));
  for(const path of ["worker/","database/","tests/",".github/","wrangler.jsonc","wrangler.website.jsonc","wrangler.staging.jsonc","wrangler.jsonc.example","wrangler.staging.jsonc.example","inquiries.html","js/inquiries-admin.js"])
    assert.ok(lines.includes(path),path);
});

test("Public Pages workflow never publishes private management entry points or scripts",()=>{
  const workflow=readFileSync(".github/workflows/static.yml","utf8");
  assert.ok(workflow.includes("_site/js/management-form*"));
  for(const path of ["management.html","image-manager.html","inquiries.html"])
    assert.match(workflow,new RegExp("! -name '"+path.replace(".","\\.")+"'"));
  for(const path of ["management.html","image-manager.html","inquiries.html","js/management.js","js/inquiries-admin.js","js/management-supplier-price-preview.js","js/management-supplier-price-preview.css"])
    assert.ok(workflow.includes("test ! -e _site/"+path),path);
});

test("Staging deploy script always selects the isolated staging Wrangler config",()=>{
  const deploy=readFileSync("worker/deploy-staging.mjs","utf8")+readFileSync("worker/panel-assets.mjs","utf8");
  assert.match(deploy,/wrangler\.staging\.jsonc/);
  assert.match(deploy,/--config/);
  for(const path of ["management-forms.js","management-forms.css","management-form-data.js","management-form-phone.js","management-form-data.LICENSE.txt"])
    assert.ok(deploy.includes(path),path);
  assert.doesNotMatch(deploy,/readFileSync\(join\(root, 'wrangler\.jsonc'/);
  for(const file of ["project-catalog.js","project-catalog-data.js","project-catalog.css","management.js","language-picker.js","language-picker.css","management-supplier-price-preview.js","management-supplier-price-preview.css","canada.svg","france.svg","germany.svg","turkey.svg"])
    assert.ok(deploy.includes(file),file);
});

test('staging rejects an unrelated account before invoking Wrangler',async()=>{
 const {spawnSync}=await import('node:child_process');
 const result=spawnSync(process.execPath,['worker/deploy-staging.mjs','--verify-db'],{
  env:{CLOUDFLARE_ACCOUNT_ID:'wrong',PATH:''},encoding:'utf8'
 });
 assert.equal(result.status,1);
 assert.match(result.stderr,/isolated WERKAR staging target/);
});
