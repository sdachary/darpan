// Shared Worker-native auth primitives — dependency-free, D1-backed.
// Source of truth for the post-Better-Auth auth model (acharylab-infrastructure#21).
// Apps vendor a copy via scripts/sync-worker-auth.sh; do not edit vendored copies.
//
// Rules: hash-only tokens, single-use, short TTL, app-scoped, fail closed.
// Nothing here reads or writes the shared Postgres / Better-Auth service.

export const AUTH_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (app, email)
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

export function cookieName(app) {
  // __Host- cookies require Secure, Path=/ and no Domain — all enforced here.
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

export async function issueMagicLink(env, app, email, ttlMs = 10 * 60 * 1000) {
  const token = newToken();
  const created = nowIso();
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare(
    'INSERT INTO magic_links (id, app, email, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(newToken(16), app, email, await hash(token), created, expires).run();
  return token;
}

// Atomic single-use claim. Returns the email only on the first successful use.
export async function verifyMagicLink(env, app, token) {
  const tokenHash = await hash(token);
  const row = await env.DB.prepare(
    'SELECT email, expires_at, used_at FROM magic_links WHERE app = ? AND token_hash = ?'
  ).bind(app, tokenHash).first();
  if (!row || row.used_at || row.expires_at <= nowIso()) return null;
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
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }),
  });
  if (!res.ok) throw new Error(`EMAIL_SEND_FAILED:${res.status}`);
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
