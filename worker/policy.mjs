import countries from './countries.json' with {type:'json'};
export const brands = Object.freeze({
 peksan: {label:'Peksan', published:true, aliases:['PEKSAN','Peksan','peksan']},
 variodor:{label:'VarioDor',published:true,aliases:['VarioDor','variodor','Yıldız Entegre · VarioDor']},
 kent:{label:'Kent Kapı',published:true,aliases:['Kent Kapı','KENT KAPI','kent-kapi-urban','kent']},
 tali:{label:'Tali Doors',published:true,aliases:['TALI DOORS','Tali Doors','tali-doors','tali']},
 kleidco:{label:'Kleidco',published:true,aliases:['KLEIDCO','Kleidco','kleidco']},
 enderpen:{label:'Enderpen',published:true,aliases:['Enderpen','ENDERPEN','enderpen']},
 saray:{label:'Saray',published:true,aliases:['Saray','SARAY','saray']},
 kompen:{label:'Kompen',published:true,aliases:['Kompen','KOMPEN','kompen']},
 dortek:{label:'Dortek',published:false,aliases:['Dortek','DORTEK','dortek']}
});
const codes=new Set(countries);
const map=Object.freeze(Object.fromEntries(Object.entries(brands).flatMap(([id,v])=>v.aliases.map(a=>[a,id]))));
export const idFor = b=>Object.hasOwn(map,b)?map[b]:null;
export const validCountry = c=>typeof c==='string'&&codes.has(c);
export const defaultRule=id=>({defaultVisible:brands[id].published,exceptions:{}});
export function validatedRule(id,raw){
 if(!Object.hasOwn(brands,id)||!raw||typeof raw.defaultVisible!=='boolean'||!raw.exceptions||Array.isArray(raw.exceptions)||typeof raw.exceptions!=='object') throw Error('Invalid rule');
 const exceptions={};for(const [c,v] of Object.entries(raw.exceptions)){if(!validCountry(c)||typeof v!=='boolean'||v===raw.defaultVisible)throw Error('Invalid exception');exceptions[c]=v;}
 if(!brands[id].published&&(raw.defaultVisible||Object.values(exceptions).includes(true)))throw Error('Publication locked');
 return {defaultVisible:raw.defaultVisible,exceptions};
}
export function visible(id,rule,country){
 if(!Object.hasOwn(brands,id)||!brands[id].published)return false;
 const r=validatedRule(id,rule); const c=validCountry(country)?country:'ZZ';
 return Object.hasOwn(r.exceptions,c)?r.exceptions[c]:r.defaultVisible;
}
export function applyRule(id,previous,command){
 const r=validatedRule(id,previous);
 if(!command||typeof command.visible!=='boolean'||!['global','countries'].includes(command.scope)||!Array.isArray(command.countries)||command.countries.length>250)throw Error('Invalid command');
 if(!brands[id].published&&command.visible)throw Error('Publication locked');
 const selection=new Set(command.countries);
 if(selection.size!==command.countries.length||[...selection].some(c=>!validCountry(c)))throw Error('Invalid country');
 if(command.scope==='global'){if(selection.size)throw Error('Invalid scope');return {defaultVisible:command.visible,exceptions:{}}}
 if(!selection.size)throw Error('Select a country');
 const exceptions={...r.exceptions};
 for(const c of selection){if(command.visible===r.defaultVisible)delete exceptions[c];else exceptions[c]=command.visible;}
 return validatedRule(id,{defaultVisible:r.defaultVisible,exceptions});
}
