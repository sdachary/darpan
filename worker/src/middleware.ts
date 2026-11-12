import type { Next } from 'hono';
import { checkKV } from './rate-limit';
import type { AppContext } from './types';

const APP_NAME = 'darpan';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// CSRF guard. Session cookies are rewritten to SameSite=None because the SPA
// (darpan.vayalabs.in) and this worker are different sites, so the browser will
// happily attach them to a forged cross-site POST. Checking Origin is what
// stops that. Requests without an Origin header (curl, server-to-server) pass
// through — they carry no ambient cookie authority.
export const originGuard = async (c: AppContext, next: Next) => {
  if (SAFE_METHODS.includes(c.req.method)) return await next();

  const origin = c.req.header('Origin');
  if (origin && origin !== c.env.APP_URL) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Cross-origin request rejected' } }, 403);
  }
  return await next();
};

// Echo the request origin for CORS, but only when it matches the canonical
// app URL — never reflect an arbitrary Origin.
function corsOrigin(c: AppContext): string {
  const origin = c.req.header('Origin');
  if (origin && origin === c.env.APP_URL) return origin;
  return c.env.APP_URL;
}

export const generalRateLimit = async (c: AppContext, next: Next) => {
  const ip = c.req.raw.headers.get('cf-connecting-ip') || 'unknown';
  const allowed = await checkKV(c.env, `general:${ip}`, 100, 60_000);
  if (!allowed) {
    return c.json({ error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Try again later.' } }, 429);
  }
  await next();
};

async function authBySessionCookie(c: AppContext): Promise<true | Response | null> {
  const cookieHeader = c.req.header('Cookie');
  const sessionToken = cookieHeader?.split(';').find((p: string) => p.trim().startsWith('better-auth.session_token='))?.split('=')[1];

  if (!sessionToken) return null;

  const BETTER_AUTH_URL = c.env.BETTER_AUTH_URL;
  if (!BETTER_AUTH_URL) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'BETTER_AUTH_URL not configured' } }, 500);
  }

  try {
    const sessionRes = await fetch(`${BETTER_AUTH_URL}/auth/v2/session`, {
      headers: {
        Cookie: `better-auth.session_token=${sessionToken}`,
      },
    });

    if (!sessionRes.ok) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid session' } }, 401);
    }

    const sessionData = await sessionRes.json<{ user?: { app?: string; email?: string }; data?: { user?: { app?: string; email?: string } } }>();
    const user = sessionData?.user || sessionData?.data?.user || null;

    if (!user) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: 'No user in session' } }, 401);
    }

    const userEmail = user.email;
    if (!userEmail) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: 'No email in session' } }, 401);
    }

    if (user.app && user.app !== APP_NAME) {
      return c.json({ error: { code: 'FORBIDDEN', message: `Access denied: this account is not registered with ${APP_NAME}.` } }, 403);
    }

    let dbUser = await c.env.DB.prepare('SELECT id, email FROM users WHERE email = ?').bind(userEmail).first<{ id: number; email: string }>();

    if (!dbUser) {
      const result = await c.env.DB.prepare('INSERT INTO users (email) VALUES (?)').bind(userEmail).run();
      dbUser = { id: result.meta.last_row_id, email: userEmail };
    }

    c.set('user', { userId: dbUser.id, email: dbUser.email });
    return true;
  } catch (err) {
    console.error('[auth] session validation failed:', err);
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Session validation failed' } }, 401);
  }
}

export const authMiddleware = async (c: AppContext, next: Next) => {
  const publicPaths = ['/api/v1/health', '/api/v1/privacy/dpo'];
  if (publicPaths.includes(c.req.path)) {
    await next();
    return;
  }

  const session = await authBySessionCookie(c);
  if (session === true) return await next();
  if (session) return session;

  return c.json({ error: { code: 'UNAUTHORIZED', message: 'Missing token' } }, 401);
};

function rewriteCookies(headers: Headers, setCookies: string[]) {
  for (const cookie of setCookies) {
    let modifiedCookie = cookie;
    modifiedCookie = modifiedCookie.replace(/SameSite=(Lax|Strict|None)/i, 'SameSite=None');
    if (!/;\s*Secure\b/i.test(modifiedCookie)) {
      modifiedCookie += '; Secure';
    }
    headers.append('Set-Cookie', modifiedCookie);
  }
}

