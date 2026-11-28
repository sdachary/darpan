// Darpan Worker-native auth routes — pilot for acharylab-infrastructure#22.
// Enabled by AUTH_MODE=worker; unset keeps the Better-Auth proxy (instant rollback).
// CORS is handled here because the feature flag bypasses Hono's CORS middleware.
import {
  resolveApp, createUser, getUserByEmail, getUserById, getCredential,
  verifyPassword, createSession, getSession, deleteSession,
  setSessionCookie, clearSessionCookie, readSessionCookie,
  issueMagicLink, verifyMagicLink, setVerified, setPassword, sendEmail, newToken,
} from './worker-auth.mjs';

const APP = 'darpan';

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const origins = Object.values(JSON.parse(env.APP_ORIGINS || '{}'));
  if (!origin || !origins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  };
}

function reply(request, env, body, status = 200, extra = {}) {
  const h = new Headers({ ...corsHeaders(request, env), ...extra });
  if (!h.has('Content-Type')) h.set('Content-Type', 'application/json');
  return new Response(JSON.stringify(body), { status, headers: h });
}

function redirect(request, env, location, extra = {}) {
  return new Response(null, { status: 302, headers: { ...corsHeaders(request, env), Location: location, ...extra } });
}

export async function handleWorkerAuth(request, env) {
  const url = new URL(request.url);
  // Better-Auth and its clients use several aliases for the same operations;
  // accept them so the existing UI keeps working during the cutover.
  const aliases = {
    '/auth/v2/request-password-reset': '/auth/v2/forget-password',
    '/auth/v2/forgot-password': '/auth/v2/forget-password',
    '/auth/v2/get-session': '/auth/v2/session',
    '/auth/v2/sign-in': '/auth/v2/sign-in/email',
    '/auth/v2/sign-up': '/auth/v2/sign-up/email',
    '/auth/v2/verify': '/auth/v2/verify-email',
  };
  const path = aliases[url.pathname] || url.pathname;
  const origin = env.APP_URL || 'https://darpan.vayalabs.in';

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders(request, env),
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  try {
    if (path === '/auth/v2/sign-up/email' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (body.website) return reply(request, env, { user: null, session: null }); // honeypot
      if (!body.email || !body.password || !body.name) {
        return reply(request, env, { message: 'email, password and name are required', code: 'VALIDATION_ERROR' }, 400);
      }
      const user = await createUser(env, APP, { email: body.email, name: body.name, password: body.password });
      if (!user) return reply(request, env, { message: 'Email already registered', code: 'CONFLICT' }, 409);
      const token = await createSession(env, APP, user.id);
      const headers = new Headers();
      setSessionCookie(headers, APP, token);
      const vt = await issueMagicLink(env, APP, user.email, 'verify');
      sendEmail(env, {
        to: user.email,
        subject: `Verify your ${APP} email`,
        // Landing page, not the API: the SPA confirms the token on an explicit
        // user action (POST). A GET here would be consumed by mail/link
        // prefetch before the user ever clicks (darpan#51).
        text: `Confirm your email: ${origin}/verify-email?token=${encodeURIComponent(vt)}`,
      }).catch((e) => console.error('[worker-auth] verify email failed', e.message));
      return reply(request, env, { user, session: { token: '' } }, 200, { 'Set-Cookie': headers.get('Set-Cookie') });
    }

    if (path === '/auth/v2/sign-in/email' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const user = await getUserByEmail(env, APP, body.email || '');
      const cred = user ? await getCredential(env, user.id) : null;
      if (!user || !cred || !(await verifyPassword(cred, body.password || ''))) {
        return reply(request, env, { message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }, 401);
      }
      const token = await createSession(env, APP, user.id);
      const headers = new Headers();
      setSessionCookie(headers, APP, token);
      return reply(request, env, { user, session: { token: '' } }, 200, { 'Set-Cookie': headers.get('Set-Cookie') });
    }

    if (path === '/auth/v2/session' && request.method === 'GET') {
      const token = readSessionCookie(request, APP);
      const session = await getSession(env, APP, token);
      if (!session) return reply(request, env, { session: null, user: null, app: APP });
      const user = await getUserById(env, APP, session.userId);
      return reply(request, env, { session: { token: token || '' }, user, app: APP });
    }

    if (path === '/auth/v2/sign-out' && request.method === 'POST') {
      await deleteSession(env, APP, readSessionCookie(request, APP));
      const headers = new Headers();
      clearSessionCookie(headers, APP);
      return reply(request, env, { success: true }, 200, { 'Set-Cookie': headers.get('Set-Cookie') });
    }

    if (path === '/auth/v2/forget-password' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const user = await getUserByEmail(env, APP, body.email || '');
      if (user) {
        const token = await issueMagicLink(env, APP, user.email, 'reset');
        sendEmail(env, {
          to: user.email,
          subject: `Reset your ${APP} password`,
          text: `Reset your password: ${origin}/reset-password?token=${encodeURIComponent(token)}`,
        }).catch((e) => console.error('[worker-auth] reset email failed', e.message));
      }
      return reply(request, env, { status: true }); // no enumeration
    }

    if (path === '/auth/v2/reset-password' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (!body.token || !body.newPassword) return reply(request, env, { message: 'token and newPassword required' }, 400);
      const email = await verifyMagicLink(env, APP, body.token, 'reset');
      const user = email ? await getUserByEmail(env, APP, email) : null;
      if (!user) return reply(request, env, { message: 'Invalid or expired reset token', code: 'INVALID_TOKEN' }, 400);
      await setPassword(env, APP, user.id, body.newPassword);
      return reply(request, env, { status: true });
    }

    if (path === '/auth/v2/magic-link/request' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const user = await getUserByEmail(env, APP, body.email || '');
      if (user) {
        const token = await issueMagicLink(env, APP, user.email, 'login');
        sendEmail(env, {
          to: user.email,
          subject: `Sign in to ${APP}`,
          // Landing page, not the API: the SPA exchanges the token on an
          // explicit user action (POST) so link prefetch cannot consume it.
          text: `Sign in: ${origin}/magic-link?token=${encodeURIComponent(token)}`,
        }).catch((e) => console.error('[worker-auth] login link failed', e.message));
      }
      return reply(request, env, { status: true });
    }

    if (path === '/auth/v2/magic-link/verify' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const token = body?.token;
      const email = token ? await verifyMagicLink(env, APP, token, 'login') : null;
      const user = email ? await getUserByEmail(env, APP, email) : null;
      if (!user) return reply(request, env, { status: false, message: 'Invalid or expired token' }, 400);
      const sessionToken = await createSession(env, APP, user.id);
      const h = new Headers();
      setSessionCookie(h, APP, sessionToken);
      return reply(request, env, { status: true, user }, 200, { 'Set-Cookie': h.get('Set-Cookie') });
    }

    // GET must never consume a single-use token: mail clients and browsers
    // prefetch link targets, which burned the token before the user clicked
    // (darpan#51). The SPA posts the token after an explicit user action.
    if (path === '/auth/v2/magic-link/verify' && request.method === 'GET') {
      return reply(request, env, { error: 'USE_POST', message: 'Magic link verification requires POST. GET is refused so link prefetch cannot consume the token.' }, 405);
    }

    if (path === '/auth/v2/verify-email' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const email = body?.token ? await verifyMagicLink(env, APP, body.token, 'verify') : null;
      if (!email) return reply(request, env, { status: false, message: 'Invalid or expired token' }, 400);
      await setVerified(env, APP, email);
      return reply(request, env, { status: true });
    }

    if (path === '/auth/v2/verify-email' && request.method === 'GET') {
      return reply(request, env, { error: 'USE_POST', message: 'Email verification requires POST. GET is refused so link prefetch cannot consume the token.' }, 405);
    }

    if (path === '/auth/v2/send-verification' && request.method === 'POST') {
      const session = await getSession(env, APP, readSessionCookie(request, APP));
      const user = session ? await getUserById(env, APP, session.userId) : null;
      if (!user) return reply(request, env, { error: 'UNAUTHORIZED' }, 401);
      const vt = await issueMagicLink(env, APP, user.email, 'verify');
      sendEmail(env, {
        to: user.email,
        subject: `Verify your ${APP} email`,
        // Landing page, not the API: the SPA confirms the token on an explicit
        // user action (POST). A GET here would be consumed by mail/link
        // prefetch before the user ever clicks (darpan#51).
        text: `Confirm your email: ${origin}/verify-email?token=${encodeURIComponent(vt)}`,
      }).catch((e) => console.error('[worker-auth] verify email failed', e.message));
      return reply(request, env, { status: true });
    }

    return reply(request, env, { error: 'NOT_FOUND', path }, 404);
  } catch (err) {
    console.error('[worker-auth]', err);
    return reply(request, env, { error: 'INTERNAL_ERROR', message: err.message }, 500);
  }
}
