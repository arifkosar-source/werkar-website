/* Local QR payload interpretation; data only, never navigate or fetch. */
(function(root){
'use strict';
const fields=['company','first_name','last_name','title','email','phone','mobile','fax','website'];
const caps={company:200,first_name:100,last_name:100,title:160,email:254,phone:60,mobile:60,fax:60,website:400};
const unsafe=/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
function safeUrl(value){
 if(typeof value!=='string'||value.length>400||unsafe.test(value)||/\s|\\/.test(value)||!/^https:\/\//i.test(value))return '';
 try{const u=new URL(value);if([...u.searchParams.keys()].some(k=>/^(?:password|passwd|secret|access_token|token|api[_-]?key|signature|sig|credential|auth)$/i.test(k)))return '';if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.hostname.endsWith('.')||u.hostname.startsWith('[')||/^(?:\d+\.){3}\d+$/.test(u.hostname)||/\.(?:localhost|local|internal)$/i.test(u.hostname))return '';return u.href}catch{return ''}
}
function validated(key,value){
 if(typeof value!=='string'||!value.trim()||value.length>caps[key]||unsafe.test(value))return '';
 if(key==='website')return safeUrl(value);
 if(key==='email'&&!/^[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}$/.test(value))return '';
 if(['phone','mobile','fax'].includes(key)&&(!/^[+0-9 ().-]+$/.test(value)||value.replace(/\D/g,'').length<7||value.replace(/\D/g,'').length>15))return '';
 if(!['email','website','phone','mobile','fax'].includes(key)&&/[<>]/.test(value))return '';
 return value.trim();
}
function split(value,separator){const parts=[''];for(let i=0;i<value.length;i++){const ch=value[i];if(ch==='\\'&&i+1<value.length){parts[parts.length-1]+=ch+value[++i];continue}if(ch===separator)parts.push('');else parts[parts.length-1]+=ch}return parts}
const unesc=s=>s.replace(/\\([,;:\\])/g,'$1');
function parseMecard(raw){
 if(!/^MECARD:/i.test(raw)||!raw.endsWith(';;'))throw Error('mecard');
 const parts=split(raw.slice(7,-2),';'),r={warnings:[]};
 function put(k,v){if(r[k]&&r[k]!==v){r.warnings.push('multiple-'+k);return}r[k]=v}
 for(const part of parts){
  const at=part.indexOf(':');if(at<1){r.warnings.push('malformed');continue}const key=part.slice(0,at).toUpperCase(),value=part.slice(at+1);
  if(key==='N'){const names=split(value,',').map(unesc);if(names.length===2){put('last_name',names[0]);put('first_name',names[1])}else r.warnings.push('unstructured-name');continue}
  const mapping={ORG:'company',TITLE:'title',EMAIL:'email',TEL:'phone',URL:'website'};
  if(mapping[key])put(mapping[key],unesc(value));else r.warnings.push('unsupported-field');
 }
 return r;
}
function parse(raw,formats=root.werkarContactFormats){
 if(typeof raw!=='string'||!raw.trim()||raw.length>8192||raw.includes('\0'))return {type:'unsupported',fields:{},warnings:['invalid']};
 const value=raw.trim();
 const r={type:'unsupported',fields:{},warnings:[],raw:value};
 if(/^BEGIN:VCARD(?:\r?\n)/i.test(value)||/^MECARD:/i.test(value)){
  r.type=/^MECARD:/i.test(value)?'mecard':'vcard';
  let card;
  try{if(r.type==='mecard')card=parseMecard(value);else{const cards=formats.parseVCard(value);if(cards.length!==1)throw Error('multiple');card=cards[0]}}catch{r.type='unsupported';r.warnings.push('malformed');return r}
  r.warnings.push(...card.warnings);
  for(const key of fields){
   if(!card[key])continue;
   if(card.warnings.includes('multiple-'+key)||(['phone','mobile','fax'].includes(key)&&card.warnings.includes('review-phone-label')))continue;
   const candidate=validated(key,card[key]);if(candidate)r.fields[key]=candidate;else r.warnings.push('unsafe-'+key);
  }
  return r;
 }
 const catalog=/^WERKAR-CATALOG:([a-z0-9][a-z0-9._/-]{0,119})$/i.exec(value);
 if(catalog&&!catalog[1].split('/').includes('..')){r.type='catalog';r.reference=catalog[1];return r}
 const link=safeUrl(value);if(link){r.type='https';r.reference=link;return r}
 r.warnings.push('unsupported');return r;
}
function changes(result,current){
 const proposed={},conflicts={};
 const same=(a,b)=>String(a).trim().normalize('NFKC').toLocaleLowerCase('tr')===String(b).trim().normalize('NFKC').toLocaleLowerCase('tr');
 for(const key of fields){const v=result.fields[key];if(!v)continue;if(!current[key])proposed[key]=v;else if(!same(current[key],v))conflicts[key]=v;}
 const identityConflict=['company','first_name','last_name'].some(k=>Object.hasOwn(conflicts,k));
 return {proposed:identityConflict?{}:proposed,conflicts,identityConflict};
}
const api={safeUrl,parse,changes,fields};if(typeof module==='object'&&module.exports)module.exports=api;else root.werkarCardQr=api;
})(typeof window==='undefined'?globalThis:window);
