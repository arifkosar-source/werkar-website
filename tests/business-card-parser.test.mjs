import test from 'node:test';import assert from 'node:assert/strict';import '../js/business-card-parser.js';
const p=globalThis.werkarCardParser;
test('extracts candidate business contact and explicit sector',()=>{
 const x=p.scan('DEMO PVC LTD\nSample Person\nSales Manager\nsample.person@example.invalid\nMobile: +1 555 010 1234\nPVC windows and doors');
 assert.equal(x.company,'DEMO PVC LTD');assert.equal(x.first_name,'Sample');assert.equal(x.last_name,'Person');assert.equal(x.title,'Sales Manager');assert.equal(x.email,'sample.person@example.invalid');assert.equal(x.mobile,'+1 555 010 1234');assert.equal(x.sector,'windows_doors');
});
test('ambiguous sectors and ambiguous person/email remain blank; no guessed field',()=>{
 const x=p.scan('Example Name\nAnother Person\nfoo@example.invalid\nbar@example.invalid\nPVC glass logistics');
 assert.equal(x.first_name,'');assert.equal(x.email,'');assert.equal(x.sector,'');assert.equal(x.sectorEvidence,'multiple');
 assert.equal(p.scan('Only a logo').company,'');
});
test('matches company and duplicate but leaves different colleague eligible',()=>{
 const companies=[{id:'a',name:'Demo PVC Ltd'}],contacts=[{company_id:'a',first_name:'Sample',last_name:'Person',email:'sample.person@example.invalid'}];
 assert.equal(p.duplicate({company:'DEMO PVC LTD',first_name:'Sample',last_name:'Person'},companies,contacts).duplicate,true);
 assert.deepEqual(p.duplicate({company:'DEMO PVC LTD',first_name:'Other',last_name:'Person'},companies,contacts),{companyId:'a',ambiguous:false,duplicate:false});
});

test('clear fax and website are separate candidates, never phone',()=>{
 const p=globalThis.werkarCardParser.scan('DEMO LTD\nSample Person\nFax: +90 312 123 4567\nwww.example.com');
 assert.equal(p.fax,'+90 312 123 4567');assert.equal(p.website,'www.example.com');assert.equal(p.phone,'');
});

test('title categories distinguish director and manager; unknown/compound entries not guessed',()=>{
 assert.equal(p.suggestTitle('Satış Direktörü'),'sales_director');
 assert.equal(p.suggestTitle('Sales Manager'),'sales_manager');
 assert.equal(p.suggestTitle('Export Sales Director'),'export_sales_director');
 assert.equal(p.suggestTitle('Export Sales Manager'),'export_sales_manager');
 assert.equal(p.titleLabels('tr').export_sales_director,'İhracat satış direktörü');
 assert.equal(p.suggestTitle('Genel Müdür Yardımcısı'),'deputy_general_manager');
 assert.equal(p.suggestTitle('Senior Sales Executive'),'');
 assert.equal(p.suggestTitle('CEO / Export Manager'),'');
 assert.equal(p.scan('DEMO LTD\nSample Person\nExport Manager').standard_title,'export_manager');
 for(const lang of ['en','tr','de','fr'])assert.equal(Object.keys(p.titleLabels(lang)).length,p.titleKeys.length);
});

test('low OCR confidence suppresses speculative identity; noisy company lines rejected',()=>{
 const r=p.scan('ÖZGÜN İNŞAAT A.Ş.\nÇağrı Şen\nİhracat Satış Müdürü',{confidence:45});
 assert.equal(r.company,'');assert.equal(r.first_name,'');assert.equal(r.last_name,'');assert.equal(r.title,'');
 const clear=p.scan('ÖZGÜN İNŞAAT A.Ş.\nÇağrı Şen\nİhracat Satış Müdürü',{confidence:90});
 assert.equal(clear.company,'ÖZGÜN İNŞAAT A.Ş.');assert.equal(clear.first_name,'Çağrı');assert.equal(clear.last_name,'Şen');assert.equal(clear.standard_title,'export_sales_manager');
 assert.equal(p.scan('XXXXXX $$$ A.Ş.\nExample Person',{confidence:90}).company,'');
});

