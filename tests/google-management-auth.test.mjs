import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../worker/index.js';
import { googleAuthRoute } from '../worker/google-identity.js';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
for (const file of readdirSync('database').sort()) {
  sqlite.exec(readFileSync('database/' + file, 'utf8'));
}
const DB = {
  prepare(sql) {
    const stmt = sqlite.prepare(sql);
    const bind = (...args) => ({
      isRead: /^SELECT\b/i.test(sql),
      first: async () => stmt.get(...args),
      all: async () => ({ results: stmt.all(...args) }),
      run: async () => ({ meta: stmt.run(...args) }),
    });
    return { ...bind(), bind };
  },
  async batch(rows) {
    sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const row of rows) results.push(await (row.isRead ? row.all() : row.run()));
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  },
};

const origin = 'https://werkar.test';
const clientId = 'test-client';
const env = {
  AUTH_PROVIDER: 'google',
  GOOGLE_CLIENT_ID: clientId,
  GOOGLE_CLIENT_SECRET: 'test-secret',
  GOOGLE_REDIRECT_URI: origin + '/auth/google/callback',
  GOOGLE_BOOTSTRAP_ADMIN_EMAIL: 'owner@gmail.com',
  DB,
  ASSETS: { fetch: () => new Response('management') },
};
const algorithm = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'test-key' };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const request = (path, options) => new Request(origin + path, options);

async function start(path='/auth/google/start', activeEnv=env) {
  const response = await worker.fetch(request(path), activeEnv);
  assert.equal(response.status, 303);
  const params = new URL(response.headers.get('location')).searchParams;
  const cookie = response.headers.getSetCookie()[0].split(';')[0];
  return { params, cookie };
}

async function complete(flow, claims = {}, activeEnv=env) {
  const { params, cookie } = flow;
  const fetcher = async (url, options) => {
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
    assert.equal(url, 'https://oauth2.googleapis.com/token');
    assert.equal(options.headers['content-type'], 'application/x-www-form-urlencoded');
    const form = new URLSearchParams(options.body);
    assert.equal(form.get('redirect_uri'), env.GOOGLE_REDIRECT_URI);
    const challenge = await crypto.subtle.digest('SHA-256', Buffer.from(form.get('code_verifier')));
    assert.equal(params.get('code_challenge'), Buffer.from(challenge).toString('base64url'));
    const now = Math.floor(Date.now() / 1000);
    const payload = encode({ iss: 'https://accounts.google.com', aud: clientId, sub: 'owner-test',
      email: 'owner@gmail.com', email_verified: true, nonce: params.get('nonce'),
      iat: now, exp: now + 60, ...claims });
    const message = encode({ alg: 'RS256', kid: jwk.kid }) + '.' + payload;
    const signature = await crypto.subtle.sign(algorithm.name, pair.privateKey, Buffer.from(message));
    return Response.json({ id_token: message + '.' + Buffer.from(signature).toString('base64url') });
  };
  return googleAuthRoute(request('/auth/google/callback?code=fake-code&state=' + params.get('state'),
    { headers: { cookie } }), activeEnv, fetcher);
}

test('Google staging sign-in, enrollment, access denial and session revocation', async () => {
  const panel = await worker.fetch(request('/management.html'), env);
  assert.equal(panel.headers.get('location'), '/auth/google/start');
  assert.equal((await worker.fetch(request('/api/admin/projects'), env)).status, 401);

  const flow = await start();
  assert.equal(flow.params.get('scope'), 'openid email');
  const invalid = await worker.fetch(request('/auth/google/callback?code=fake-code&state=wrong',
    { headers: { cookie: flow.cookie } }), env);
  assert.equal(invalid.status, 400);
  assert.equal((await complete(flow, { nonce: 'wrong' })).status, 401);
  assert.equal((await complete(flow, { aud: 'different-client' })).status, 401);
  assert.equal((await complete(flow, { email_verified: false })).status, 403);
  assert.equal((await complete(flow, { sub: 'other', email: 'other@gmail.com' })).status, 403);

  const signedIn = await complete(flow);
  assert.equal(signedIn.status, 303);
  const session = signedIn.headers.getSetCookie().find(value => value.startsWith('__Host-werkar-session='));
  assert.match(session, /; Secure; HttpOnly; SameSite=Lax;/);
  const cookie = session.split(';')[0];
  const api = path => worker.fetch(request(path, { headers: { cookie } }), env);
  const identity = await (await api('/api/admin/session')).json();
  assert.deepEqual(identity.roles, ['administrator']);
  assert.equal(identity.auth_provider, 'google');
  for(const path of ['/management.html','/management'])assert.equal((await api(path)).status,200);
  const slash=await api('/management/?lang=fr');
  assert.equal(slash.status,303);
  assert.equal(slash.headers.get('location'),'/management?lang=fr');
  assert.equal(slash.headers.get('cache-control'),'private, no-store');
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM management_access_events WHERE action='bootstrap'").get().count, 1);
  const stored = sqlite.prepare('SELECT token_hash FROM management_google_sessions').get().token_hash;
  assert.notEqual(stored, cookie.split('=')[1]);

  assert.equal((await worker.fetch(request('/auth/google/logout',
    { method: 'POST', headers: { cookie, origin: 'https://different.test' } }), env)).status, 403);
  assert.equal((await api('/api/admin/projects')).status, 200);
  const logout = await worker.fetch(request('/auth/google/logout',
    { method: 'POST', headers: { cookie, origin } }), env);
  assert.equal(logout.status, 204);
  assert.match(logout.headers.getSetCookie()[0], /Max-Age=0/);
  assert.equal((await api('/api/admin/projects')).status, 401);

  const enabled={...env,PDF_DEVICE_DRAFT_ENABLED:'true'};
  for(const lang of ['tr','en','de','fr']){
    const attempt=await start('/auth/google/start?draft=pdf&lang='+lang,enabled);
    const result=await complete(attempt,{},enabled);
    assert.equal(result.status,303);
    assert.equal(result.headers.get('location'),'/management-pdf-draft/?lang='+lang);
    const draftCookie=result.headers.getSetCookie().find(value=>value.startsWith('__Host-werkar-session=')).split(';')[0];
    assert.equal((await worker.fetch(request('/management-pdf-draft/?lang='+lang,{headers:{cookie:draftCookie}}),enabled)).status,200);
  }
  for(const path of ['/auth/google/start?draft=https://other.example&lang=tr','/auth/google/start?draft=pdf&lang=//other.example']){
    const result=await complete(await start(path,enabled),{},enabled);
    assert.equal(result.headers.get('location'),'/management.html');
  }
  const disabled=await complete(await start('/auth/google/start?draft=pdf&lang=tr'));
  assert.equal(disabled.headers.get('location'),'/management.html');
  const second = await complete(await start());
  assert.equal(second.status, 303);
  sqlite.prepare("UPDATE management_users SET status='disabled' WHERE identity_subject=?").run('google:owner-test');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM management_google_sessions').get().count, 0);
  assert.equal((await complete(await start())).status, 403);
});
