const {Miniflare,convertV4MiniflareOptions}=require('miniflare'),{buildSync}=require('esbuild'),fs=require('node:fs'),assert=require('node:assert/strict'), crypto=require('node:crypto');
const bundle=path=>buildSync({entryPoints:[path],bundle:true,format:'esm',external:['cloudflare:workers'],write:false}).outputFiles[0].text;
const conf={modules:true,compatibilityDate:'2026-10-18'};
const mf=new Miniflare(convertV4MiniflareOptions({workers:[
 {...conf,name:'panel',script:bundle('worker/production.js'),bindings:{AUTH_PROVIDER:'google',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',GOOGLE_REDIRECT_URI:'https://panel.test/auth/google/callback'},d1Databases:{DB:'panel'},serviceBindings:{WEB_ENQUIRIES:{name:'werkar-website',entrypoint:'InquiryReader'}}},
 {...conf,name:'werkar-website',routes:['site.test/*'],script:bundle('../werkar-website/worker/website.js'),d1Databases:{DB:'site'}}
]}));
async function migrate(db,path){
 for(const sql of fs.readFileSync(path,'utf8').split(/;(?!\s*END;)/).filter(x=>x.trim()))await db.prepare(sql).run();
}
(async()=>{
 const db=await mf.getD1Database('DB','panel'), site=await mf.getD1Database('DB','werkar-website');
 await migrate(site,'../werkar-website/database/0001_create_inquiries.sql');
 for(const f of ['0008_create_access_control.sql','0015_google_management_sessions.sql'])await migrate(db,'database/'+f);
 const website=await mf.getWorker('werkar-website');
 const resp=await mf.dispatchFetch('https://site.test/api/inquiries',{method:'POST',headers:{origin:'https://site.test','content-type':'application/json'},body:JSON.stringify({name:'Test',email:'test@example.org',category:'Doors',message:'PKS 002 / Highline Classic'})});
 assert.equal(resp.status,201);
 const receipt=await resp.json();
 const token='x'.repeat(43);
 await db.prepare("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES('1','local','Local','active')").run();
 await db.prepare("INSERT INTO management_user_roles VALUES('1','administrator')").run();
 await db.prepare("INSERT INTO management_google_sessions VALUES(?,?,?)").bind(crypto.createHash('sha256').update(token).digest('base64url'),'1',Math.floor(Date.now()/1000)+300).run();
 const get=()=>mf.dispatchFetch('https://panel.test/api/admin/web-enquiries',{headers:{cookie:'__Host-werkar-session='+token}});
 const result=await get();assert.equal(result.status,200);
 const {items}=await result.json();assert.equal(items[0].id,receipt.id);assert.equal(items[0].details,'PKS 002 / Highline Classic');
 await db.prepare("UPDATE management_user_roles SET role='auditor'").run();
 assert.equal((await get()).status,403);
 console.log('OK local website POST -> D1 -> named RPC -> admin GET, auditor denied')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>mf.dispose());
