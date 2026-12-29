import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
export function classifyReviewedSource(root,entry){
 if(!entry||entry.status!=='clear'||!entry.dependencies||Object.keys(entry.dependencies).length===0)return entry?.status==='priced'?'priced':'unknown';
 for(const [p,hash] of Object.entries(entry.dependencies)){
  const target=resolve(root,p);const rel=relative(root,target);
  if(!/^catalogs\//.test(p)||rel.startsWith('..')||!existsSync(target)||!/^[a-f0-9]{64}$/.test(hash))return 'unknown';
  if(createHash('sha256').update(readFileSync(target)).digest('hex')!==hash)return 'unknown';
 }
 return 'clear';
}
export function priceEvidence(text){
 const amount=/(?:[₺€£$]\s*\d|\d[\d., ]{0,15}\s*(?:[₺€£$]|\b(?:TL|TRY|CAD|USD|EUR|GBP|CHF)\b)|\b(?:TL|TRY|CAD|USD|EUR|GBP|CHF)\b\s*\d|\b(?:price|fiyat|preis|prix)\b[^\n]{0,40}\d)/i;
 if(amount.test(text))return 'priced';
 if(/\b(?:price|fiyat|preis|prix)\b/i.test(text)||text.trim().length<12)return 'unknown';
 return 'clear';
}
export function scanLocalImage(root,p,run=spawnSync){
 if(!/^catalogs\/[A-Za-z0-9_.\/-]+\.(?:jpg|jpeg|png|webp)$/i.test(p)||p.includes('..'))return 'unknown';
 const target=resolve(root,p);
 if(!existsSync(target))return 'unknown';
 // New and changed images only: OCR price-like evidence is conservative. Fail closed on errors.
 const proc=run('tesseract',[target,'stdout','-l','eng','--psm','11'],{encoding:'utf8',timeout:30000,maxBuffer:1024*1024,env:{...process.env,OMP_THREAD_LIMIT:'1'}});
 return proc.status===0&&typeof proc.stdout==='string'?priceEvidence(proc.stdout):'unknown';
}
export function collectSources(root){
 const ctx=vm.createContext({window:{}});
 for(const f of ['catalogue-cards.js','catalogue-variodor-models.js','kent-urban-coded.js','showroom-models.js'])vm.runInContext(readFileSync(join(root,'js',f),'utf8'),ctx,{timeout:3000});
 const sources=new Map();for(const row of ctx.window.werkarShowroomModels?.doorModels||[]){
  if(row.technicalDoor||row.prospect)continue;
  for(const v of [row,...(row.codedVariants||[]),...(row.surfaceVariants||[]),...(row.colourVariants||[])])for(const field of ['source','reader']){
   if(typeof v[field]==='string')sources.set(v[field],row.brand);
  }
 }return sources;
}
export function compilePolicy(root,output,review,options={}){
 const entries=review.entries||{},cleared=[],unknown=[],priced=[],alerts=[];
 for(const [p,e] of Object.entries(entries)){
  if(!/^catalogs\/[A-Za-z0-9_.\/-]+$/.test(p)||p.includes('..'))continue;
  const decision=classifyReviewedSource(root,e);
  (decision==='clear'?cleared:decision==='priced'?priced:unknown).push(p);
 }
 if(options.auto){
  for(const [p,brand] of collectSources(root)){
   if(cleared.includes(p)||priced.includes(p))continue;
   const decision=scanLocalImage(root,p,options.run||spawnSync);
   if(decision==='clear'){cleared.push(p);const i=unknown.indexOf(p);if(i>=0)unknown.splice(i,1);}
   else if(decision==='priced'){priced.push(p);const i=unknown.indexOf(p);if(i>=0)unknown.splice(i,1);}
  }
  for(const [p,brand] of collectSources(root)){
   if(priced.includes(p))alerts.push({id:createHash('sha256').update(p).digest('hex').slice(0,20),brand:String(brand).slice(0,50),status:'priced'});
  }
 }
 if(options.auto)writeFileSync(join(output,'js/catalogue-source-price-status.json'),JSON.stringify({version:1,alerts})+'\n');
 // A changed or new source fails closed, independently of the product/card.
 // Publish only exact approved path names, no sale prices or external source URLs.
 const json=JSON.stringify(cleared.sort());
 const contents="'use strict';\n(()=>{const permitted=new Set("+json+");window.WKCatalogueSource=Object.freeze({link(input,base){if(typeof input!=='string')return '';try{const u=new URL(input,base),root=new URL('.',base),prefix=root.pathname;if(u.origin!==root.origin||!u.pathname.startsWith(prefix)||u.username||u.password)return '';const path=u.pathname.slice(prefix.length);if(!permitted.has(path))return '';return u.href;}catch{return '';}}});})();\n";
 writeFileSync(join(output,'js/catalogue-source-policy.js'),contents);return {cleared:cleared.length,unknown,priced};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){const root=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'.'),review=JSON.parse(readFileSync(join(root,'docs/catalogue-source-price-review.json'),'utf8'));console.log('Catalogue source decisions:',JSON.stringify(compilePolicy(root,out,review,{auto:process.argv.includes('--auto')})));}
