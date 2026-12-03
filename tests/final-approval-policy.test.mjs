import test from "node:test";
import assert from "node:assert/strict";
import {finalApprovalEligibility as check} from "../worker/final-approval-policy.js";
const admin={id:"admin",status:"active",roles:["administrator"]},records={recordChecksPassed:true},reviews={currentReviewsPassed:true};
test("independent administrator eligible but release locked",()=>assert.deepEqual(check(admin,records,reviews,["tech","fin"],[]),{eligible:true,issues:[],approvalEnabled:false}));
test("reviewer cannot approve",()=>assert.equal(check({...admin,id:"tech"},records,reviews,["tech","fin"],[]).eligible,false));
test("prior reviewer cannot approve",()=>assert.equal(check(admin,records,reviews,["tech","fin"],["admin"]).eligible,false));
test("missing reviews block approval",()=>assert.equal(check(admin,records,{},["tech","fin"],[]).eligible,false));
test("non-admin blocked",()=>assert.equal(check({...admin,roles:["finance"]},records,reviews,["tech","fin"],[]).eligible,false));
