import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const f=createRequire(import.meta.url)('../js/werkar-contact-formats.js');
test('offline CSV/VCF round trip retains raw title and identities',()=>{
 const rows=[{first_name:'Test',last_name:'Person',company:'Example',title:'Export Sales Director',email:'test@example.invalid',mobile:'+16045550123',website:'https://example.invalid/'}];
 for(const [write,parse] of [[f.writeGoogleCsv,f.parseGoogleCsv],[f.writeVCard,f.parseVCard]]){
  const r=parse(write(rows));assert.equal(r.length,1);assert.equal(r[0].title,rows[0].title);assert.equal(r[0].email,rows[0].email);assert.equal(r[0].mobile,rows[0].mobile)
 }
});
test('local file and existing duplicate candidates require review',()=>{
 const r={company:'Demo',first_name:'Test',last_name:'Person',mobile:'+16045550123'};
 const check=f.precheckContacts([r,r],{companies:[{id:'a',name:'Demo'}],contacts:[{company_id:'a',first_name:'Test',last_name:'Person',mobile:'+1 604 555 0123'}]});
 assert.ok(check[0].warnings.includes('possible-existing-duplicate'));assert.ok(check[1].warnings.includes('possible-file-duplicate'));
 assert.throws(()=>f.parseVCard('x'.repeat(1024*1024+1)));
});

test('ordinary Google metadata is explicitly omitted without blocking a valid work contact',()=>{
 const [r]=f.parseGoogleCsv('First Name,Last Name,Organization Name,Organization Title,Phone 1 - Label,Phone 1 - Value,Email 1 - Value,Labels,Notes,Address 1 - Street,Organization Department,Sector\nTest,Person,Example,Director,Work,+12025550100,test@example.invalid,* myContacts,private,home,Sales,glass');
 assert.deepEqual(r.warnings,[]);assert.equal(r.sector,'glass');assert.deepEqual(r.omitted,['labels','notes','address 1 - street','organization department']);
 const [legacy]=f.parseGoogleCsv('Given Name,Family Name,Organization 1 - Name,Organization 1 - Title,Group Membership,E-mail 1 - Value\nTest,Person,Example,Director,* myContacts,test@example.invalid');assert.deepEqual(legacy.warnings,[]);assert.equal(legacy.first_name,'Test');assert.equal(legacy.last_name,'Person');
 const [invalid]=f.parseGoogleCsv('First Name,Last Name,Organization Name,Sector\nTest,Person,Example,Suspected retailer');assert.ok(invalid.warnings.includes('review-sector'));assert.equal(invalid.sector,undefined);
});
