import test from "node:test";
import assert from "node:assert/strict";
import {usersApi} from "../worker/users-api.js";
const admin={id:"admin",status:"active",roles:["administrator"]};
const req=(body,origin="https://example.com")=>new Request("https://example.com/api/admin/users",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
test("non-admin cannot provision",async()=>assert.equal((await usersApi(req({}),{DB:{}},{status:"active",roles:["finance"]})).status,403));
test("cross-origin changes rejected",async()=>assert.equal((await usersApi(req({},"https://other.example"),{DB:{}},admin)).status,403));
test("administrator role cannot be provisioned in single-user mode",async()=>assert.equal((await usersApi(req({identity_subject:"subject",display_name:"Test",roles:["administrator"]}),{DB:{}},admin)).status,403));
test("account status changes are disabled in single-user mode",async()=>assert.equal((await usersApi(req({action:"set_status",id:"admin",status:"disabled"}),{DB:{}},admin)).status,403));

test("single-user mode blocks account provisioning and role changes",async()=>{
 const db={prepare(){throw new Error("database mutation must not run")}};
 const response=await usersApi(req({identity_subject:"another-user",display_name:"Other",roles:["finance"]}),{DB:db},admin);
 assert.equal(response.status,403);
 assert.match((await response.json()).error,/Single-user access/);
});
