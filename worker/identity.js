// Cloudflare Access identity verification. No trust in unsigned identity headers.
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));
const parse=s=>JSON.parse(new TextDecoder().decode(decode(s)));
export async function resolveIdentity(request,env,fetcher=(input,init)=>fetch(input,init)){
 let stage='configuration';
 try{
 const issuer=env.ACCESS_ISSUER,audience=env.ACCESS_AUDIENCE;
 if(typeof issuer!=="string"||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!audience||!env.DB)return null;
 stage="assertion";
 const jwt=request.headers.get("Cf-Access-Jwt-Assertion") ||
   request.headers.get("Cookie")?.split(";").map(value=>value.trim()).find(value=>value.startsWith("CF_Authorization="))?.slice("CF_Authorization=".length);
 if(!jwt||jwt.length>16000){console.warn("WERKAR Access: assertion missing");return null;}
 const parts=jwt.split(".");if(parts.length!==3)return null;
 const [h,p,s]=parts,header=parse(h),claims=parse(p),now=Math.floor(Date.now()/1000);
 if(header.alg!=="RS256"||typeof header.kid!=="string"||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(audience)||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>now))||typeof claims.sub!=="string"||!claims.sub)return null;
 stage="signing_keys";
 let keys;
 try {
  const response=await fetcher(issuer+"/cdn-cgi/access/certs",{redirect:"manual"});
  if(!response.ok)return null;
  keys=(await response.json()).keys;
 } catch (error) {
  const backup=JSON.parse(env.ACCESS_SIGNING_KEYS_BACKUP || "null");
  const secondsRemaining=backup?.expires_at-now;
  if(backup?.issuer!==issuer || !Number.isFinite(secondsRemaining) ||
     secondsRemaining<=0 || secondsRemaining>600 || !Array.isArray(backup.keys)) throw error;
  keys=backup.keys;
 }
 const jwk=keys?.find(k=>k.kid===header.kid&&k.kty==="RSA");
 if(!jwk)return null;
 stage="signature";
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(s),new TextEncoder().encode(h+"."+p)))return null;
 stage="user_lookup";
 const user=await env.DB.prepare("SELECT id,display_name,status FROM management_users WHERE identity_subject=? AND status='active'").bind(claims.sub).first();
 if(!user){console.warn("WERKAR Access: user not enrolled");return null;}
 const roles=await env.DB.prepare("SELECT role FROM management_user_roles WHERE user_id=?").bind(user.id).all();
 return {...user,roles:(roles.results||[]).map(r=>r.role)};
 }catch{console.warn("WERKAR Access: verification failed",{stage});return null;}
}
