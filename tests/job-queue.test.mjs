import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { drainJobs, jobQueueApi } from "../worker/job-queue.js";

const actor = {id:"admin",status:"active",roles:["administrator"]};
const other = {id:"finance",status:"active",roles:["finance"]};
function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON");
  for (const migration of ["0002_create_projects","0003_create_suppliers_products","0008_create_access_control","0016_management_jobs"])
    sqlite.exec(readFileSync("database/"+migration+".sql","utf8"));
  sqlite.exec(`INSERT INTO management_users (id,identity_subject,display_name,status) VALUES
    ('admin','test-admin','Synthetic Admin','active'),('finance','test-finance','Synthetic Finance','active');
    INSERT INTO management_user_roles (user_id,role) VALUES ('admin','administrator'),('finance','finance');`);
  const query = (sql,args=[]) => {
    const statement=sqlite.prepare(sql);
    return {bind:(...values)=>query(sql,values),first:async()=>statement.get(...args)??null,
      all:async()=>({results:statement.all(...args)}),run:async()=>({meta:statement.run(...args)})};
  };
  const env={JOB_QUEUE_ENABLED:"true",DB:{prepare:query,async batch(statements){
    sqlite.exec("BEGIN");
    try {for(const statement of statements)await statement.run();sqlite.exec("COMMIT");}
    catch(error){sqlite.exec("ROLLBACK");throw error;}
  }}};
  return {sqlite,env};
}
const url = "https://staging.invalid/api/admin/jobs";
function post(resource,payload,key,after) {
  return new Request(url,{method:"POST",headers:{origin:"https://staging.invalid"},body:JSON.stringify({resource,payload,key,after})});
}
const project={code:"Q-TEST",name:"Synthetic",country_code:"CA",city:"Toronto, ON",project_type:"residential",base_currency:"CAD",responsible:"Synthetic"};

test("queue persists FIFO dependencies, deduplicates submissions and hides another actor's jobs",async()=>{
  const {sqlite,env}=fixture();
  const first=await jobQueueApi(post("projects",project,"project-request-0001"),env,actor);
  assert.equal(first.status,202);
  const parent=(await first.json()).sequence;
  assert.equal((await (await jobQueueApi(post("projects",project,"project-request-0001"),env,actor)).json()).sequence,parent);
  assert.equal((await jobQueueApi(post("projects",{...project,name:"Different"},"project-request-0001"),env,actor)).status,409);
  assert.equal((await jobQueueApi(post("projects",project,"finance-request-001"),env,other)).status,403);
  const child=await jobQueueApi(post("products",{sku:"Q-WIN",name:"Window",category:"Openings"},"product-request-0001",parent),env,actor);
  assert.equal(child.status,202);
  assert.deepEqual((await (await jobQueueApi(new Request(url),env,other)).json()).items,[]);
  await drainJobs(env);
  assert.deepEqual(sqlite.prepare("SELECT status FROM management_jobs ORDER BY sequence").all().map(x=>x.status),["completed","completed"]);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM projects").get().n,1);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM products").get().n,1);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM management_jobs WHERE payload IS NOT NULL").get().n,0);
  await drainJobs(env);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM projects").get().n,1);
});

test("a transient rate failure retries independently and revoked roles prevent writes",async t=>{
  const {sqlite,env}=fixture();
  t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:503}));
  assert.equal((await jobQueueApi(post("fx_lookup",{base:"USD",quote:"CAD"},"fx-rate-request-001"),env,actor)).status,202);
  assert.equal((await jobQueueApi(post("projects",project,"project-request-0001"),env,actor)).status,202);
  await drainJobs(env);
  assert.deepEqual(sqlite.prepare("SELECT status FROM management_jobs ORDER BY sequence").all().map(x=>x.status),["retrying","completed"]);
  assert.equal((await jobQueueApi(post("projects",{...project,code:"Q-REVOKED"},"project-request-0002"),env,actor)).status,202);
  sqlite.exec("DELETE FROM management_user_roles WHERE user_id='admin'");
  await drainJobs(env);
  assert.equal(sqlite.prepare("SELECT message FROM management_jobs ORDER BY sequence DESC LIMIT 1").get().message,"Permission revoked");
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM projects").get().n,1);
});

test("rate lookup queue rejects non-string currencies and identical pairs before writing",async t=>{
  const {sqlite,env}=fixture();
  t.after(()=>sqlite.close());
  for(const payload of [{base:["CAD"],quote:"USD"},{base:"USD",quote:["CAD"]},{base:"CAD",quote:"CAD"}]){
    assert.equal((await jobQueueApi(post("fx_lookup",payload,"fx-invalid-request-001"),env,actor)).status,400);
  }
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM management_jobs").get().n,0);
});
