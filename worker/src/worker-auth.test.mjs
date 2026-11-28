import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AUTH_SCHEMA_SQL, newToken, hash, cookieName, setSessionCookie, clearSessionCookie,
  readSessionCookie, resolveApp, createSession, getSession, deleteSession,
  issueMagicLink, verifyMagicLink, sendEmail, turnstilePasses,
} from './worker-auth.mjs';

function fakeD1() {
  const rows = { sessions: [], magic_links: [] };
  return {
    _rows: rows,
    prepare(sql) {
      let p = [];
      return {
        bind(...args) { p = args; return this; },
        async run() {
          if (sql.startsWith('INSERT INTO sessions')) {
            rows.sessions.push({ id: p[0], app: p[1], user_id: p[2], token_hash: p[3], created_at: p[4], expires_at: p[5] });
            return { changes: 1 };
          }
          if (sql.startsWith('INSERT INTO magic_links')) {
            rows.magic_links.push({ id: p[0], app: p[1], email: p[2], token_hash: p[3], created_at: p[4], expires_at: p[5], used_at: null });
            return { changes: 1 };
          }
          if (sql.startsWith('DELETE FROM sessions')) {
            const before = rows.sessions.length;
            rows.sessions = rows.sessions.filter((r) => !(r.app === p[0] && r.token_hash === p[1]));
            return { changes: before - rows.sessions.length };
          }
          if (sql.startsWith('UPDATE magic_links')) {
            const row = rows.magic_links.find((r) => r.app === p[1] && r.token_hash === p[2] && !r.used_at);
            if (!row) return { changes: 0 };
            row.used_at = p[0];
            return { changes: 1 };
          }
          throw new Error(`unsupported SQL: ${sql}`);
        },
        async first() {
          if (sql.includes('FROM sessions')) return rows.sessions.find((r) => r.app === p[0] && r.token_hash === p[1]) || null;
          if (sql.includes('FROM magic_links')) return rows.magic_links.find((r) => r.app === p[0] && r.token_hash === p[1]) || null;
          throw new Error(`unsupported SQL: ${sql}`);
        },
      };
    },
  };
}

const envFor = (db, extra = {}) => ({
  DB: db,
  APP_ORIGINS: JSON.stringify({ darpan: 'https://darpan.vayalabs.in' }),
  ...extra,
});
const req = (origin, cookie = '') => new Request('https://darpan.vayalabs.in/', {
  headers: origin ? { Origin: origin, Cookie: cookie } : { Cookie: cookie },
});

describe('shared worker auth', () => {
  it('ships the D1 schema with app-scoped unique keys', () => {
    assert.match(AUTH_SCHEMA_SQL, /UNIQUE \(app, email\)/);
    assert.match(AUTH_SCHEMA_SQL, /token_hash TEXT NOT NULL UNIQUE/);
  });

  it('issues, reads and deletes a session by hash-only token', async () => {
    const db = fakeD1();
    const token = await createSession(envFor(db), 'darpan', 'user-1');
    assert.ok(!db._rows.sessions[0].token_hash.includes(token), 'raw token must not be stored');
    assert.equal((await getSession(envFor(db), 'darpan', token)).userId, 'user-1');
    const headers = new Headers();
    setSessionCookie(headers, 'darpan', token);
    const setCookie = headers.get('Set-Cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Secure/);
    assert.match(setCookie, /__Host-darpan-session=/);
    assert.equal(readSessionCookie(req(null, `__Host-darpan-session=${token}`), 'darpan'), token);
    await deleteSession(envFor(db), 'darpan', token);
    assert.equal(await getSession(envFor(db), 'darpan', token), null);
  });

  it('magic link is single-use and app-scoped', async () => {
    const db = fakeD1();
    const token = await issueMagicLink(envFor(db), 'darpan', 'a@example.com');
    assert.equal(await verifyMagicLink(envFor(db), 'other', token), null, 'wrong app cannot use token');
    assert.equal(await verifyMagicLink(envFor(db), 'darpan', token), 'a@example.com');
    assert.equal(await verifyMagicLink(envFor(db), 'darpan', token), null, 'replay refused');
  });

  it('expires magic links', async () => {
    const db = fakeD1();
    const token = await issueMagicLink(envFor(db), 'darpan', 'a@example.com');
    db._rows.magic_links[0].expires_at = new Date(Date.now() - 1000).toISOString();
    assert.equal(await verifyMagicLink(envFor(db), 'darpan', token), null);
  });

  it('fails closed without app context', () => {
    assert.equal(resolveApp(req(null), envFor(fakeD1())), null);
    assert.equal(resolveApp(req('https://evil.example'), envFor(fakeD1())), null);
    assert.equal(resolveApp(req('https://darpan.vayalabs.in'), envFor(fakeD1())), 'darpan');
  });

  it('refuses email and Turnstile without secrets', async () => {
    await assert.rejects(() => sendEmail(envFor(fakeD1()), { to: 'a@b.c', subject: 'x', text: 'y' }), /EMAIL_NOT_CONFIGURED/);
    assert.equal(await turnstilePasses(envFor(fakeD1()), 'token'), false);
    assert.equal(await turnstilePasses(envFor(fakeD1(), { TURNSTILE_SECRET_KEY: 'k' }), ''), false);
  });

  it('generates url-safe random tokens', () => {
    const a = newToken();
    assert.ok(a.length >= 40);
    assert.ok(!/[+/=]/.test(a));
    assert.notEqual(a, newToken());
  });
});
