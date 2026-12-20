import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

// Compare migration filenames, including pre-integration aliases, with actual objects.
export function audit(directory,objects,history){
 const names=new Set(objects.map(row=>row.name));
 const typedNames=new Set(objects.map(({name,type})=>type+":"+name));
 const files=readdirSync(directory).filter(n=>n.endsWith('.sql')).sort();
 const applied=new Set(history.map(row=>row.name));
 const conflicts=[],pending=[];
 for(const name of applied)if(!files.includes(name))conflicts.push('unknown migration: '+name);
 if(history.some((row,index)=>row.name!==files[index]))conflicts.push("Migration history contains gaps, duplicates or out-of-order steps");
 for(const file of files){
   const sql=readFileSync(join(directory,file),'utf8');
   const expected=[...sql.matchAll(/^\s*CREATE\s+(?:UNIQUE\s+)?(TABLE|TRIGGER|INDEX|VIEW)\s+(?:IF NOT EXISTS\s+)?(\w+)/gim)];
   const present=expected.map(([, , name])=>name).filter(name=>names.has(name));
   if(applied.has(file)){
     for(const [,type,name] of expected){
       if(!names.has(name))conflicts.push(file+' missing '+name);
       else if(!typedNames.has(type.toLowerCase()+":"+name))conflicts.push(file+' expected '+type.toLowerCase()+' '+name);
     }
   }else{
     pending.push(file);
     if(present.length)conflicts.push(file+' already has '+present.join(', '));
   }
 }
 return {pending,conflicts};
}

export function inspectRemote(directory,query){
 const objects=query("SELECT name,type FROM sqlite_master WHERE type IN ('table','trigger','index','view')");
 const hasLedger=objects.some(r=>r.name==='d1_migrations'&&r.type==='table');
 if(!hasLedger&&objects.some(r=>r.name==='d1_migrations'))throw Error('D1 migration ledger is not a table');
 const history=hasLedger?query('SELECT name FROM d1_migrations ORDER BY id'):[];
 if(namesColumnMismatch(objects,history,query))throw Error('D1 variant column and migration history disagree');
 const report=audit(directory,objects,history);
 if(report.conflicts.length)throw Error('D1 history mismatch: '+report.conflicts.join('; '));
 return report.pending;
}

export function checkDatabase(directory,name,run){
 const pending=inspectRemote(directory,sql=>{
   const result=JSON.parse(run(['d1','execute',name,'--remote','--json','--command',sql],true));
   if(result.length!==1||!result[0].success||!Array.isArray(result[0].results))throw Error('Invalid D1 audit response');
   return result[0].results;
 });
 console.log('Pending D1 migrations:',pending.length?pending.join(', '):'none');
 return pending;
}
export function ensureReady(directory,name,run){
 if(checkDatabase(directory,name,run).length)throw Error('Pending D1 migrations. Verify backup and apply reviewed changes separately before publishing.');
}

function namesColumnMismatch(objects,history,query){
 const applied=history.some(r=>r.name==='0022_quotation_variant.sql');
 const present=objects.some(r=>r.name==='quotation_lines'&&r.type==='table')&&query("SELECT name FROM pragma_table_info('quotation_lines')").some(r=>r.name==='variant_id');
 return applied!==present;
}