test('suspect minus prefix and malformed email stay blank for manual review',()=>{
 const r=p.scan('ÖZGÜN İNŞAAT A.Ş\nÇağrı Şen\ntestoexample.invalid\nTel: -90 312 555 0123',{confidence:90});
 assert.equal(r.phone,'');assert.equal(r.email,'');
 assert.equal(p.scan('Tel: +90 312 555 0123').phone,'+90 312 555 0123');
});

test('clear inflected role supports nearby plausible name, multiple emails remain unassigned',()=>{
 const r=p.scan('FICTION LTD\nSample Person\nİşletme Müdürü\nfirst@example.invalid\nsecond@example.invalid\nSome Place\nTel: +90 312 555 0123\nFax: +90 312 555 0124',{confidence:90});
 assert.equal(r.first_name,'Sample');assert.equal(r.last_name,'Person');assert.equal(r.title,'İşletme Müdürü');
 assert.equal(r.email,'');assert.equal(r.emailCandidates.length,2);assert.equal(r.phoneCandidates.length,2);
 assert.equal(p.scan('FICTION LTD\nSample Person\nİşletme Müdürü\nSome Place',{confidence:90}).first_name,'');
});

test('strict identity and corroborated company address assignment preserve exact OCR values',()=>{
 const base='FICTION LTD\nÇağrı Şen\nSales Manager\n';
 const x=p.scan(base+'c.sen@fiction.invalid\ninfo@fiction.invalid',{confidence:90});
 assert.equal(x.email,'c.sen@fiction.invalid');assert.equal(x.company_email,'info@fiction.invalid');
 const y=p.scan(base+'cagrisen@fiction.invalid\ninfo@other.invalid',{confidence:90});assert.equal(y.email,'cagrisen@fiction.invalid');assert.equal(y.company_email,'');
 assert.equal(p.scan(base+'c.sen@fiction.invalid\ncagri.sen@fiction.invalid',{confidence:90}).email,'');
 assert.equal(p.scan(base+'c.sen@fiction.invalid\ninfo@fiction.invalid',{confidence:52}).email,'');
 assert.equal(p.scan(base+'cagri@fiction.invalid',{confidence:90}).email,'');
 assert.equal(p.scan(base+'info@fiction.invalid\nwww.fiction.invalid',{confidence:90}).company_email,'info@fiction.invalid');
 assert.equal(p.scan(base+'c.sen@fiction.invalid\ninfo@fiction.invalid\nsales@fiction.invalid',{confidence:90}).company_email,'');
 assert.equal(p.scan(base+'c.sen@fiction.invalid\nisletme123@fiction.invalid',{confidence:90}).company_email,'isletme123@fiction.invalid');
 assert.equal(p.scan(base+'c.sen@fiction.invalid\nrandom123@fiction.invalid',{confidence:90}).company_email,'');
 assert.equal(p.scan(base+'c.sen@gmail.com\ninfo@gmail.com',{confidence:90}).company_email,'');
 assert.equal(p.scan(base+'c.sen+other@fiction.invalid',{confidence:90}).email,'');
});

