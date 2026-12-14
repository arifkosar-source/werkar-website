import { projectApi } from "./project-api.js";
import { masterDataApi } from "./master-data-api.js";
import { fxApi } from "./fx-api.js";
import { purchaseApi } from "./purchase-api.js";
import { usersApi } from "./users-api.js";
import { permits } from "./access-policy.js";

const specs = {
  projects: ["projects", "project-data", projectApi],
  suppliers: ["suppliers", "suppliers", masterDataApi],
  products: ["products", "project-data", masterDataApi],
  product_compliance: ["compliance", "project-data", masterDataApi],
  fx_rates: ["exchange", "fx-records", fxApi],
  fx_lookup: ["exchange", "fx-provider", fxApi],
  purchase_order_preview: ["orders", "project-data", purchaseApi],
  users: ["users", "users", usersApi]
};
const attemptsLimit = 5;
const leaseMs = 90000;
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {"content-type":"application/json", "cache-control":"no-store"}
});
const visible = "sequence,resource,module,status,attempts,depends_on,created_at,updated_at,finished_at,message,result";

function authorized(user, resource, payload) {
  if (user?.status !== "active" || !Object.hasOwn(specs, resource)) return false;
  if (resource === "users") return user.roles.includes("administrator") && payload.action === undefined;
  return permits(user, resource, resource === "fx_lookup" ? "GET" : "POST");
}

function validPayload(resource, payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  if (resource === "fx_lookup") {
    const {base, quote} = payload;
    return typeof base === "string" && typeof quote === "string" &&
      /^[A-Z]{3}$/.test(base) && /^[A-Z]{3}$/.test(quote) && base !== quote;
  }
  return true;
}

export async function queueEnabled(env) {
  if (env.JOB_QUEUE_ENABLED !== "true" || !env.DB) return false;
  return Boolean(await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='management_jobs'").first());
}

export async function jobQueueApi(request, env, user) {
  if (user?.status !== "active") return json({error:"Forbidden"}, 403);
  if (!await queueEnabled(env)) return json({error:"Job queue unavailable"}, 503);
  const db = env.DB;
  if (request.method === "GET") {
    const url = new URL(request.url);
    const sequence = url.searchParams.get("sequence");
    if (sequence !== null && (!/^\d+$/.test(sequence) || !Number.isSafeInteger(Number(sequence)))) return json({error:"Invalid job number"},400);
    const rows = await db.prepare("SELECT " + visible + " FROM management_jobs WHERE actor_id=?"
      + (sequence === null ? " ORDER BY sequence DESC LIMIT 100" : " AND sequence=?"))
      .bind(user.id, ...(sequence === null ? [] : [Number(sequence)])).all();
    return json({items:(rows.results || []).map(row => ({...row,result:row.result ? JSON.parse(row.result) : null}))});
  }
  if (request.method !== "POST") return json({error:"Method not allowed"},405);
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({error:"Invalid origin"},403);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 32768) return json({error:"Job payload too large"},413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({error:"Invalid job"},400); }
  const {resource,payload,key,after = null} = body || {};
  if (typeof resource !== "string" || !Object.hasOwn(specs,resource) || !validPayload(resource,payload) ||
      typeof key !== "string" || !/^[a-zA-Z0-9_-]{16,100}$/.test(key) ||
      (after !== null && (!Number.isSafeInteger(after) || after < 1))) return json({error:"Invalid job"},400);
  if (!authorized(user,resource,payload)) return json({error:"Forbidden"},403);
  if (after !== null && !await db.prepare("SELECT sequence FROM management_jobs WHERE sequence=? AND actor_id=?").bind(after,user.id).first()) {
    return json({error:"Dependency not found"},404);
  }
  const [module,lock] = specs[resource];
  const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([resource,payload,after])));
  const signature = [...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
  const now = Date.now();
  await db.prepare(`INSERT INTO management_jobs(actor_id,resource,module,lock_key,request_key,payload_hash,payload,depends_on,available_at,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(actor_id,request_key) DO NOTHING`)
    .bind(user.id,resource,module,lock,key,signature,JSON.stringify(payload),after,now,now,now).run();
  const job = await db.prepare("SELECT sequence,status,payload_hash FROM management_jobs WHERE actor_id=? AND request_key=?").bind(user.id,key).first();
  if (job.payload_hash !== signature) return json({error:"Job key already used for different input"},409);
  return json({queued:true,sequence:job.sequence,status:job.status},202);
}

async function claim(db, now, token) {
  return db.prepare(`UPDATE management_jobs SET status='running',attempts=attempts+1,lease_token=?,lease_expires_at=?,updated_at=?
    WHERE sequence=(
      SELECT j.sequence FROM management_jobs j
      LEFT JOIN management_jobs parent ON parent.sequence=j.depends_on
      WHERE j.attempts<? AND (j.depends_on IS NULL OR parent.status='completed') AND
        ((j.status IN ('queued','retrying') AND j.available_at<=?) OR (j.status='running' AND j.lease_expires_at<=?))
        AND NOT EXISTS (SELECT 1 FROM management_jobs prior WHERE prior.lock_key=j.lock_key AND prior.sequence<j.sequence
          AND prior.status IN ('queued','retrying','running'))
        AND NOT EXISTS (SELECT 1 FROM management_jobs running WHERE running.lock_key=j.lock_key
          AND running.sequence<>j.sequence AND running.status='running' AND running.lease_expires_at>?)
      ORDER BY j.sequence LIMIT 1
    ) RETURNING *`).bind(token,now+leaseMs,now,attemptsLimit,now,now,now).first();
}

