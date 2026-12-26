import {matchesXlsxDraft,xlsxDraftRoute,xlsxDraftLink} from './xlsx-draft-route.js';
import {matchesDeviceDraft,deviceDraftRoute,deviceDraftLink} from './device-draft-route.js';
import {fieldRfqApi} from "./field-rfq-api.js";
import {fieldSurveyApi} from "./field-survey-api.js";
import {supplierResourcesApi} from "./supplier-resources-api.js";
import {supplierDirectoryApi} from "./supplier-directory-api.js";
import {supplierComplianceApi} from "./supplier-compliance-api.js";
import {catalogueApi} from "./catalogue-api.js";
import {brandingPublicApi, brandingAdminApi, brandedDocumentApi} from "./branding-api.js";
import {exportExpensesApi} from "./export-expenses-api.js";
import {projectCockpitApi} from "./project-cockpit-api.js";
import {drainJobs, jobQueueApi, queueEnabled} from "./job-queue.js";
import {finalApprovalApi} from "./final-approval-api.js";
import {reviewEvidenceApi} from "./review-evidence-api.js";
import {usersApi} from "./users-api.js";
import {resolveIdentity} from "./identity.js";
import {googleAuthRoute, resolveGoogleIdentity} from "./google-identity.js";

const googleAuthPaths = new Set(["/auth/google/start", "/auth/google/callback", "/auth/google/logout"]);
const managementIdentity = (request, env) => env.AUTH_PROVIDER === "google"
  ? resolveGoogleIdentity(request, env) : resolveIdentity(request, env);
import {permits} from "./access-policy.js";
import {dashboardApi} from "./dashboard-api.js";
import { fxApi } from "./fx-api.js";
import { logisticsApi } from "./logistics-api.js";
import { purchaseApi } from "./purchase-api.js";
import { quotationItemsApi } from "./quotation-items-api.js";
import { quotationsApi } from "./quotations-api.js";
import { relationshipsApi } from "./relationships-api.js";
import { masterDataApi } from "./master-data-api.js";
import { projectApi } from "./project-api.js";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const RESEND_ENDPOINT = "https://api.resend.com/emails";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function clean(value, max = 5000) {
  return String(value ?? "").trim().slice(0, max);
}

function secureEqual(left, right) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

function isAdmin(request, env) {
  const expected = env.ADMIN_TOKEN || "";
  const supplied = request.headers.get("authorization") || "";
  return expected.length >= 32 && supplied.startsWith("Bearer ") && secureEqual(supplied.slice(7), expected);
}

async function notifyByEmail(row, env) {
  const recipients = [...new Set((env.MAIL_TO || "").split(",").map(value => value.trim()).filter(Boolean))];
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !recipients.length) return false;

  const lines = [
    `Name: ${row.name}`, `Email: ${row.email}`, `Phone: ${row.phone || "—"}`,
    `Category: ${row.category}`, `Project type: ${row.project_type || "—"}`,
    `Location: ${row.location || "—"}`, "", "Project details:", row.details
  ];
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [recipients[0]],
      ...(recipients.length > 1 ? { bcc: recipients.slice(1) } : {}),
      reply_to: row.email,
      subject: `WERKAR project enquiry — ${row.category}`,
      text: lines.join("\n")
    })
  });
  return response.ok;
}

async function inquiryApi(request, env) {
  const origin = request.headers.get("origin");
  const sameOrigin = origin === new URL(request.url).origin;
  const allowedOrigin = Boolean(origin && origin === env.INQUIRY_ALLOWED_ORIGIN);
  const headers = new Headers({ vary: "Origin" });

  if (origin && !sameOrigin && !allowedOrigin) {
    const response = json({ error: "Invalid origin" }, 403);
    response.headers.append("vary", "Origin");
    return response;
  }
  if (allowedOrigin) headers.set("access-control-allow-origin", origin);

  if (request.method === "OPTIONS" && allowedOrigin &&
      request.headers.get("access-control-request-method") === "POST") {
    headers.set("access-control-allow-methods", "POST");
    headers.set("access-control-allow-headers", "content-type");
    return new Response(null, { status: 204, headers });
  }

  let response;
  try {
    response = await submitInquiry(request, env);
  } catch (error) {
    console.error("WERKAR inquiry request failed", error);
    response = json({ error: "The request could not be completed." }, 500);
  }
  for (const [name, value] of headers) response.headers.append(name, value);
  return response;
}