test('exact business and store titles are distinct from operations or general manager',()=>{
 assert.equal(p.suggestTitle('İşletme Müdürü'),'business_manager');
 assert.equal(p.suggestTitle('Mağaza Müdürü'),'store_manager');
 assert.equal(p.suggestTitle('Operations Manager'),'operations');
 assert.equal(p.suggestTitle('Genel Müdür'),'general_manager');
 assert.equal(p.titleLabels('tr').business_manager,'İşletme müdürü');
});
test('fax is assigned only with an adjacent explicit label, never from an unlabeled second number',()=>{
 const x=p.scan('FICTION LTD\nSample Person\nTel: +90 312 555 0123 Fax +90 312 555 0124');
 assert.equal(x.phone,'+90 312 555 0123');assert.equal(x.fax,'+90 312 555 0124');
 assert.equal(p.scan('FICTION LTD\nFax:\n+90 312 555 0124').fax,'+90 312 555 0124');
 assert.equal(p.scan('FICTION LTD\nTel: +90 312 555 0123\n+90 312 555 0124').fax,'');
 assert.equal(p.scan('Fax: +90 312 555 0123\nFax: +90 312 555 0124').fax,'');
});

test('extension explicit reverse parenthetical label preserved and ambiguous raw number not inferred',()=>{
 assert.deepEqual(p.scan('Tel: +90 312 555 0123 (456 Dahili)').extensionCandidates,['456']);
 assert.deepEqual(p.scan('Tel: +90 312 555 0123 Dahili: 456').extensionCandidates,['456']);
 assert.deepEqual(p.scan('Tel: +90 312 555 0123\n456').extensionCandidates,[]);
});