async function fail(db, job, message, retry) {
  const now = Date.now();
  const again = retry && job.attempts < attemptsLimit;
  await db.prepare(`UPDATE management_jobs SET status=?,message=?,available_at=?,updated_at=?,finished_at=?,
    payload=CASE WHEN ? THEN payload ELSE NULL END,lease_token=NULL,lease_expires_at=NULL
    WHERE sequence=? AND status='running' AND lease_token=?`)
    .bind(again?"retrying":"failed",message,now+Math.min(30,2**job.attempts)*60000,now,again?null:now,again?1:0,job.sequence,job.lease_token).run();
}

// The allowed handlers validate before writing. Capture their writes, then commit
// those statements and the job receipt together in a fenced D1 batch.
function collectWrites(db) {
  const writes = [];
  function prepare(sql) {
    const statement = db.prepare(sql);
    const wrap = bound => ({
      statement:bound,
      bind:(...args)=>wrap(bound.bind(...args)),
      first:(...args)=>bound.first(...args),
      all:(...args)=>bound.all(...args),
      run:async()=>{ writes.push(bound); return {success:true}; }
    });
    return wrap(statement);
  }
  return {writes, binding:{prepare, batch:async entries=>{ writes.push(...entries.map(entry=>entry.statement)); }}};
}

async function execute(db, job) {
  const payload = JSON.parse(job.payload);
  const user = await db.prepare("SELECT id,status FROM management_users WHERE id=?").bind(job.actor_id).first();
  const list = await db.prepare("SELECT role FROM management_user_roles WHERE user_id=? ORDER BY role").bind(job.actor_id).all();
  const roles = (list.results || []).map(row=>row.role);
  if (!authorized(user && {...user,roles},job.resource,payload)) {
    await fail(db,job,"Permission revoked",false);
    return;
  }
  const url = new URL("/api/admin/"+job.resource,"https://job-queue.invalid");
  const method = job.resource === "fx_lookup" ? "GET" : "POST";
  if (method === "GET") {
    url.search = new URLSearchParams({mode:"latest",base:payload.base,quote:payload.quote});
    if(payload.refresh===true)url.searchParams.set("refresh","1");
  }
  const request = new Request(url,{method,headers:{origin:url.origin,"content-type":"application/json"},
    ...(method==="POST"?{body:JSON.stringify(payload)}:{})});
  const {binding,writes} = collectWrites(db);
  const handler = specs[job.resource][2];
  const response = await handler(request,{DB:binding},job.resource==="users"?{...user,roles}:user.id);
  if (!response.ok) {
    const retry = response.status===429 || response.status>=500;
    await fail(db,job,retry?"Temporary service failure":((await response.json()).error || "Request rejected"),retry);
    return;
  }
  const result = await response.json();
  const now = Date.now();
  const receipt = db.prepare(`UPDATE management_jobs SET status=CASE
      WHEN status='running' AND lease_token=? AND lease_expires_at>? AND
        EXISTS (SELECT 1 FROM management_users WHERE id=? AND status='active') AND
        COALESCE((SELECT group_concat(role, ',') FROM
          (SELECT role FROM management_user_roles WHERE user_id=? ORDER BY role)), '')=?
      THEN 'completed' ELSE NULL END,
    updated_at=?,finished_at=?,result=?,payload=NULL,lease_token=NULL,lease_expires_at=NULL,message=NULL
    WHERE sequence=?`).bind(job.lease_token,now,user.id,user.id,roles.join(","),now,now,JSON.stringify(result),job.sequence);
  try {
    await db.batch([receipt,...writes]);
  } catch (error) {
    if (/UNIQUE constraint failed/i.test(String(error))) {
      await fail(db,job,"Duplicate record",false);
      return;
    }
    throw error;
  }
}

export async function drainJobs(env, maximum = 8) {
  if (!await queueEnabled(env)) return;
  const db = env.DB;
  const now = Date.now();
  await db.prepare(`UPDATE management_jobs SET status='failed',message='Execution lease expired',
    updated_at=?,finished_at=?,payload=NULL,lease_token=NULL,lease_expires_at=NULL
    WHERE status='running' AND attempts>=? AND lease_expires_at<=?`).bind(now,now,attemptsLimit,now).run();
  await db.prepare(`UPDATE management_jobs SET status='failed',message='Dependency failed',updated_at=?,finished_at=?,payload=NULL
    WHERE status IN ('queued','retrying') AND depends_on IN (SELECT sequence FROM management_jobs WHERE status='failed')`).bind(now,now).run();
  for (let i=0;i<maximum;i++) {
    const job = await claim(db,Date.now(),crypto.randomUUID());
    if (!job) return;
    try { await execute(db,job); }
    catch { await fail(db,job,"Temporary execution failure",true); }
  }
}
