import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,writeFileSync,rmSync,readFileSync,unlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('production refuses changed SQL, wrong D1, missing login settings and other branches before writing',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'werkar-guard-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  for(const path of ['database','worker','wrangler.management.jsonc','management.html','supplier-publication.html','project-catalog.css','js','images/project-catalog','images/brand','images/flags'])
    cpSync(path,join(cwd,path),{recursive:true});
  const db=JSON.parse(readFileSync(join(cwd,'wrangler.management.jsonc'))).d1_databases[0];
  // No network, real account, or real Wrangler process.
  writeFileSync(join(cwd,'npx'),`#!/bin/sh
case "$*" in
  *--dry-run*) exit 0 ;;
  *"d1 list --json"*) echo "$FAKE_DB" ;;
  *sqlite_master*) echo '[{"success":true,"results":[]}]' ;;
  *management_users*) echo "$FAKE_USERS" ;;
  *) echo WRITE_ATTEMPT >&2; exit 1 ;;
esac
`,{mode:0o700});
  function reject(pattern,changes={}){
    const env={PATH:cwd,WORKERS_CI_BRANCH:'management-production',GOOGLE_CLIENT_ID:'123-test.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET:'example',GOOGLE_BOOTSTRAP_ADMIN_EMAIL:'example@gmail.com',
      FAKE_DB:JSON.stringify([{uuid:db.database_id,name:db.database_name}]),...changes};
    const result=spawnSync(process.execPath,['worker/deploy-production.mjs','--deploy'],{env,cwd,encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.doesNotMatch(result.stderr,/WRITE_ATTEMPT/);
    assert.doesNotMatch(result.stderr+result.stdout,/123-test|456-other|dummy-secret/);
    assert.match(result.stderr,pattern);
  }
  const users=(total,admins)=>JSON.stringify([{success:true,results:[{total,admins}]}]);
  const check=spawnSync(process.execPath,['worker/deploy-production.mjs','--check'],{
    cwd,encoding:'utf8',env:{PATH:cwd,GOOGLE_CLIENT_SECRET:'test-hidden-value'}});
  assert.ifError(check.error);
  assert.equal(check.status,0);
  assert.match(check.stdout,/Missing build settings .*: GOOGLE_CLIENT_ID, GOOGLE_BOOTSTRAP_ADMIN_EMAIL/);
  assert.match(check.stdout,/Dry run only/);
  assert.doesNotMatch(check.stdout+check.stderr,/test-hidden-value|WRITE_ATTEMPT/);
  reject(/Pending D1 migrations/,{FAKE_USERS:users(1,1)});
  reject(/before first deployment/,{FAKE_USERS:users(0,0),GOOGLE_BOOTSTRAP_ADMIN_EMAIL:''});
  reject(/No active administrator/,{FAKE_USERS:users(1,0)});
  reject(/Invalid administrator audit/,{FAKE_USERS:'[]'});
  reject(/Wrong release branch/,{WORKERS_CI_BRANCH:'main'});
  reject(/Missing production sign-in/,{GOOGLE_CLIENT_SECRET:''});
  reject(/D1 name or UUID mismatch/,{FAKE_DB:JSON.stringify([{uuid:db.database_id,name:'staging'}])});
  reject(/D1 name or UUID mismatch/,{FAKE_DB:JSON.stringify([{uuid:'other',name:db.database_name}])});
  reject(/Invalid GOOGLE_CLIENT_ID format/,{GOOGLE_CLIENT_ID:'dummy-secret',GOOGLE_CLIENT_SECRET:'dummy-secret'});
  reject(/Invalid GOOGLE_CLIENT_SECRET format/,{GOOGLE_CLIENT_SECRET:'123-test.apps.googleusercontent.com'});
  reject(/Invalid GOOGLE_CLIENT_SECRET format/,{GOOGLE_CLIENT_SECRET:'456-other.apps.googleusercontent.com'});
  const path=join(cwd,'database/0014_purchase_release_lock.sql');
  writeFileSync(path,'-- changed');
  reject(/Unreviewed production migrations/);
  unlinkSync(path);
  reject(/Unreviewed production migrations/);
  writeFileSync(join(cwd,'database/0019_extra.sql'),'-- extra');
  reject(/Unreviewed production migrations/);
});
