import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
const config=JSON.parse(readFileSync("wrangler.jsonc","utf8"));
test("Worker routes API requests before static assets",()=>{assert.equal(config.main,"worker/index.js");assert.equal(config.assets.binding,"ASSETS");assert.ok(config.assets.run_worker_first.includes("/api/*"))});
test("D1 migration binding and contiguous migration sequence",()=>{const db=config.d1_databases.find(x=>x.binding==="DB");assert.ok(db);assert.equal(db.migrations_dir,"database");const files=readdirSync(db.migrations_dir).filter(x=>x.endsWith(".sql")).sort();assert.ok(files.length>=14);files.forEach((file,i)=>assert.equal(Number(file.split("_")[0]),i+1,file))});
test("Backend directories excluded from static assets",()=>{const lines=readFileSync(".assetsignore","utf8").split(/\r?\n/).map(x=>x.replace(/^\//,""));for(const path of ["worker/","database/","tests/",".github/","wrangler.jsonc","wrangler.staging.jsonc.example"])assert.ok(lines.includes(path),path)});
test("Public Pages workflow never publishes the private management entry point",()=>{const workflow=readFileSync(".github/workflows/static.yml","utf8");assert.match(workflow,/! -name 'management\.html'/);assert.match(workflow,/test ! -e _site\/management\.html/);assert.match(workflow,/! -name 'image-manager\.html'/)});
test("Management staging package includes all directly referenced local assets",()=>{const deploy=readFileSync("worker/deploy-staging.mjs","utf8");for(const file of ["management.js","language-picker.js","language-picker.css","canada.svg","france.svg","germany.svg","turkey.svg"])assert.ok(deploy.includes(file),file)});
