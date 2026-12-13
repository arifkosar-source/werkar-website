import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,writeFileSync,rmSync,readFileSync,unlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('production refuses changed SQL, wrong D1, missing login settings and other branches before writing',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'werkar-guard-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  for(const path of ['database','worker','wrangler.management.jsonc','management.html','project-catalog.css','js','images/project-catalog','images/brand','images/flags'])
    cpSync(path,join(cwd,path),{recursive:true});
  const db=JSON.parse(readFileSync(join(cwd,'wrangler.management.jsonc'))).d1_databases[0];
  // No network, real account, or real Wrangler process.
  writeFileSync(join(cwd,'npx'),`#!/bin/sh
case "$*" in
  *--dry-run*) exit 0 ;;
  *"d1 list --json"*) echo "$FAKE_DB" ;;
  *"d1 execute"*"SELECT name FROM sqlite_master"*) echo '[{"success":true,"results":[]}]' ;;
  *) echo WRITE_ATTEMPT >&2; exit 1 ;;
esac
`,{mode:0o700});
  function reject(pattern,changes={}){
    const env={PATH:cwd,WORKERS_CI_BRANCH:'management-production',GOOGLE_CLIENT_ID:'example',
      GOOGLE_CLIENT_SECRET:'example',GOOGLE_BOOTSTRAP_ADMIN_EMAIL:'example@gmail.com',
      FAKE_DB:JSON.stringify([{uuid:db.database_id,name:db.database_name}]),...changes};
    const result=spawnSync(process.execPath,['worker/deploy-production.mjs','--deploy'],{env,cwd,encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.doesNotMatch(result.stderr,/WRITE_ATTEMPT/);
    assert.match(result.stderr,pattern);
  }
  const check=spawnSync(process.execPath,['worker/deploy-production.mjs','--check'],{
    cwd,encoding:'utf8',env:{PATH:cwd,GOOGLE_CLIENT_SECRET:'test-hidden-value'}});
  assert.equal(check.status,0);
  assert.match(check.stdout,/absent: GOOGLE_CLIENT_ID, GOOGLE_BOOTSTRAP_ADMIN_EMAIL/);
  assert.doesNotMatch(check.stdout+check.stderr,/test-hidden-value|WRITE_ATTEMPT/);
  reject(/Pending D1 migrations/);
  reject(/Wrong release branch/,{WORKERS_CI_BRANCH:'main'});
  reject(/Missing production sign-in/,{GOOGLE_CLIENT_SECRET:''});
  reject(/D1 name or UUID mismatch/,{FAKE_DB:JSON.stringify([{uuid:db.database_id,name:'staging'}])});
  reject(/D1 name or UUID mismatch/,{FAKE_DB:JSON.stringify([{uuid:'other',name:db.database_name}])});
  const path=join(cwd,'database/0014_purchase_release_lock.sql');
  writeFileSync(path,'-- changed');
  reject(/Unreviewed production migrations/);
  unlinkSync(path);
  reject(/Unreviewed production migrations/);
  writeFileSync(join(cwd,'database/0019_extra.sql'),'-- extra');
  reject(/Unreviewed production migrations/);
});
