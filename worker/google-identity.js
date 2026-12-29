const sessionCookie = '__Host-werkar-session';
const loginCookie = '__Host-werkar-google-login';
const sessionSeconds = 8 * 60 * 60;
const loginSeconds = 10 * 60;
const encoder = new TextEncoder();
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function digest(value) {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}

function readCookie(request, name) {
  const prefix = name + '=';
  return request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length) || '';
}

function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

function respond(status, message, { location, cookies = [] } = {}) {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  if (location) headers.set('Location', location);
  for (const value of cookies) headers.append('Set-Cookie', value);
  return new Response(message, { status, headers });
}

function decodeSegment(segment) {
  return Uint8Array.from(atob(segment.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
}

async function verifyGoogleToken(token, clientId, nonce, fetcher) {
  if (typeof token !== 'string' || token.length > 16000) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return null;
  const [header, payload, signature] = parts;
  const decoder = new TextDecoder();
  const { alg, kid } = JSON.parse(decoder.decode(decodeSegment(header)));
  const claims = JSON.parse(decoder.decode(decodeSegment(payload)));
  const now = Math.floor(Date.now() / 1000);
  if (alg !== 'RS256' || typeof kid !== 'string' ||
      !['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) ||
      claims.aud !== clientId || (claims.azp !== undefined && claims.azp !== clientId) ||
      claims.nonce !== nonce || !Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now + 60 ||
      typeof claims.sub !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(claims.sub)) return null;

  const response = await fetcher('https://www.googleapis.com/oauth2/v3/certs', { redirect: 'manual' });
  if (!response.ok) {
    console.warn('WERKAR Google OAuth: signing keys request rejected', { status: response.status });
    return null;
  }
  const jwk = (await response.json()).keys?.find(key => key.kty === 'RSA' && key.kid === kid);
  if (!jwk) return null;
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
  const valid = await crypto.subtle.verify(algorithm, key, decodeSegment(signature), encoder.encode(header + '.' + payload));
  return valid ? claims : null;
}

async function bootstrapAdministrator(env, claims, subject) {
  const email = env.GOOGLE_BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@gmail\.com$/.test(email) || claims.email_verified !== true ||
      claims.email?.toLowerCase() !== email) return;
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO management_users(id,identity_subject,display_name,status)
      SELECT ?,?,?,'active' WHERE NOT EXISTS (SELECT 1 FROM management_users)`)
      .bind(id, subject, email),
    env.DB.prepare(`INSERT INTO management_user_roles(user_id,role)
      SELECT id,'administrator' FROM management_users WHERE id=?`).bind(id),
    env.DB.prepare(`INSERT INTO management_access_events(id,user_id,action,resource,outcome)
      SELECT ?,id,'bootstrap','users','allowed' FROM management_users WHERE id=?`)
      .bind(crypto.randomUUID(), id),
  ]);
}

export async function resolveGoogleIdentity(request, env) {
  const token = readCookie(request, sessionCookie);
  if (!env.DB || !tokenPattern.test(token)) return null;
  const user = await env.DB.prepare(`SELECT u.id,u.display_name,u.status FROM management_google_sessions s
    JOIN management_users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'`)
    .bind(await digest(token), Math.floor(Date.now() / 1000)).first();
  if (!user) return null;
  const roles = await env.DB.prepare('SELECT role FROM management_user_roles WHERE user_id=?').bind(user.id).all();
  const assigned = (roles.results || []).map(row => row.role);
  return assigned.length ? { ...user, roles: assigned } : null;
}

export async function googleAuthRoute(request, env, fetcher = (input, init) => fetch(input, init)) {
  const url = new URL(request.url);
  if (env.AUTH_PROVIDER !== 'google') return respond(404, 'Not found.');
  if (url.protocol !== 'https:' || !env.DB) return respond(503, 'Sign-in is unavailable.');

  if (url.pathname === '/auth/google/logout') {
    if (request.method !== 'POST') return respond(405, 'Method not allowed.');
    if (request.headers.get('origin') !== url.origin) return respond(403, 'Invalid origin.');
    const token = readCookie(request, sessionCookie);
    if (tokenPattern.test(token)) {
      await env.DB.prepare('DELETE FROM management_google_sessions WHERE token_hash=?').bind(await digest(token)).run();
    }
    return respond(204, null, { cookies: [cookie(sessionCookie, '', 0)] });
  }

  const redirectUri = url.origin + '/auth/google/callback';
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || env.GOOGLE_REDIRECT_URI !== redirectUri) {
    return respond(503, 'Sign-in is unavailable.');
  }
  if (request.method !== 'GET') return respond(405, 'Method not allowed.');
  if (url.pathname === '/auth/google/start') {
    const state = randomToken(), nonce = randomToken(), verifier = randomToken();
    // Only a fixed, enabled PDF draft and a known locale can be a return
    // target. Do not accept a caller-controlled URL or path.
    const lang = url.searchParams.get('lang');
    const draftTarget = env.PDF_DEVICE_DRAFT_ENABLED === 'true' &&
      url.searchParams.get('draft') === 'pdf' && ['tr','en','de','fr'].includes(lang)
      ? 'pdf-' + lang : null;
    const authorization = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authorization.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code',
      scope: 'openid email', state, nonce, code_challenge: await digest(verifier),
      code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    return respond(303, null, {
      location: authorization.href,
      cookies: [cookie(loginCookie + '-' + state, [state, nonce, verifier, ...(draftTarget ? [draftTarget] : [])].join('.'), loginSeconds)],
    });
  }

  const returnedState = url.searchParams.get('state') || '';
  const attemptCookie = tokenPattern.test(returnedState) ? loginCookie + '-' + returnedState : '';
  const attempt = attemptCookie ? readCookie(request, attemptCookie) : '';
  const legacy = readCookie(request, loginCookie);
  const cookieName = attempt ? attemptCookie
    : attemptCookie && legacy.startsWith(returnedState + '.') ? loginCookie : attemptCookie;
  const clearLogin = cookieName ? cookie(cookieName, '', 0) : null;
  const [state, nonce, verifier, draftTarget, extra] = (attempt || (cookieName === loginCookie ? legacy : '')).split('.');
  const code = url.searchParams.get('code');
  const failure = !attemptCookie ? 'invalid_state'
    : !state ? 'missing_attempt_cookie'
    : extra !== undefined || (draftTarget !== undefined && !/^pdf-(tr|en|de|fr)$/.test(draftTarget)) || state !== returnedState ||
      ![nonce, verifier].every(value => tokenPattern.test(value)) ? 'invalid_attempt_cookie'
    : !code || code.length > 4096 ? 'missing_or_invalid_code' : null;
  if (failure) {
    console.warn('WERKAR Google OAuth: callback rejected', { reason: failure });
    return respond(400, 'Sign-in expired or was cancelled. Open the management panel to try again.',
      { cookies: clearLogin ? [clearLogin] : [] });
  }

  let claims;
  let stage = 'token_exchange';
  try {
    const result = await fetcher('https://oauth2.googleapis.com/token', {
      method: 'POST', redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code, code_verifier: verifier, client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code',
      }).toString(),
    });
    if (result.ok) {
      stage = 'id_token_verification';
      claims = await verifyGoogleToken((await result.json()).id_token, env.GOOGLE_CLIENT_ID, nonce, fetcher);
      if (!claims) console.warn('WERKAR Google OAuth: ID token verification rejected');
    } else {
      // Log standard error identifiers only. Never log response bodies, tokens or credentials.
      const failure = result.status >= 400 ? await result.json().catch(() => null) : null;
      const knownErrors = ['invalid_client', 'invalid_grant', 'invalid_request', 'unauthorized_client'];
      const reason = knownErrors.includes(failure?.error) ? failure.error : 'other';
      console.warn('WERKAR Google OAuth: token exchange rejected', { status: result.status, reason });
    }
  } catch (error) {
    const cause = error instanceof TypeError ? 'TypeError'
      : error instanceof DOMException ? 'DOMException' : 'UnexpectedError';
    console.warn('WERKAR Google OAuth: callback failed', { stage, cause });
    return respond(502, 'Google sign-in is temporarily unavailable.', { cookies: [clearLogin] });
  }
  if (!claims) return respond(401, 'Google sign-in could not be verified.', { cookies: [clearLogin] });

  const subject = 'google:' + claims.sub;
  await bootstrapAdministrator(env, claims, subject);
  const user = await env.DB.prepare(`SELECT id FROM management_users
    WHERE identity_subject=? AND status='active'
    AND EXISTS (SELECT 1 FROM management_user_roles WHERE user_id=management_users.id)`).bind(subject).first();
  if (!user) return respond(403,
    'This Google account has no WERKAR access. For enrollment, share this identifier with your WERKAR administrator: ' + subject,
    { cookies: [clearLogin] });

  const token = randomToken();
  const now = Math.floor(Date.now() / 1000);
  const oldToken = readCookie(request, sessionCookie);
  const writes = [
    env.DB.prepare('DELETE FROM management_google_sessions WHERE expires_at<=?').bind(now),
    env.DB.prepare('INSERT INTO management_google_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
      .bind(await digest(token), user.id, now + sessionSeconds),
  ];
  if (tokenPattern.test(oldToken)) {
    writes.unshift(env.DB.prepare('DELETE FROM management_google_sessions WHERE token_hash=?').bind(await digest(oldToken)));
  }
  await env.DB.batch(writes);
  return respond(303, null, {
    location: env.PDF_DEVICE_DRAFT_ENABLED === 'true' && /^pdf-(tr|en|de|fr)$/.test(draftTarget || '')
      ? '/management-pdf-draft/?lang=' + draftTarget.slice(4) : '/management.html',
    cookies: [clearLogin, cookie(sessionCookie, token, sessionSeconds)],
  });
}
