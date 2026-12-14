import test from "node:test";
import assert from "node:assert/strict";
import {relationshipsApi} from "../worker/relationships-api.js";

test("supplier product reference is trimmed and blank references are stored as null", async () => {
 const written=[];
 const DB={
  prepare(sql){
   return {bind(...values){
    return {
     first:async()=>({id:values[0]}),
     run:async()=>{if(sql.startsWith("INSERT INTO supplier_products"))written.push(values);}
    };
   }};
  }
 };
 for(const reference of ["  REF-08 A  ","  ",null,undefined]){
  const request=new Request("https://example.test/api/supplier_products",{
   method:"POST",
   body:JSON.stringify({supplier_id:"s",product_id:"p",supplier_reference:reference})
  });
  assert.equal((await relationshipsApi(request,{DB},"admin")).status,201);
 }
 assert.deepEqual(written,[
  ["s","p","REF-08 A"],["s","p",null],["s","p",null],["s","p",null]
 ]);
});
