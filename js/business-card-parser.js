/* Candidate extraction only. No OCR text or business card image leaves this browser. */
(function(root){
const fold=s=>String(s||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
const collapse=s=>fold(s).replace(/[^a-z0-9]+/g,' ').trim();
const sectors=[
 ['windows_doors',/\b(aluminyum|aluminium|aluminum|pvc|upvc|fenestration|window[s]?|door[s]?|pencere|dograma|kapi|turen|fenster|portes|fenetres)\b/],
 ['glass',/\b(cam|glazing|glass|vitrage|verre|glas)\b/],
 ['hardware',/\b(hardware|donanim|kilit|lock[s]?|hinge[s]?|mentese|beschlage|quincaillerie)\b/],
 ['construction',/\b(insaat|construction|contractor|building materials|yapi malzemeleri|bauunternehmen|baustoffe|materiaux de construction)\b/],
 ['logistics',/\b(logistics|lojistik|nakliye|shipping|transport|logistik|logistique|freight)\b/],
 ['food',/\b(gida|food|lebensmittel|alimentaire|grossmarket)\b/],
 ['retail',/\b(perakende|retail|wholesale|toptan|einzelhandel|grosshandel|commerce de detail)\b/],
 ['services',/\b(danismanlik|consulting|consultant|beratung|conseil|muhendislik|engineering|ingenierie)\b/]
];
// Stable title categories. Exact multilingual aliases only, never infer seniority from a fragment.
const titles={
 chair:['Chair / Chairperson','Yönetim kurulu başkanı','Verwaltungsratsvorsitz','Présidence du conseil'],
 president:['President','Başkan','Präsident/in','Président/e'],
 founder:['Founder / owner','Kurucu / işletme sahibi','Gründer/in / Inhaber/in','Fondateur / propriétaire'],
 ceo:['Chief executive officer (CEO)','İcra kurulu başkanı (CEO)','CEO','Direction générale (CEO)'],
 general_manager:['General manager','Genel müdür','Geschäftsführung','Direction générale'],
 deputy_general_manager:['Deputy general manager','Genel müdür yardımcısı','Stellvertretende Geschäftsführung','Direction générale adjointe'],
 director:['Director','Direktör','Direktor/in','Directeur / directrice'],
 sales_director:['Sales director','Satış direktörü','Vertriebsdirektion','Direction commerciale'],
 sales_manager:['Sales manager','Satış müdürü','Vertriebsleitung','Responsable des ventes'],
 export_sales_director:['Export sales director','İhracat satış direktörü','Exportvertriebsdirektion','Direction des ventes export'],
 export_sales_manager:['Export sales manager','İhracat satış müdürü','Exportvertriebsleitung','Responsable ventes export'],
 export_director:['Export director','İhracat direktörü','Exportdirektion','Direction export'],
 export_manager:['Export manager','İhracat müdürü','Exportleitung','Responsable export'],
 purchasing:['Purchasing / procurement','Satın alma / tedarik','Einkauf / Beschaffung','Achats / approvisionnement'],
 technical:['Technical department','Teknik birim','Technik','Service technique'],
 production:['Production','Üretim','Produktion','Production'],
 business_manager:['Business manager','İşletme müdürü','Betriebsleiter/in','Responsable d’exploitation'],
 store_manager:['Store manager','Mağaza müdürü','Filialleitung','Responsable de magasin'],
 operations:['Operations','Operasyon','Betrieb','Opérations'],
 project_manager:['Project manager','Proje müdürü / yöneticisi','Projektleitung','Responsable de projet'],
 finance:['Finance / accounting','Finans / muhasebe','Finanzen / Buchhaltung','Finance / comptabilité'],
 marketing:['Marketing','Pazarlama','Marketing','Marketing'],
 business_development:['Business development','İş geliştirme','Geschäftsentwicklung','Développement commercial'],
 sales_representative:['Sales representative','Satış temsilcisi','Vertriebsmitarbeiter/in','Commercial/e'],
 engineer_architect:['Engineer / architect','Mühendis / mimar','Ingenieur/in / Architekt/in','Ingénieur/e / architecte'],
 customer_service:['Customer service','Müşteri hizmetleri','Kundenservice','Service client'],
 other:['Other','Diğer','Sonstige','Autre']
};
const titleAliases={
 chair:['chairman','chairwoman','chairperson','chair','yönetim kurulu başkanı','vorstandsvorsitzender','präsident des verwaltungsrats','président du conseil'],
 president:['president','başkan','präsident','président'],
 founder:['owner','founder','co-founder','kurucu','işletme sahibi','firma sahibi','inhaber','gründer','fondateur','propriétaire'],
 ceo:['ceo','chief executive officer','icra kurulu başkanı'],
 general_manager:['general manager','genel müdür','geschäftsführer','geschäftsführerin','directeur général','directrice générale'],
 deputy_general_manager:['deputy general manager','general manager deputy','genel müdür yardımcısı','stellvertretender geschäftsführer','directeur général adjoint','directrice générale adjointe'],
 director:['director','direktör','direktor','directeur','directrice'],
 sales_director:['sales director','director of sales','satış direktörü','vertriebsdirektor','directeur commercial'],
 sales_manager:['sales manager','satış müdürü','satış yöneticisi','vertriebsleiter','responsable des ventes'],
 export_sales_director:['export sales director','director of export sales','ihracat satış direktörü','exportvertriebsdirektor','directeur des ventes export'],
 export_sales_manager:['export sales manager','ihracat satış müdürü','ihracat satış yöneticisi','exportvertriebsleiter','responsable ventes export'],
 export_director:['export director','director of export','ihracat direktörü','exportdirektor','directeur export'],
 export_manager:['export manager','ihracat müdürü','ihracat yöneticisi','exportleiter','responsable export'],
 purchasing:['purchasing','procurement','purchasing manager','procurement manager','satın alma','satın alma müdürü','einkauf','einkaufsleiter','achats','responsable achats'],
 technical:['technical department','technical manager','teknik müdür','teknik birim','technische abteilung','service technique'],
 production:['production','production manager','üretim müdürü','üretim','produktion','produktionsleiter','responsable production'],
 business_manager:['business manager','işletme müdürü','işletme yöneticisi','betriebsleiter','betriebsleiterin','responsable d’exploitation','responsable d exploitation','responsable d’établissement','responsable d etablissement'],
 store_manager:['store manager','mağaza müdürü','mağaza yöneticisi','filialleiter','filialleiterin','responsable de magasin'],
 operations:['operations','operations manager','operasyon müdürü','operasyon','betrieb','responsable opérations'],
 project_manager:['project manager','proje müdürü','proje yöneticisi','projektleiter','projektmanager','chef de projet','responsable de projet'],
 finance:['finance','accounting','finance manager','finans müdürü','muhasebe','finans','finanzen','buchhaltung','comptabilité'],
 marketing:['marketing','marketing manager','pazarlama','pazarlama müdürü','responsable marketing'],
 business_development:['business development','business development manager','iş geliştirme','iş geliştirme müdürü','geschäftsentwicklung','développement commercial'],
 sales_representative:['sales representative','sales rep','satış temsilcisi','vertriebsmitarbeiter','commercial'],
 engineer_architect:['engineer','architect','mühendis','mimar','ingenieur','architekt','ingénieur','architecte'],
 customer_service:['customer service','müşteri hizmetleri','kundenservice','service client']
};
function suggestTitle(raw){const v=collapse(raw);if(!v)return '';const found=Object.keys(titleAliases).filter(k=>titleAliases[k].some(a=>collapse(a)===v));return found.length===1?found[0]:''}
function titleLabels(lang){const index={en:0,tr:1,de:2,fr:3}[lang]??0;return Object.fromEntries(Object.entries(titles).map(([k,v])=>[k,v[index]]))}
const titlePattern=/\b(mudur|muduru|mudurlugu|yonetici|yoneticisi|manager|director|direktor|sorumlu|representative|temsilci|head|ceo|owner|kurucu|founder|sales|export|ihracat|satis|pazarlama|marketing|engineer|muhendis|ingenieur|vertrieb|commercial|responsable|directeur|gerant|geschäftsführer)\b/i;
const companyPattern=/\b(ltd|limited|inc|corp|corporation|llc|gmbh|ag|sarl|sas|a\s?s|sti|sanayi|ticaret|company|group|holding|co\.?|ltee)\b/i;
function classify(text){
 const f=collapse(text);const matches=sectors.map(([key,pattern])=>[key,f.match(pattern)]).filter(x=>x[1]);return matches.length===1?{sector:matches[0][0],sectorEvidence:matches[0][1][0]}:{sector:'',sectorEvidence:matches.length?'multiple':''};
}
// Assign only exact, uniquely corroborated addresses. Never construct an address.
// Matching punctuation/diacritics only changes comparison, not the recorded OCR value.
function assignEmails(data,{confidence}={}){
 const candidates=[...new Set((data.emailCandidates||[]).filter(e=>typeof e==='string'))];
 const clean=s=>fold(s).replace(/[^a-z0-9]/g,'');
 const first=clean(data.first_name),last=clean(data.last_name);
 const result={email:'',company_email:'',emailCandidates:candidates};
 if(typeof confidence==='number'&&(!Number.isFinite(confidence)||confidence<65))return result;
 const names=new Set(first.length>=2&&last.length>=2?[first+last,last+first,first[0]+last,first+last[0]]:[]);
 const parts=e=>{const at=e.lastIndexOf('@');return [e.slice(0,at),e.slice(at+1).toLowerCase()]};
 const matches=candidates.filter(e=>names.has(clean(parts(e)[0]))&&/^[a-z0-9._-]+$/i.test(parts(e)[0]));
 if(matches.length===1)result.email=matches[0];
 const website=String(data.website||'').match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9.-]+)(?:[/:?#]|$)/i)?.[1]?.toLowerCase();
 const generic=new Set(['info','contact','kontakt','office','sales','satis','export','ihracat','service','support','destek','reception','iletisim','accueil','sekretariat','zentrale','vertrieb','isletme']);
 const label=clean(String(data.company||'').split(/\s+/)[0]);
 const companyMatches=candidates.filter(e=>{const [local,host]=parts(e),alias=clean(local);const publicProvider=/^(?:gmail|hotmail|outlook|live|yahoo|icloud|protonmail|aol|msn|gmx|mail)\./i.test(host);const domainEvidence=(result.email&&!publicProvider&&parts(result.email)[1]===host)||(website&&website===host);return e!==result.email&&domainEvidence&&(generic.has(alias)||(result.email&&parts(result.email)[1]===host&&!publicProvider&&/^[a-z]+[0-9]{1,6}$/.test(alias)&&generic.has(alias.replace(/[0-9]+$/,'')))||(label.length>=4&&alias===label))});
 if(companyMatches.length===1)result.company_email=companyMatches[0];
 return result;
}
function scan(raw,{confidence}={}){
 const text=String(raw||'').slice(0,15000),lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const emails=[...new Set((text.match(/[a-z0-9.!#$%&'*+/=^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)||[]).map(l=>l.toLowerCase()))];
 const phoneLines=lines.flatMap((line,i)=>{
  const match=[...line.matchAll(/(?:\+?\d[\d ().-]{6,}\d)/g)];
  return match.filter(m=>!/[-+]/.test(line[m.index-1]||'')&&m[0].replace(/\D/g,'').length>=7&&m[0].replace(/\D/g,'').length<=15).map(m=>{
   const prefix=line.slice(0,m.index);
   const preceding=fold(prefix),previous=fold(lines[i-1]||'');
   function label(pattern,short){return pattern.test(preceding)||short.test(preceding)||(!prefix.trim()&&(pattern.test(previous)&&!/\d/.test(previous)||short.test(previous)&&!/\d/.test(previous)))}
   const fax=label(/(?:^|\s)(?:fax|faks|telefax)\s*[:. –-]*$/i,/(?:^|\s)f\s*[:.]\s*$/i);
   const mobile=label(/(?:^|\s)(?:mobile|mob|cell|gsm|cep|handy|portable|tel portable|mobil)\s*[:. –-]*$/i,/(?:^|\s)m\s*[:.]\s*$/i);
   const office=label(/(?:^|\s)(?:phone|telefon|tel|office|bureau|central|zentrale|telefonzentrale)\s*[:. –-]*$/i,/(?:^|\s)t\s*[:.]\s*$/i);
   return {value:m[0].trim(),line,kind:fax?'fax':mobile?'mobile':office?'office':''};
  })
 });
 const fax=phoneLines.filter(x=>x.kind==='fax');
 const websites=[...new Set(lines.filter(l=>!l.includes('@')).join('\n').match(/(?:https?:\/\/|www\.)[a-z0-9.-]+(?:\/[^\s<]*)?/gi)||[])].map(x=>x.replace(/[.,;]+$/,''));
 const mobile=phoneLines.filter(x=>x.kind==='mobile');
 const office=phoneLines.filter(x=>x.kind==='office');
 const plain=lines.filter(l=>!/@|https?:|www\.|\b(?:fax|faks)\b/i.test(l)&&!phoneLines.some(p=>p.line===l)&&!/[\d]/.test(l));
 // A noisy line or multiple company-like lines are not safe identity candidates.
 const plausibleCompany=l=>l.length<=76&&/^[\p{L}\p{M}0-9&.,'’() -]+$/u.test(l)&&l.split(/\s+/).length<=8&&!/(\p{L})\1{3,}/iu.test(l)&&l.split(/\s+/).filter(x=>/^\p{L}$/u.test(x)).length<=2;
 const companies=plain.filter(l=>companyPattern.test(collapse(l))&&plausibleCompany(l));
 const explicitCompany=companies.length===1?companies[0]:'';
 const titleCandidates=plain.filter(l=>l.length<=72&&(suggestTitle(l)||titlePattern.test(collapse(l)))&&!companyPattern.test(collapse(l)));
 const exactTitles=titleCandidates.filter(l=>suggestTitle(l)||/^(isletme muduru|magaza muduru|isletme yoneticisi)$/.test(collapse(l)));
 let title=exactTitles.length===1?exactTitles[0]:titleCandidates.length===1?titleCandidates[0]:'';
 const nameCandidates=plain.filter(l=>l!==explicitCompany&&l!==title&&!titlePattern.test(collapse(l))&&!companyPattern.test(collapse(l))&&!classify(l).sector&&!/\b(street|avenue|cadde|sokak|mahallesi|street|strasse|road|suite|turkiye|canada|germany|turkey|istanbul|ankara|vancouver)\b/.test(collapse(l))&&/^[\p{L}'’.-]+(?:\s+[\p{L}'’.-]+){1,3}$/u.test(l));
 const plausibleName=l=>l.split(/\s+/).every(x=>x.replace(/[^\p{L}]/gu,'').length>=2)&&!/(\p{L})\1{3,}/iu.test(l);
 const names=nameCandidates.filter(plausibleName);let person=names.length===1?names[0]:'';
 // In a multi-column card, a uniquely nearest name line to a clear role may disambiguate address-like lines.
 if(!person&&title){const pos=lines.indexOf(title),rank=names.map(n=>({n,d:Math.abs(lines.indexOf(n)-pos)})).filter(x=>x.d<=3).sort((a,b)=>a.d-b.d);if(rank.length&&(!rank[1]||rank[0].d<rank[1].d))person=rank[0].n;}
 const tokens=person.split(/\s+/).filter(Boolean);
 const unlabeled=phoneLines.filter(x=>!x.kind&&!/\b(fax|faks)\b/i.test(x.line));
 const category=classify(lines.filter(l=>!/@|www\.|https?:/i.test(l)).join(' '));
 const low=typeof confidence==='number'&&(!Number.isFinite(confidence)||confidence<65);
 const result={company:low?'':explicitCompany||'',first_name:!low&&tokens.length?tokens.slice(0,-1).join(' '):'',last_name:!low&&tokens.length?tokens.at(-1):'',title:low?'':title,standard_title:low?'':suggestTitle(title),emailCandidates:emails,phoneCandidates:[...new Set(phoneLines.map(x=>x.value))],extensionCandidates:[...new Set([...text.matchAll(/(?:dahili|dah|ext(?:ension)?|poste|durchwahl)\s*[:.(]?\s*(\d{2,6})\b/gi)].map(m=>m[1]).concat([...text.matchAll(/\b(\d{2,6})\s*(?:\(\s*)?(?:dahili|dah|ext(?:ension)?|poste|durchwahl)\s*\)/gi)].map(m=>m[1])))],fax:fax.length===1?fax[0].value:'',website:websites.length===1?websites[0]:'',mobile:mobile.length===1?mobile[0].value:'',phone:office.length===1?office[0].value:!office.length&&!mobile.length&&unlabeled.length===1?unlabeled[0].value:'',...(low?{sector:'',sectorEvidence:''}:category)};
 return {...result,...assignEmails(result,{confidence})};
}
// Partial OCR is a warning signal, not permission to merge or invent identity.
// Return only matching directory identifiers and display names; no private phone/email values.
function inspectDuplicate(card,companies,contacts){
 const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/i\u0307/g,'i').replace(/ı/g,'i').trim().replace(/\s+/gu,' ');
 const email=s=>String(s||'').trim().toLowerCase(),phone=s=>{const raw=String(s||'').trim();if(!/^\+?[0-9 ().-]+$/.test(raw))return '';const d=raw.replace(/\D/g,'');if(d.length<7||d.length>(!raw.startsWith('+')&&d.startsWith('00')?17:15))return '';if(raw.startsWith('+'))return /^\+[1-9]/.test(raw)?'intl:'+d:'';if(d.startsWith('00')&&d.length>8)return 'intl:'+d.slice(2);return 'local:'+d};
 const samePhone=(a,b)=>Boolean(a&&a===b),samePersonalPhone=(a,b)=>a.startsWith('intl:')&&samePhone(a,b);
 const first=key(card.first_name),last=key(card.last_name),firm=key(card.company),em=email(card.email),mob=phone(card.mobile),office=phone(card.phone);
 const candidates=new Set((card.emailCandidates||[]).map(email).filter(Boolean)),numbers=new Set((card.phoneCandidates||[]).map(phone).filter(Boolean));
 const firmMatches=companies.filter(c=>key(c.name)===firm&&firm);
 const matches=[];
 for(const person of contacts){
  const company=companies.find(c=>c.id===person.company_id);
  if(!company)continue;
  const pf=key(person.first_name),pl=key(person.last_name),pe=email(person.email),pm=phone(person.mobile),po=phone(person.phone);
  const fullName=Boolean(first&&last&&first===pf&&last===pl),partialName=Boolean((first&&first===pf)||(last&&last===pl));
  const nameContradiction=Boolean(first&&first!==pf||last&&last!==pl);
  const sameFirm=Boolean(firmMatches.length===1&&firmMatches[0].id===company.id);
  const firmContradiction=Boolean(firm&&key(company.name)!==firm);
  const samePersonal=Boolean(em&&pe&&em===pe)||samePersonalPhone(mob,pm);
  const uniquePersonal=(em&&pe&&em===pe&&contacts.filter(c=>email(c.email)===em).length===1)||(samePersonalPhone(mob,pm)&&contacts.filter(c=>phone(c.mobile)===mob).length===1);
  const personalContradiction=Boolean(em&&pe&&em!==pe)||(mob&&pm&&mob!==pm)||(!em&&pe&&candidates.size>0&&!candidates.has(pe)&&[...candidates].some(e=>e!==email(company.email)));
  const contactHint=Boolean(pe&&candidates.has(pe))||numbers.has(pm)||numbers.has(po)||samePhone(office,po)||samePhone(office,pm)||samePhone(mob,po)||samePhone(mob,pm);
  // Name alone is only a possible match, as are shared switchboards and unassigned candidate details.
  // A different recognized company with no matching contact evidence is not a duplicate.
  const confirmed=!nameContradiction&&!personalContradiction&&((fullName&&sameFirm)||((fullName||partialName)&&samePersonal&&uniquePersonal&&!firmContradiction));
  const possible=confirmed||samePersonal||contactHint||((fullName||partialName&&!nameContradiction)&&!firmContradiction&&(fullName||sameFirm));
  if(possible)matches.push({id:person.id,company_id:company.id,first_name:person.first_name,last_name:person.last_name,company:company.name,confirmed});
 }
 const exact=matches.filter(x=>x.confirmed);
 return {status:exact.length===1?'confirmed':matches.length?'possible':'none',matches:matches.slice(0,12)};
}
function duplicate(card,companies,contacts){
 const firm=companies.filter(x=>collapse(x.name)===collapse(card.company));
 const name=collapse([card.first_name,card.last_name].join(' ')),email=String(card.email||'').trim().toLowerCase(),mobile=String(card.mobile||'').replace(/\D/g,'');
 const existing=contacts.find(x=>(email&&String(x.email||'').trim().toLowerCase()===email)||(mobile.length>=7&&String(x.mobile||'').replace(/\D/g,'')===mobile)||(firm.length===1&&x.company_id===firm[0].id&&name&&collapse([x.first_name,x.last_name].join(' '))===name));
 return {companyId:firm.length===1?firm[0].id:null,ambiguous:firm.length>1,duplicate:!!existing};
}
root.werkarCardParser={scan,classify,duplicate,inspectDuplicate,assignEmails,suggestTitle,titleLabels,titleKeys:Object.keys(titles),sectors:sectors.map(x=>x[0])};
})(typeof window==='undefined'?globalThis:window);
