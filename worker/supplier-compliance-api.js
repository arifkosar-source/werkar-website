const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
 "content-type":"application/json; charset=utf-8","cache-control":"no-store"
}});
const scopes=new Set(["company","profile","finished_assembly"]);
const field=(value,max)=>typeof value==="string"&&value.trim().length<=max?value.trim():"";
const expiry=(value)=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+"T00:00:00Z");
 return !Number.isNaN(+date)&&date.toISOString().slice(0,10)===value;
};

export async function supplierComplianceApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const db=env.DB;
 const id=field(new URL(request.url).searchParams.get("supplier_id"),80);
 if(!id)return json({error:"Invalid supplier ID"},400);
 if(request.method==="GET"){
  const result=await db.prepare(`SELECT d.id,d.supplier_id,d.product_id,d.scope,d.market_country,d.title,d.reference,
    d.issuer,d.maker,d.configuration,d.evidence_url,d.expires_on,p.sku
    FROM supplier_compliance_documents d LEFT JOIN products p ON p.id=d.product_id
    WHERE d.supplier_id=? ORDER BY d.created_at DESC,d.id DESC LIMIT 201`).bind(id).all();
  const rows=result.results||[], today=new Date().toISOString().slice(0,10);
  return json({items:rows.slice(0,200).map(row=>({...row,
    status:row.expires_on&&row.expires_on<today?"expired":"unverified"
  })),has_more:rows.length>200});
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 const scope=b.scope, product=field(b.product_id,80), market=field(b.market_country,2);
 const title=field(b.title,200), reference=field(b.reference,200), issuer=field(b.issuer,200);
 const maker=field(b.maker,200), configuration=field(b.configuration,1000);
 const url=field(b.evidence_url,1000), expires=field(b.expires_on,10);
 if(!scopes.has(scope)||!/^[A-Z]{2}$/.test(market)||!title||!reference||!issuer||
    (scope==="company"?Boolean(b.product_id):!(product&&maker&&configuration))||
    (b.expires_on!=null&&b.expires_on!==""&&!expiry(expires)))
  return json({error:"Invalid supplier document"},400);
 let source;try{source=new URL(url)}catch{return json({error:"Invalid evidence URL"},400)}
 if(source.protocol!=="https:"||source.username||source.password)return json({error:"Invalid evidence URL"},400);
 const docId=crypto.randomUUID();
 const result=await db.prepare(`INSERT INTO supplier_compliance_documents
    (id,supplier_id,product_id,scope,market_country,title,reference,issuer,maker,configuration,evidence_url,expires_on,created_by)
    SELECT ?,s.id,?,?,?,?,?,?,?,?,?,?,? FROM suppliers s WHERE s.id=?
    AND NOT EXISTS (SELECT 1 FROM supplier_archives a WHERE a.supplier_id=s.id)
    AND (? IS NULL OR EXISTS (SELECT 1 FROM supplier_products sp WHERE sp.supplier_id=s.id AND sp.product_id=?))`)
    .bind(docId,product||null,scope,market,title,reference,issuer,maker||null,configuration||null,url,expires||null,actor,id,product||null,product||null).run();
 if(!result.meta?.changes)return json({error:"Supplier unavailable or product not linked to supplier"},409);
 return json({id:docId},201);
}
