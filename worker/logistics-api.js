const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const str=(v,n)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export async function logisticsApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop();
 if(!["shipments","shipment_packages","shipment_documents","shipment_summary","shipment_events"].includes(table))return json({error:"Not found"},404);
 if(table==="shipments"&&request.method==="GET"){
   const rows=await env.DB.prepare(`SELECT s.*,q.project_id FROM shipments s
     JOIN purchase_orders o ON o.id=s.purchase_order_id JOIN quotations q ON q.id=o.quotation_id
     ORDER BY s.created_at DESC,s.id LIMIT 500`).all();
   return json({items:rows.results||[]});
 }
 if(table==="shipment_events"){
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM shipment_events ORDER BY created_at DESC LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||!str(b.shipment_id,80)||!date(b.event_date)||!str(b.notes,2000))return json({error:"Invalid event"},400);
 const transitions={planned:["production","cancelled"],production:["quality_review","cancelled"],quality_review:["production","packed"],packed:["dispatched"],dispatched:["customs"],customs:["delivered"],delivered:["closed"]};
 const s=await env.DB.prepare("SELECT status FROM shipments WHERE id=?").bind(b.shipment_id).first();
 if(!s||!transitions[s.status]?.includes(b.event_type))return json({error:"Invalid shipment transition"},409);
 if(["delivered","closed"].includes(b.event_type))return json({error:"Delivery verification not enabled"},409);
 const id=crypto.randomUUID();
 const result=await env.DB.batch([env.DB.prepare("INSERT INTO shipment_events(id,shipment_id,event_type,event_date,notes,actor_id) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM shipments WHERE id=? AND status=?)").bind(id,b.shipment_id,b.event_type,b.event_date,b.notes.trim(),actor,b.shipment_id,s.status),env.DB.prepare("UPDATE shipments SET status=? WHERE id=? AND status=? AND EXISTS(SELECT 1 FROM shipment_events WHERE id=?)").bind(b.event_type,b.shipment_id,s.status,id)]);
 if(!result[1].meta?.changes)return json({error:"Shipment changed"},409);
 return json({id},201);
 }
 if(table==="shipment_summary"){if(request.method!=="GET")return json({error:"Method not allowed"},405);const id=new URL(request.url).searchParams.get("id");if(!str(id,80))return json({error:"Invalid shipment ID"},400);const row=await env.DB.prepare("SELECT s.id,COUNT(p.id) AS package_count,COALESCE(SUM(p.gross_weight_kg),0) AS weight_kg,COALESCE(SUM(p.length_cm*p.width_cm*p.height_cm/1000000.0),0) AS volume_m3 FROM shipments s LEFT JOIN shipment_packages p ON p.shipment_id=s.id WHERE s.id=? GROUP BY s.id").bind(id).first();return row?json(row):json({error:"Shipment not found"},404)}
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM "+table+" LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 let fields;
 if(table==="shipments"){
 for(const [k,n] of Object.entries({purchase_order_id:80,reference:100,destination_place:300}))if(!str(b[k],n))return json({error:"Invalid "+k},400);
 for(const k of ["origin_country","destination_country"])if(typeof b[k]!=="string"||!/^[A-Z]{2}$/.test(b[k]))return json({error:"Invalid country"},400);
 if(!["road","sea","air","rail","multimodal"].includes(b.transport_mode))return json({error:"Invalid transport mode"},400);
 for(const k of ["carrier","tracking_reference"])if(b[k]&&!str(b[k],200))return json({error:"Invalid "+k},400);
 for(const k of ["planned_departure","planned_arrival"])if(b[k]&&!date(b[k]))return json({error:"Invalid date"},400);
 if(b.planned_departure&&b.planned_arrival&&b.planned_arrival<b.planned_departure)return json({error:"Invalid schedule"},400);
 const order=await env.DB.prepare("SELECT status FROM purchase_orders WHERE id=?").bind(b.purchase_order_id).first();
 if(!order||!["issued","acknowledged"].includes(order.status))return json({error:"Issued purchase order required"},409);
 fields=["purchase_order_id","reference","origin_country","destination_country","destination_place","transport_mode","carrier","tracking_reference","planned_departure","planned_arrival"];
 }else{
 if(!str(b.shipment_id,80))return json({error:"Invalid shipment ID"},400);
 const s=await env.DB.prepare("SELECT status FROM shipments WHERE id=?").bind(b.shipment_id).first();
 if(!s||["closed","cancelled"].includes(s.status))return json({error:"Shipment unavailable"},409);
 if(table==="shipment_packages"){
 if(!str(b.package_reference,100))return json({error:"Invalid package reference"},400);
 for(const k of ["length_cm","width_cm","height_cm","gross_weight_kg"])if(!Number.isFinite(b[k])||b[k]<=0||b[k]>100000)return json({error:"Invalid "+k},400);
 fields=["shipment_id","package_reference","length_cm","width_cm","height_cm","gross_weight_kg"];
 }else{
 if(!["invoice","packing_list","transport","origin","insurance","customs","quality","delivery","other"].includes(b.document_type)||!str(b.document_reference,300))return json({error:"Invalid document"},400);
 fields=["shipment_id","document_type","document_reference"];
 }}
 const id=crypto.randomUUID();
 try{await env.DB.prepare("INSERT INTO "+table+" (id,"+fields.join(",")+") VALUES ("+Array(fields.length+1).fill("?").join(",")+")").bind(id,...fields.map(k=>b[k]??null)).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate record"},409);throw e}
 return json({id},201);
}
