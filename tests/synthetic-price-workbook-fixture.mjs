import assert from "node:assert/strict";
import {PRICE_COLUMNS} from "../worker/supplier-price-list.js";
// Test-only ZIP STORE re-packer for the native template: replace the blank input
// cells with synthetic value-only strings, never use a real supplier workbook.
export function filledSyntheticWorkbook(template,rows){
 if(!Array.isArray(rows))rows=[rows];
 const bytes=Buffer.from(template),entries=[];let offset=0;
 while(bytes.readUInt32LE(offset)===0x04034b50){
  const size=bytes.readUInt32LE(offset+18),nl=bytes.readUInt16LE(offset+26),el=bytes.readUInt16LE(offset+28),start=offset+30+nl+el;
  const name=bytes.subarray(offset+30,offset+30+nl).toString(),data=bytes.subarray(start,start+size);
  entries.push([name,data]);offset=start+size;
 }
 const sheet=entries.find(([name])=>name==="xl/worksheets/sheet1.xml");
 let xml=sheet[1].toString();
 const escape=v=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 for(const [rowIndex,row] of rows.entries())for(const [i,key] of PRICE_COLUMNS.entries()){
  const ref=String.fromCharCode(66+i)+String(8+rowIndex),cell=new RegExp('<c r="'+ref+'"[^>]*?(?:/>|>[\\s\\S]*?</c>)');
  assert.ok(cell.test(xml),ref);xml=xml.replace(cell,'<c r="'+ref+'" t="inlineStr"><is><t>'+escape(row[key])+'</t></is></c>');
 }
 sheet[1]=Buffer.from(xml);const locals=[],central=[];offset=0;
 function crc32(b){let crc=0xffffffff;for(const n of b){crc^=n;for(let i=0;i<8;i++)crc=(crc&1)?(0xedb88320^(crc>>>1)):crc>>>1}return (crc^0xffffffff)>>>0}
 for(const [name,b] of entries){
  const n=Buffer.from(name),crc=crc32(b),h=Buffer.alloc(30),ch=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt32LE(crc,14);h.writeUInt32LE(b.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
  ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(b.length,20);ch.writeUInt32LE(b.length,24);ch.writeUInt16LE(n.length,28);ch.writeUInt32LE(offset,42);
  locals.push(h,n,b);central.push(ch,n);offset+=h.length+n.length+b.length;
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,cd,end]);
}