function getSetCookie(res: Response): string[] {
  const hs = res.headers as Headers & { getSetCookie?: () => string[] };
  return hs.getSetCookie?.() ?? (res.headers.get('set-cookie') ? [res.headers.get('set-cookie') as string] : []);
}

const appCheckPaths = [
  '/auth/v2/sign-in/email',
  '/auth/v2/sign-up/email',
  '/auth/v2/session',
  '/auth/v2/verify',
];

async function appIsolationResponse(c: AppContext, response: Response, setCookies: string[]): Promise<Response | null> {
  const body = await response.json<{ user?: { app?: string }; data?: { user?: { app?: string } } }>();
  const user = body?.user || body?.data?.user || null;

  if (user && !user.app) user.app = APP_NAME;
  if (user && user.app !== APP_NAME) {
    return c.json({ error: { code: 'FORBIDDEN', message: `Access denied: this account is not registered with ${APP_NAME}.` } }, 403);
  }

  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  headers.set('Access-Control-Allow-Origin', corsOrigin(c));
  headers.set('Vary', 'Origin');
  rewriteCookies(headers, setCookies);

  return new Response(JSON.stringify(body), { status: response.status, headers });
}

// Bot honeypot: a hidden "website" field real users never fill in. Filled means
// a bot; answer with the same shape it would get on success and forward nothing.
const HONEYPOT_PATHS = ['/auth/v2/sign-in/email', '/auth/v2/sign-up/email', '/auth/v2/request-password-reset'];

// Better-Auth proxy — /auth/v2/*
export async function proxyBetterAuth(c: AppContext, _next: Next) {
  const reqPath = c.req.path;
  const BETTER_AUTH_URL = c.env.BETTER_AUTH_URL;

  if (!BETTER_AUTH_URL) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'BETTER_AUTH_URL not configured' } }, 500);
  }

  const targetPath = reqPath.replace(/^\/auth\/v2/, '/api/auth');
  const targetUrl = `${BETTER_AUTH_URL}${targetPath}${new URL(c.req.url).search}`;

  const forwardHeaders = new Headers(c.req.raw.headers);
  forwardHeaders.delete('host');
  // Set x-app-name so Better-Auth knows which app this request is for
  forwardHeaders.set('x-app-name', APP_NAME);
  // Forward Origin for Better-Auth app derivation (via hostname map)
  const origin = c.req.header('Origin');
  if (origin) forwardHeaders.set('Origin', origin);

  const rawBody = c.req.method === 'GET' || c.req.method === 'HEAD' ? null : await c.req.text();

  if (rawBody && HONEYPOT_PATHS.includes(reqPath)) {
    try {
      const parsed = JSON.parse(rawBody) as { website?: unknown };
      if (typeof parsed.website === 'string' && parsed.website.trim() !== '') {
        console.log(JSON.stringify({ action: 'honeypot', path: reqPath }));
        return c.json(reqPath === '/auth/v2/request-password-reset' ? { status: true } : { user: null, session: null, token: null });
      }
    } catch {
      // Not JSON — let the auth server produce the real error.
    }
  }

  try {
    const response = await fetch(targetUrl, {
      method: c.req.method,
      headers: forwardHeaders,
      body: rawBody,
      redirect: 'follow',
    });

    const setCookies = getSetCookie(response);
    const isAppCheck = appCheckPaths.some((p) => reqPath === p || reqPath.startsWith(p));

    if (isAppCheck && response.ok && response.headers.get('content-type')?.includes('json')) {
      const isolationRes = await appIsolationResponse(c, response, setCookies);
      if (isolationRes) return isolationRes;
    }

    const headers = new Headers(response.headers);
    headers.delete('set-cookie');
    headers.set('Access-Control-Allow-Origin', corsOrigin(c));
    headers.set('Vary', 'Origin');

    rewriteCookies(headers, setCookies);

    if (reqPath === '/auth/v2/sign-out') {
      const clearOpts = 'Max-Age=0; Path=/; SameSite=None; Secure';
      headers.append('Set-Cookie', `darpan_token=; ${clearOpts}`);
      headers.append('Set-Cookie', `better-auth.session_token=; ${clearOpts}`);
    }

    return new Response(response.body, { status: response.status, headers });
  } catch {
    return c.json({ error: { code: 'BAD_GATEWAY', message: 'Auth server unreachable' } }, 502);
  }
}