test('partial OCR duplicate inspection confirms only corroborated available identity',()=>{
 const companies=[{id:'a',name:'Fiction LTD'},{id:'b',name:'Other LTD'}],contacts=[
 {id:'person',company_id:'a',first_name:'Ada',last_name:'Şen',email:'ada.sen@example.invalid',mobile:'+903125550101',phone:'+903125550222'},
 {id:'other',company_id:'a',first_name:'Ali',last_name:'Example',phone:'+903125550222'}
 ];
 const inspect=card=>p.inspectDuplicate(card,companies,contacts);
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',company:'Fiction LTD'}).status,'confirmed');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',email:'ada.sen@example.invalid'}).status,'confirmed');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen'}).status,'possible');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',company:'Other LTD'}).status,'none');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',company:'Fiction LTD',email:'different@example.invalid'}).status,'possible');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',mobile:'00903125550101'}).status,'confirmed');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',company:'Fiction LTD',mobile:'+1 312 555 0101'}).status,'possible');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',mobile:'03125550101'}).status,'possible');
 assert.equal(inspect({phone:'+90 312 555 0222'}).status,'possible');
 assert.equal(inspect({emailCandidates:['ada.sen@example.invalid']}).status,'possible');
 assert.equal(inspect({first_name:'Ada',last_name:'Şen',company:'Fiction LTD'}).matches[0].id,'person');
 assert.ok(!('email' in inspect({emailCandidates:['ada.sen@example.invalid']}).matches[0]));
});
test('distinct colleagues with same first name are not duplicates without contact evidence',()=>{
 const companies=[{id:'a',name:'Example LTD'}],contacts=[{id:'p',company_id:'a',first_name:'Alex',last_name:'One',email:'alex.one@example.invalid',mobile:'+12025550101',phone:'+12025550100'}];
 assert.equal(p.inspectDuplicate({company:'Example LTD',first_name:'Alex',last_name:'Two',email:'alex.two@example.invalid',mobile:'+12025550102'},companies,contacts).status,'none');
 assert.equal(p.inspectDuplicate({company:'Example LTD',first_name:'Alex',last_name:'Two',email:'alex.two@example.invalid',phone:'+12025550100'},companies,contacts).status,'possible');
 assert.equal(p.inspectDuplicate({company:'Example LTD',first_name:'Alex',email:'alex.one@example.invalid'},companies,contacts).status,'confirmed');
 assert.equal(p.inspectDuplicate({company:'Example LTD',first_name:'Alex',last_name:'One',email:'different@example.invalid',mobile:'+12025550102'},companies,contacts).status,'possible');
});
test('noisy name line needs exact printed personal email corroboration; styled candidates alone do not bypass low confidence',()=>{
 const text='DEMO LTD\n# Sample PERSON :\nSales Manager\nsample.person@example.invalid';
 const x=p.scan(text,{confidence:80});assert.equal(x.first_name,'Sample');assert.equal(x.last_name,'PERSON');assert.equal(x.email,'sample.person@example.invalid');
 const weak=p.scan(text,{confidence:40});assert.equal(weak.first_name,'');assert.equal(weak.last_name,'');assert.deepEqual(weak.nameCandidates,[{first_name:'Sample',last_name:'PERSON'}]);
 assert.equal(p.scan('SAMPLE PARTS\nOther Person\nwww.sampleparts.example.invalid',{confidence:80}).company,'');
});
test('brand without legal suffix needs exact printed independent website domain token',()=>{
 const x=p.scan('FICTIONAL\nSample Person\nSales Manager\nwww.fictional.example.invalid',{confidence:80});assert.equal(x.company,'FICTIONAL');
 assert.equal(p.scan('FICTIONAL\nSample Person\nSales Manager\nwww.other.example.invalid',{confidence:80}).company,'');
});
test('cross-pass brand evidence yields a printed brand candidate, not invented legal name',()=>{
 const reads=[{brandTokens:['FICTA','Noise'],emailCandidates:['sam.person@fictasupply.example.invalid']},{brandTokens:['FICTA'],websiteCandidates:['www.fictasupply.example.invalid']}];
 assert.deepEqual(p.brandCandidates(reads),[{value:'FICTA',count:2,exact:false,rank:2}]);
 assert.deepEqual(p.brandCandidates([{brandTokens:['FICTA'],emailCandidates:['ficta@gmail.com']}]),[]);
 const conflict=[{brandWordTokens:['Sample','Person'],first_name:'Sample',last_name:'Person',emailCandidates:['sample.person@sample.example.invalid']}];
 assert.deepEqual(p.brandCandidates(conflict),[{value:'Sample',count:1,exact:true,rank:1,personConflict:true}]);
 const varied=p.reviewBrand({company:'Unclear firm'},conflict,{low:true,confidence:69});assert.equal(varied.data.company,'');assert.deepEqual(varied.data.companyCandidates,['Unclear firm','Sample']);assert.equal(varied.requiresReview,true);
 const clean=p.reviewBrand({company:'VERIFIED LTD'},conflict,{confidence:94});assert.equal(clean.data.company,'VERIFIED LTD');assert.equal(clean.requiresReview,false);
 assert.equal(p.reviewBrand({company:'Unclear firm'},reads,{confidence:69}).data.company,'');
 assert.equal(p.reviewBrand({company:''},reads,{low:true}).data.company,'FICTA');
});
test('low-quality cross-pass recovery requires safe repeated domain and keeps competing emails for review',()=>{
 const wrong='sample.person@fict0.example.invalid',correct='sample.person@ficta.example.invalid',phone='+90 212 111 22 33';
 const read={websiteCandidates:['www.ficta.example.invalid'],emailCandidates:[wrong,correct],explicitContact:{phone:[phone]},phoneCandidates:[phone]};
 const data={first_name:'Sample',last_name:'Person',email:wrong};
 const result=p.verifiedContacts(data,[read,{...read,emailCandidates:[wrong]},{...read,emailCandidates:[correct]}]);
 assert.equal(result.email,'');assert.equal(result.phone,phone);assert.ok(result.emailCandidates.includes(wrong)&&result.emailCandidates.includes(correct));
 assert.equal(p.verifiedContacts(data,[{...read,emailCandidates:[correct]},{...read,emailCandidates:[correct]}]).email,correct);
 const namedOnly={...data,email:correct};assert.equal(p.verifiedContacts(namedOnly,[{emailCandidates:[correct]}]).email,correct);
 assert.equal(p.verifiedContacts(namedOnly,[{emailCandidates:[correct,wrong]}]).email,'');
});