async function submitInquiry(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!env.DB) return json({ error: "Inquiry storage is not configured yet." }, 503);

  let payload;
  try { payload = await request.json(); } catch { return json({ error: "Invalid request body" }, 400); }
  // Honeypot field: accept quietly to deter basic automated spam.
  if (clean(payload.website, 200)) return json({ ok: true });

  const row = {
    id: crypto.randomUUID(),
    name: clean(payload.name, 160),
    email: clean(payload.email, 254).toLowerCase(),
    phone: clean(payload.phone, 60),
    category: clean(payload.category, 160),
    project_type: clean(payload.projectType, 100),
    location: clean(payload.location, 180),
    details: clean(payload.message, 5000)
  };
  if (!row.name || !row.category || !row.details || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
    return json({ error: "Please complete the required fields with a valid email address." }, 400);
  }

  await env.DB.prepare(`INSERT INTO inquiries (id, name, email, phone, category, project_type, location, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(row.id, row.name, row.email, row.phone, row.category, row.project_type, row.location, row.details)
    .run();

  let notified = false;
  try { notified = await notifyByEmail(row, env); } catch (error) { console.error("Inquiry notification failed", error); }
  try {
    await env.DB.prepare("UPDATE inquiries SET notification_sent = ? WHERE id = ?")
      .bind(notified ? 1 : 0, row.id).run();
  } catch (error) { console.error("Could not update inquiry notification status", error); }
  return json({ ok: true, id: row.id, notificationSent: notified }, 201);
}

async function adminApi(request, env, pathname, ctx) {
  const legacyInquiry = pathname === "/api/admin/inquiries" || /^\/api\/admin\/inquiries\/[a-f0-9-]+\/status$/i.test(pathname);
  let actor;
  if (legacyInquiry) {
    if (!isAdmin(request, env)) return json({error:"Unauthorized"},401);
  } else {
    const user=await managementIdentity(request,env);
    if(!user)return json({error:"Unauthorized"},401);
    const resource=pathname.slice("/api/admin/".length).split("/")[0];
    if(pathname==="/api/admin/catalogues")return catalogueApi(request,env.DB,user,json);
    if(resource==="jobs"){
      const response=await jobQueueApi(request,env,user);
      if(request.method==="POST"&&response.status===202&&ctx){
        ctx.waitUntil(drainJobs(env).catch(()=>console.error("WERKAR job drain failed")));
      }
      return response;
    }
    if(resource==="branding")return brandingAdminApi(request,env,user);
    if(resource==="branded_document")return brandedDocumentApi(request,env,user);
    if(resource==="export_expenses")return exportExpensesApi(request,env,user);
    if(resource==="project_cockpit")return projectCockpitApi(request,env,user);
    if(resource==="users")return usersApi(request,env,user);
    if(resource==="final_approval")return finalApprovalApi(request,env,user);
    if(resource==="review_evidence")return reviewEvidenceApi(request,env,user);
    if(resource==="audit"){
      if(!user.roles.includes("administrator")&&!user.roles.includes("auditor"))return json({error:"Forbidden"},403);
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      const result=await env.DB.prepare("SELECT e.id,e.user_id,u.display_name,e.action,e.resource,e.outcome,e.created_at FROM management_access_events e LEFT JOIN management_users u ON u.id=e.user_id ORDER BY e.created_at DESC,e.id DESC LIMIT 200").all();
      return json({items:result.results||[],limit:200});
    }
    if(resource==="session"&&request.method==="GET"){
      const resources=["field_rfq","field_survey","supplier_directory","supplier_resources","projects","suppliers","products","product_compliance","supplier_compliance","project_products","supplier_products","quotations","quotation_totals","quotation_lines","quotation_costs","quotation_decisions","purchase_orders","purchase_order_preview","shipments","shipment_packages","shipment_documents","shipment_summary","shipment_events","fx_rates","fx_lookup","cost_entries","cost_conversions","cost_report","dashboard"];
      return json({name:user.display_name,roles:user.roles,job_queue:await queueEnabled(env),auth_provider:env.AUTH_PROVIDER==="google"?"google":"cloudflare_access",read:resources.filter(r=>permits(user,r,"GET")),write:resources.filter(r=>permits(user,r,"POST"))});
    }
    const allowed=permits(user,resource,request.method);
    if(request.method!=="GET" && request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
    await env.DB.prepare("INSERT INTO management_access_events(id,user_id,action,resource,outcome) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),user.id,request.method,resource.slice(0,200),allowed?"allowed":"denied").run();
    if(!allowed)return json({error:"Forbidden"},403);
    if(resource==="field_rfq")return fieldRfqApi(request,env,user);
    if(resource==="field_survey")return fieldSurveyApi(request,env,user);
    if(pathname==="/api/admin/supplier_resources")return supplierResourcesApi(request,env,user);
    if(pathname==="/api/admin/supplier_directory")return supplierDirectoryApi(request,env,user);
    actor=user.id;
  }
  if (pathname === "/api/admin/supplier_compliance") return supplierComplianceApi(request, env, actor);
  if (pathname === "/api/admin/dashboard") return dashboardApi(request, env, actor);
  if (pathname === "/api/admin/projects" || pathname.startsWith("/api/admin/projects/")) return projectApi(request, env, actor);
  if (["/api/admin/suppliers", "/api/admin/products", "/api/admin/product_compliance"].includes(pathname)) return masterDataApi(request, env, actor);
  if (["/api/admin/project_products","/api/admin/supplier_products"].includes(pathname)) return relationshipsApi(request, env, actor);
  if (["/api/admin/quotations","/api/admin/quotation_totals"].includes(pathname)) return quotationsApi(request, env, actor);
  if (["/api/admin/quotation_lines","/api/admin/quotation_costs"].includes(pathname)) return quotationItemsApi(request, env, actor);
  if (["/api/admin/quotation_decisions","/api/admin/purchase_orders","/api/admin/purchase_order_preview"].includes(pathname)) return purchaseApi(request, env, actor);
  if (["/api/admin/shipments","/api/admin/shipment_packages","/api/admin/shipment_documents","/api/admin/shipment_summary","/api/admin/shipment_events"].includes(pathname)) return logisticsApi(request, env, actor);
  if (["/api/admin/fx_rates","/api/admin/cost_entries","/api/admin/cost_conversions","/api/admin/fx_lookup","/api/admin/cost_report"].includes(pathname)) return fxApi(request, env, actor);
  if (!env.DB) return json({ error: "Inquiry storage is not configured yet." }, 503);
  if (request.method === "GET" && pathname === "/api/admin/inquiries") {
    const result = await env.DB.prepare(`SELECT id, name, email, phone, category, project_type,
      location, details, created_at, status, notification_sent FROM inquiries
      ORDER BY created_at DESC LIMIT 500`).all();
    return json({ inquiries: result.results || [] });
  }
  const match = pathname.match(/^\/api\/admin\/inquiries\/([a-f0-9-]+)\/status$/i);
  if (request.method === "PATCH" && match) {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid request body" }, 400); }
    const status = body.status === "reviewed" ? "reviewed" : body.status === "new" ? "new" : "";
    if (!status) return json({ error: "Invalid status" }, 400);
    const result = await env.DB.prepare("UPDATE inquiries SET status = ? WHERE id = ?").bind(status, match[1]).run();
    if (!result.meta?.changes) return json({ error: "Inquiry not found" }, 404);
    return json({ ok: true });
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(drainJobs(env).catch(()=>console.error("WERKAR scheduled job drain failed")));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if(matchesXlsxDraft(url.pathname))return await xlsxDraftRoute(request,env,managementIdentity);
      if(matchesDeviceDraft(url.pathname))return await deviceDraftRoute(request,env,managementIdentity);
      if (googleAuthPaths.has(url.pathname)) return await googleAuthRoute(request, env);
      if (url.pathname === "/api/branding" || url.pathname.startsWith("/api/branding/assets/")) return await brandingPublicApi(request,env);
      if (url.pathname === "/api/inquiries") return await inquiryApi(request, env);
      if (url.pathname.startsWith("/api/admin/")) return await adminApi(request, env, url.pathname, ctx);
      if(["/management.html","/management","/management/"].includes(url.pathname)){
        const user=await managementIdentity(request,env);
        if(!user && env.AUTH_PROVIDER==="google" && request.method==="GET"){
          return new Response(null,{status:303,headers:{location:"/auth/google/start","cache-control":"no-store"}});
        }
        if(!user)return json({error:"Unauthorized"},401);
        // Keep relative script and image URLs rooted at / after login.
        if(url.pathname==="/management/")return new Response(null,{status:303,
          headers:{location:"/management"+url.search,"cache-control":"private, no-store"}});
        const asset=await env.ASSETS.fetch(request);
        const headers=new Headers(asset.headers);
        headers.set("cache-control","private, no-store");
        const pdfLink=deviceDraftLink(env,user,url),links=[xlsxDraftLink(env,user,url)].filter(Boolean);
        const response=new Response(asset.body,{status:asset.status,headers});
        if((pdfLink||links.length)&&asset.ok&&request.method==="GET"&&headers.get("content-type")?.includes("text/html")){
          // Only the authenticated, feature-enabled staging response gets the
          // entry link. Static/public assets and production stay unchanged.
          return new HTMLRewriter().on("#identity-info",{element(element){element.after(links.map(link=>'<p><a href="'+link.href+'">'+link.label+'</a></p>').join(''),{html:true});}}).on('#management-nav',{element(element){if(pdfLink)element.append('<a class="management-pdf-menu" href="'+pdfLink.href+'">'+pdfLink.label+'</a>',{html:true});}}).transform(response);
        }
        return response;
      }
      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("WERKAR request failed", error);
      return json({ error: "The request could not be completed." }, 500);
    }
  }
};
