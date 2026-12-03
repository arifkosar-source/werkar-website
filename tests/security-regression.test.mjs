import test from "node:test";
import assert from "node:assert/strict";
import {permits} from "../worker/access-policy.js";
const user=(role,status="active")=>({roles:[role],status});
test("disabled and unknown users cannot access management",()=>{for(const u of [null,user("administrator","disabled"),user("unknown")])for(const m of ["GET","POST"])assert.equal(permits(u,"projects",m),false)});
test("purchase issuance remains locked for every role",()=>{for(const role of ["administrator","procurement","finance","logistics","project_manager","auditor"])assert.equal(permits(user(role),"purchase_orders","POST"),false)});
test("logistics cannot read financial cost records",()=>{for(const r of ["cost_entries","cost_report","fx_rates","quotation_costs"])assert.equal(permits(user("logistics"),r,"GET"),false)});
test("auditor cannot mutate operational records",()=>{for(const r of ["projects","quotations","shipments","cost_entries","fx_rates"])assert.equal(permits(user("auditor"),r,"POST"),false)});
test("unknown resources and methods denied even to administrators",()=>{assert.equal(permits(user("administrator"),"unknown","GET"),false);assert.equal(permits(user("administrator"),"projects","DELETE"),false)});
