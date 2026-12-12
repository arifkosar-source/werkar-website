// Also works on Workers Builds environments where migrations run separately.
export const schema=`CREATE TABLE IF NOT EXISTS project_product_specs (
 project_id TEXT NOT NULL, product_id TEXT NOT NULL,
 variants_json TEXT NOT NULL CHECK(json_valid(variants_json)),
 PRIMARY KEY(project_id,product_id),
 FOREIGN KEY(project_id,product_id) REFERENCES project_products(project_id,product_id)
)`;

export function validVariants(rows,total){
 if(!Array.isArray(rows)||!rows.length||rows.length>50)return false;
 let sum=0;
 for(const row of rows){
   if(!row||typeof row!=="object"||Array.isArray(row))return false;
   if(!Number.isInteger(row.qty)||row.qty<1||row.qty>99999)return false;
   sum+=row.qty;
   for(const [key,value] of Object.entries(row)){
     if(key==="qty")continue;
     if(key==="width"||key==="height"){
       if(!Number.isInteger(value)||value<1||value>99999)return false;
     }else if(!["finish","direction","location","accessory"].includes(key)||
       typeof value!=="string"||value.length>100||!value.trim())return false;
   }
 }
 return sum===total&&JSON.stringify(rows).length<=8000;
}

export async function listProjectProducts(db){
 const exists=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_product_specs'").first();
 if(!exists)return (await db.prepare("SELECT * FROM project_products LIMIT 500").all()).results||[];
 const rows=await db.prepare(`SELECT p.*,s.variants_json FROM project_products p
 LEFT JOIN project_product_specs s USING(project_id,product_id) LIMIT 500`).all();
 return rows.results.map(({variants_json,...item})=>({...item,variants:JSON.parse(variants_json||'[]')}));
}

export async function assign(db,b){
 const link=db.prepare("INSERT INTO project_products(project_id,product_id,quantity,unit) VALUES(?,?,?,?)")
   .bind(b.project_id,b.product_id,b.quantity,b.unit.trim());
 if(!b.variants)return link.run();
 await db.prepare(schema).run();
 const specs=db.prepare("INSERT INTO project_product_specs(project_id,product_id,variants_json) VALUES(?,?,?)")
   .bind(b.project_id,b.product_id,JSON.stringify(b.variants));
 return db.batch([link,specs]);
}
