import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),qr=require('../js/business-card-qr.js'),formats=require('../js/werkar-contact-formats.js'),decoder=require('../js/qr-runtime/jsQR.js');
const vcard='BEGIN:VCARD\nVERSION:3.0\nN:Person;Sample;;;\nFN:Sample Person\nORG:FICTION LTD\nTITLE:Sales Manager\nTEL;TYPE=WORK:+90 312 555 0101\nEMAIL:sample.person@example.invalid\nURL:https://example.invalid\nEND:VCARD';
test('vCard and MECARD fields preserve explicit structure, no guessed names',()=>{
 const x=qr.parse(vcard,formats);assert.equal(x.type,'vcard');assert.equal(x.fields.company,'FICTION LTD');assert.equal(x.fields.first_name,'Sample');assert.equal(x.fields.last_name,'Person');assert.equal(x.fields.phone,'+90 312 555 0101');
 const y=qr.parse('MECARD:N:Person,Sample;TEL:+903125550101;ORG:FICTION LTD;EMAIL:sample.person@example.invalid;;',formats);assert.equal(y.type,'mecard');assert.equal(y.fields.first_name,'Sample');assert.equal(y.fields.last_name,'Person');
 assert.equal(qr.parse('MECARD:N:Some Unknown Name;TEL:+903125550101;;',formats).fields.first_name,undefined);
 assert.equal(qr.parse(vcard+'\n'+vcard,formats).type,'unsupported');
 assert.equal(qr.parse('MECARD:N:Person,Sample;TEL:+903125550101;TEL:+903125550102;;',formats).fields.phone,undefined);
});
test('HTTPS and explicit catalog references only, credentials and injection rejected',()=>{
 assert.equal(qr.parse('https://example.invalid/catalog/door',formats).type,'https');
 assert.equal(qr.parse('WERKAR-CATALOG:maker/doors2026',formats).type,'catalog');
 for(const val of ['http://example.invalid','javascript:alert(1)','https://user:pass@example.invalid','https://127.0.0.1/','https://localhost.local/','https://example.invalid/?token=secret','https://example.invalid/\nfoo','https://example.invalid\\@other.invalid','WERKAR-CATALOG:../private','<script>','WIFI:T:WPA;S:example;P:secret;;'])assert.equal(qr.parse(val,formats).type,'unsupported',val);
 const bad=qr.parse(vcard.replace('https://example.invalid','javascript:alert(1)').replace('FICTION LTD','<script>'),formats);assert.equal(bad.fields.website,undefined);assert.equal(bad.fields.company,undefined);
});
test('explicit field proposals only when no identity conflict; existing values never overwritten',()=>{
 const parsed=qr.parse(vcard,formats);
 let c=qr.changes(parsed,{first_name:'Sample',phone:'123456789'});assert.equal(c.proposed.company,'FICTION LTD');assert.equal(c.proposed.phone,undefined);assert.equal(c.conflicts.phone,'+90 312 555 0101');
 c=qr.changes(parsed,{first_name:'Other'});assert.equal(c.identityConflict,true);assert.deepEqual(c.proposed,{});
 assert.deepEqual(qr.changes(qr.parse('https://example.invalid',formats),{}).proposed,{});
});
test('pinned runtime exact hashes and blank decode',()=>{
 for(const line of readFileSync(new URL('../js/qr-runtime/SHA256SUMS',import.meta.url),'utf8').trim().split('\n')){const [hash,file]=line.split(/\s+/);assert.equal(createHash('sha256').update(readFileSync(new URL('../js/qr-runtime/'+file,import.meta.url))).digest('hex'),hash)}
 const w=100,h=100,data=new Uint8ClampedArray(w*h*4).fill(255);assert.equal(decoder(data,w,h),null);
});
