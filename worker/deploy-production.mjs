import {checkDatabase,ensureReady} from './schema-audit.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from "node:crypto";
import {readdirSync,lstatSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {packagePanel} from './panel-assets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const file=join(root,'wrangler.management.jsonc');
const config=JSON.parse(readFileSync(file,'utf8'));
const name='werkar-management-production',id='e550da6b-9ca0-4cad-9282-774fcc4ac681';
const db=config.d1_databases[0];
if(config.name!==name||config.account_id!=='4cfcb6208ec8c397fa05aed5765dbe72'||
   config.main!=='worker/production.js'||config.d1_databases.length!==1||
   db.binding!=='DB'||db.database_id!==id||db.database_name!==name||db.migrations_dir!=='database'||
   config.vars.AUTH_PROVIDER!=='google'||config.assets.run_worker_first!==true||
   config.vars.GOOGLE_REDIRECT_URI!=='https://'+name+'.arifkosar.workers.dev/auth/google/callback'||
   config.routes||config.route||config.preview_urls!==false)throw Error('Wrong management deployment target');
const [mode,...extra]=process.argv.slice(2);
if(extra.length||!['--check','--deploy','--verify-db'].includes(mode))throw Error('Use --check, --verify-db or --deploy');
// Only reviewed SQL may reach the production D1 migration command.
const sqlDir=join(root,'database');
const manifest=readdirSync(sqlDir).sort().map(name=>{
  const path=join(sqlDir,name);
  if(!/^\d{4}_[a-z0-9_]+\.sql$/.test(name)||!lstatSync(path).isFile())throw Error('Unexpected migration file');
  return createHash('sha256').update(readFileSync(path)).digest('hex')+'  database/'+name;
}).join('\n');
if(!manifest||manifest!==readFileSync(join(root,'worker/production-migrations.sha256'),'utf8').trim())
  throw Error('Unreviewed production migrations');
const temp=mkdtempSync(join(tmpdir(),'werkar-prod-'));
const env={...process.env,WRANGLER_SEND_METRICS:'false',CLOUDFLARE_ACCOUNT_ID:config.account_id};
const secrets={};
for(const key of ['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GOOGLE_BOOTSTRAP_ADMIN_EMAIL']){
  secrets[key]=env[key]?.trim();delete env[key];
}
function run(args,capture=false){
 return execFileSync('npx',['--yes','wrangler@4.173.1','--config',file,...args],
   {cwd:root,env,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:['ignore','inherit','inherit']});
}
try{
 const assets=join(temp,'assets');
 packagePanel(root,assets);
 const deploy=['deploy','--assets',assets];
 if(mode!=='--verify-db')run([...deploy,'--dry-run','--outdir',join(temp,'bundle')]);
 if(mode==='--check'){
   const missing=Object.keys(secrets).filter(key=>!secrets[key]);
   console.log('Missing build settings (bootstrap only for first login):',missing.join(', ')||'none');
   console.log('Dry run only. No Worker published.');
 }
 if(mode!=='--check'){
   const info=JSON.parse(run(['d1','list','--json'],true)).find(row=>row.uuid===id);
   if(info?.name!==name)throw Error('D1 name or UUID mismatch');
   console.log('Production D1 identity verified');
   if(mode==='--verify-db')checkDatabase(sqlDir,name,run);
 }
 if(mode==='--deploy'){
   if(!secrets.GOOGLE_CLIENT_ID||!secrets.GOOGLE_CLIENT_SECRET||secrets.GOOGLE_BOOTSTRAP_ADMIN_EMAIL&&!/^[^@\s]+@gmail\.com$/i.test(secrets.GOOGLE_BOOTSTRAP_ADMIN_EMAIL))throw Error('Missing production sign-in settings');
   const {GOOGLE_CLIENT_ID:idValue,GOOGLE_CLIENT_SECRET:secretValue}=secrets;
   if(!/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(idValue))
     throw Error('Invalid GOOGLE_CLIENT_ID format');
   if(secretValue===idValue||/\.apps\.googleusercontent\.com$/i.test(secretValue)||/\s/.test(secretValue))
     throw Error('Invalid GOOGLE_CLIENT_SECRET format');
   if(!secrets.GOOGLE_BOOTSTRAP_ADMIN_EMAIL)delete secrets.GOOGLE_BOOTSTRAP_ADMIN_EMAIL;
   const branch=process.env.WORKERS_CI_BRANCH||execFileSync('git',['branch','--show-current'],{cwd:root,encoding:'utf8'}).trim();
   if(branch!=='management-production')throw Error('Wrong release branch');
   const sql="SELECT COUNT(*) AS total, COUNT(CASE WHEN status='active' AND EXISTS (SELECT 1 FROM management_user_roles WHERE user_id=management_users.id AND role='administrator') THEN 1 END) AS admins FROM management_users";
   const result=JSON.parse(run(['d1','execute',name,'--remote','--json','--command',sql],true));
   const row=result?.[0]?.results?.[0];
   if(result?.length!==1||!result[0].success||!Number.isSafeInteger(row?.total)||!Number.isSafeInteger(row?.admins)||row.total<0||row.admins<0||row.admins>row.total)throw Error('Invalid administrator audit');
   if(!row.total&&!secrets.GOOGLE_BOOTSTRAP_ADMIN_EMAIL)throw Error('Set GOOGLE_BOOTSTRAP_ADMIN_EMAIL before first deployment');
   if(row.total&&!row.admins)throw Error('No active administrator. Restore access before deployment.');
   const path=join(temp,'secrets.json');
   writeFileSync(path,JSON.stringify(secrets),{mode:0o600});
   ensureReady(sqlDir,name,run);
   run([...deploy,'--secrets-file',path]);
 }
}finally{rmSync(temp,{recursive:true,force:true})}
