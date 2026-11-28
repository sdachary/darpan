// Shared Worker-native auth primitives — dependency-free, D1-backed.
// Source of truth for the post-Better-Auth auth model (acharylab-infrastructure#21).
// Apps vendor a copy via scripts/sync-worker-auth.sh; do not edit vendored copies.
//
// Rules: hash-only tokens, single-use, short TTL, app-scoped, fail closed.
// Nothing here reads or writes the shared Postgres / Better-Auth service.

export const AUTH_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS auth_users (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (app, email)
);
CREATE TABLE IF NOT EXISTS credentials (
  user_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iterations INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (app, user_id);
CREATE TABLE IF NOT EXISTS magic_links (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'verify',
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
`;

const enc = new TextEncoder();
const nowIso = () => new Date().toISOString();

export function newToken(bytes = 32) {
  const raw = crypto.getRandomValues(new Uint8Array(bytes));
  let s = '';
  for (const b of raw) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hash(value) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const PBKDF2_ITERATIONS = 100_000;

export async function hashPassword(password, salt = newToken(16), iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' }, key, 256
  );
  return {
    salt,
    iterations,
    hash: [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join(''),
  };
}

export async function verifyPassword(row, password) {
  if (!row || !row.salt || !row.password_hash) return false;
  const computed = await hashPassword(password, row.salt, row.iterations || PBKDF2_ITERATIONS);
  return computed.hash === row.password_hash;
}

export async function createUser(env, app, { email, name, password }) {
  const existing = await getUserByEmail(env, app, email);
  if (existing) return null;
  const id = newToken(16);
  const pw = await hashPassword(password);
  await env.DB.prepare(
    'INSERT INTO auth_users (id, app, email, name, email_verified, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).bind(id, app, email, name, nowIso()).run();
  await env.DB.prepare(
    'INSERT INTO credentials (user_id, password_hash, salt, iterations, created_at) VALUES (?, ?, ?, ?, ?)'
  ).bind(id, pw.hash, pw.salt, pw.iterations, nowIso()).run();
  return { id, app, email, name, emailVerified: false };
}

export async function getUserByEmail(env, app, email) {
  return env.DB.prepare('SELECT id, app, email, name, email_verified FROM auth_users WHERE app = ? AND email = ?')
    .bind(app, email).first();
}

export async function getUserById(env, app, id) {
  return env.DB.prepare('SELECT id, app, email, name, email_verified FROM auth_users WHERE id = ? AND app = ?')
    .bind(id, app).first();
}

export async function getCredential(env, userId) {
  return env.DB.prepare('SELECT user_id, password_hash, salt, iterations FROM credentials WHERE user_id = ?')
    .bind(userId).first();
}

export async function setVerified(env, app, email) {
  await env.DB.prepare('UPDATE auth_users SET email_verified = 1 WHERE app = ? AND email = ?').bind(app, email).run();
}

export async function setPassword(env, app, userId, password) {
  const pw = await hashPassword(password);
  await env.DB.prepare('UPDATE credentials SET password_hash = ?, salt = ?, iterations = ? WHERE user_id = ?')
    .bind(pw.hash, pw.salt, pw.iterations, userId).run();
}

export function cookieName(app) {
  // __Host- cookies require Secure, Path=/ and no Domain — all enforced here.
  // Host-only + SameSite=Lax is correct because auth is served from the SAME
  // origin as the SPA (darpan.vayalabs.in): the Pages Function proxies
  // /auth/v2/* to this worker, so the cookie is first-party, never a
  // third-party cookie, and Firefox cannot purge it as a "bounce tracker".
  // Do NOT add Domain=/SameSite=None here — a cross-site cookie is blocked by
  // third-party-cookie policy and was the original bug (darpan#51).
  return `__Host-${app}-session`;
}

export function setSessionCookie(headers, app, token, maxAgeSeconds = 7 * 86400) {
  headers.append('Set-Cookie', `${cookieName(app)}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`);
}

export function clearSessionCookie(headers, app) {
  headers.append('Set-Cookie', `${cookieName(app)}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
}

export function readSessionCookie(request, app) {
  const raw = request.headers.get('Cookie') || '';
  const name = `${cookieName(app)}=`;
  const found = raw.split(';').map((x) => x.trim()).find((x) => x.startsWith(name));
  return found ? found.slice(name.length) : null;
}

// App context is mandatory — fail closed. Origin is matched against the app's
// configured origin; never derive app from the shared auth service hostname.
export function resolveApp(request, env) {
  const origins = JSON.parse(env.APP_ORIGINS || '{}');
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const app = Object.keys(origins).find((k) => origins[k] === origin);
  return app || null;
}

export async function createSession(env, app, userId, ttlMs = 7 * 86400 * 1000) {
  const token = newToken();
  const created = nowIso();
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare(
    'INSERT INTO sessions (id, app, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(newToken(16), app, userId, await hash(token), created, expires).run();
  return token;
}

export async function getSession(env, app, token) {
  if (!token) return null;
  const row = await env.DB.prepare(
    'SELECT user_id, expires_at FROM sessions WHERE app = ? AND token_hash = ?'
  ).bind(app, await hash(token)).first();
  if (!row || row.expires_at <= nowIso()) return null;
  return { userId: row.user_id };
}

export async function deleteSession(env, app, token) {
  if (!token) return;
  await env.DB.prepare('DELETE FROM sessions WHERE app = ? AND token_hash = ?')
    .bind(app, await hash(token)).run();
}

export async function issueMagicLink(env, app, email, purpose = 'verify', ttlMs = 10 * 60 * 1000) {
  const token = newToken();
  const created = nowIso();
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare(
    'INSERT INTO magic_links (id, app, email, purpose, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(newToken(16), app, email, purpose, await hash(token), created, expires).run();
  return token;
}

// Atomic single-use claim. Returns the email only on the first successful use.
export async function verifyMagicLink(env, app, token, purpose = 'verify') {
  const tokenHash = await hash(token);
  const row = await env.DB.prepare(
    'SELECT email, purpose, expires_at, used_at FROM magic_links WHERE app = ? AND token_hash = ?'
  ).bind(app, tokenHash).first();
  if (!row || (row.purpose && row.purpose !== purpose) || row.used_at || row.expires_at <= nowIso()) return null;
  const claimed = await env.DB.prepare(
    'UPDATE magic_links SET used_at = ? WHERE app = ? AND token_hash = ? AND used_at IS NULL'
  ).bind(nowIso(), app, tokenHash).run();
  if (!claimed || claimed.changes !== 1) return null;
  return row.email;
}

export async function sendEmail(env, { to, subject, text }) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error('EMAIL_NOT_CONFIGURED');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      // Improve deliverability: add preferred domain and tracking options
      'X-Entity-Options': 'text/plain',
    },
    body: JSON.stringify({ from: `${env.EMAIL_FROM}`, to, subject, text }),
  });
  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');
    throw new Error(`EMAIL_SEND_FAILED:${res.status}${errorBody ? ` - ${errorBody.slice(0, 200)}` : ''}`);
  }
}

export async function turnstilePasses(env, token, ip = '') {
  if (!env.TURNSTILE_SECRET_KEY) return false;
  if (!token) return false;
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip) form.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: form,
  });
  if (!res.ok) return false;
  const data = await res.json();
  return !!data.success;
}
