// Darpan Worker-native auth routes — pilot for acharylab-infrastructure#22.
// Enabled by AUTH_MODE=worker; until then /auth/v2/* keeps proxying Better-Auth,
// so the cutover is a single env flip with an instant rollback.
import {
  resolveApp, createUser, getUserByEmail, getUserById, getCredential,
  verifyPassword, createSession, getSession, deleteSession,
  setSessionCookie, clearSessionCookie, readSessionCookie,
  issueMagicLink, verifyMagicLink, setVerified, setPassword, sendEmail, newToken,
} from './worker-auth.mjs';

const APP = 'darpan';
const json = (body, status = 200, headers = {}) => {
  const h = headers instanceof Headers ? headers : new Headers(headers);
  if (!h.has('Content-Type')) h.set('Content-Type', 'application/json');
  return new Response(JSON.stringify(body), { status, headers: h });
};

export async function handleWorkerAuth(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const app = resolveApp(request, env) || APP;
  const origin = env.APP_URL || 'https://darpan.vayalabs.in';

  try {
    // ---- sign-up -----------------------------------------------------------
    if (path === '/auth/v2/sign-up/email' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      // Honeypot: bots fill the hidden field; real browsers never do.
      if (body.website) return json({ user: null, session: null }, 200);
      if (!body.email || !body.password || !body.name) {
        return json({ message: 'email, password and name are required', code: 'VALIDATION_ERROR' }, 400);
      }
      const user = await createUser(env, APP, { email: body.email, name: body.name, password: body.password });
      if (!user) return json({ message: 'Email already registered', code: 'CONFLICT' }, 409);
      const token = await createSession(env, APP, user.id);
      const headers = new Headers({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
      setSessionCookie(headers, APP, token);
      // Non-blocking verification email.
      const vt = await issueMagicLink(env, APP, user.email, 'verify');
      sendEmail(env, {
        to: user.email,
        subject: `Verify your ${APP} email`,
        text: `Confirm your email: ${origin}/auth/v2/verify-email?token=${encodeURIComponent(vt)}`,
      }).catch((e) => console.error('[worker-auth] verify email failed', e.message));
      return json({ user, session: { token: '' } }, 200, headers);
    }

    // ---- sign-in -----------------------------------------------------------
    if (path === '/auth/v2/sign-in/email' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const user = await getUserByEmail(env, APP, body.email || '');
      const cred = user ? await getCredential(env, user.id) : null;
      if (!user || !cred || !(await verifyPassword(cred, body.password || ''))) {
        return json({ message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }, 401);
      }
      const token = await createSession(env, APP, user.id);
      const headers = new Headers({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
      setSessionCookie(headers, APP, token);
      return json({ user, session: { token: '' } }, 200, headers);
    }

    // ---- session -----------------------------------------------------------
    if (path === '/auth/v2/session' && request.method === 'GET') {
      const token = readSessionCookie(request, APP);
      const session = await getSession(env, APP, token);
      if (!session) return json({ session: null, user: null, app: APP });
      const user = await getUserById(env, APP, session.userId);
      return json({ session: { token: token || '' }, user, app: APP });
    }

    // ---- sign-out ----------------------------------------------------------
    if (path === '/auth/v2/sign-out' && request.method === 'POST') {
      await deleteSession(env, APP, readSessionCookie(request, APP));
      const headers = new Headers({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
      clearSessionCookie(headers, APP);
      return json({ success: true }, 200, headers);
    }

    // ---- forgot / reset ----------------------------------------------------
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
      // Identical response for known and unknown addresses (no enumeration).
      return json({ status: true });
    }

    if (path === '/auth/v2/reset-password' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (!body.token || !body.newPassword) return json({ message: 'token and newPassword required' }, 400);
      const email = await verifyMagicLink(env, APP, body.token, 'reset');
      if (!email) return json({ message: 'Invalid or expired reset token', code: 'INVALID_TOKEN' }, 400);
      const user = await getUserByEmail(env, APP, email);
      if (!user) return json({ message: 'Invalid or expired reset token', code: 'INVALID_TOKEN' }, 400);
      await setPassword(env, APP, user.id, body.newPassword);
      return json({ status: true });
    }

    // ---- passwordless sign-in (used to migrate users off Better-Auth) -------
    if (path === '/auth/v2/magic-link/request' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const user = await getUserByEmail(env, APP, body.email || '');
      if (user) {
        const token = await issueMagicLink(env, APP, user.email, 'login');
        sendEmail(env, {
          to: user.email,
          subject: `Sign in to ${APP}`,
          text: `Sign in: ${origin}/auth/v2/magic-link/verify?token=${encodeURIComponent(token)}`,
        }).catch((e) => console.error('[worker-auth] login link failed', e.message));
      }
      return json({ status: true }); // identical for known/unknown addresses
    }

    if (path === '/auth/v2/magic-link/verify' && request.method === 'GET') {
      const token = url.searchParams.get('token');
      const email = token ? await verifyMagicLink(env, APP, token, 'login') : null;
      const user = email ? await getUserByEmail(env, APP, email) : null;
      if (!user) return Response.redirect(`${origin}/login?verify=invalid`, 302);
      const sessionToken = await createSession(env, APP, user.id);
      const headers = new Headers({ Location: `${origin}/` });
      setSessionCookie(headers, APP, sessionToken);
      return new Response(null, { status: 302, headers });
    }

    // ---- verification link -------------------------------------------------
    if (path === '/auth/v2/verify-email' && request.method === 'GET') {
      const token = url.searchParams.get('token');
      const email = token ? await verifyMagicLink(env, APP, token, 'verify') : null;
      if (!email) return Response.redirect(`${origin}/login?verify=invalid`, 302);
      await setVerified(env, APP, email);
      return Response.redirect(`${origin}/login?verified=1`, 302);
    }

    // ---- resend verification -----------------------------------------------
    if (path === '/auth/v2/send-verification' && request.method === 'POST') {
      const token = readSessionCookie(request, APP);
      const session = await getSession(env, APP, token);
      const user = session ? await getUserById(env, APP, session.userId) : null;
      if (!user) return json({ error: 'UNAUTHORIZED' }, 401);
      const vt = await issueMagicLink(env, APP, user.email, 'verify');
      sendEmail(env, {
        to: user.email,
        subject: `Verify your ${APP} email`,
        text: `Confirm your email: ${origin}/auth/v2/verify-email?token=${encodeURIComponent(vt)}`,
      }).catch((e) => console.error('[worker-auth] verify email failed', e.message));
      return json({ status: true });
    }

    return json({ error: 'NOT_FOUND', path }, 404);
  } catch (err) {
    console.error('[worker-auth]', err);
    return json({ error: 'INTERNAL_ERROR', message: err.message }, 500);
  }
}
