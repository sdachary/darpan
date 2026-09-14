import { Hono } from 'hono';
import { z } from 'zod';
import { generateToken, hashPassword, verifyPassword, generateResetToken, verifyResetToken } from '../auth';
import { rateLimitAuth } from '../middleware';
import type { AppContext } from '../types';

const passwordSchema = z.string().min(12, 'Password must be at least 12 characters').regex(/[A-Z]/, 'Must contain uppercase letter').regex(/[a-z]/, 'Must contain lowercase letter').regex(/[0-9]/, 'Must contain number').regex(/[!@#$%^&*]/, 'Must contain special character (!@#$%^&*)');

const authSchema = z.object({
  email: z.string().email().max(255),
  password: passwordSchema,
});

const authRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

authRoutes.get('/auth/google/url', async (c) => {
  const clientId = c.env.GOOGLE_CLIENT_ID;
  if (!clientId) return c.json({ error: { code: 'CONFIG_ERROR', message: 'Google OAuth not configured' } }, 500);

  const baseUrl = c.env.APP_URL || c.req.url;
  const redirectUri = new URL('/api/v1/auth/google/callback', baseUrl).toString();

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'email profile');
  authUrl.searchParams.set('access_type', 'online');
  authUrl.searchParams.set('prompt', 'consent');

  return c.json({ data: { url: authUrl.toString() } });
});

authRoutes.get('/auth/google/callback', async (c) => {
  const code = c.req.query('code');
  if (!code) return c.json({ error: { code: 'BAD_REQUEST', message: 'No code provided' } }, 400);

  const clientId = c.env.GOOGLE_CLIENT_ID;
  const clientSecret = c.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'Google OAuth not configured' } }, 500);
  }

  const baseUrl = c.env.APP_URL || c.req.url;
  const redirectUri = new URL('/api/v1/auth/google/callback', baseUrl).toString();

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }).toString(),
  });

  if (!tokenRes.ok) return c.json({ error: { code: 'AUTH_ERROR', message: 'Failed to exchange token' } }, 400);
  const tokenData = await tokenRes.json<{ access_token: string }>();

  const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) return c.json({ error: { code: 'AUTH_ERROR', message: 'Failed to fetch user profile' } }, 400);
  const userData = await userRes.json<{ id: string; email: string }>();

  let user = await c.env.DB.prepare(
    'SELECT id, email FROM users WHERE email = ? OR google_id = ?'
  ).bind(userData.email, userData.id).first<{ id: number; email: string }>();

  if (!user) {
    const result = await c.env.DB.prepare(
      'INSERT INTO users (email, google_id) VALUES (?, ?)'
    ).bind(userData.email, userData.id).run();
    user = { id: result.meta.last_row_id, email: userData.email };
  } else {
    await c.env.DB.prepare(
      'UPDATE users SET google_id = ? WHERE id = ? AND google_id IS NULL'
    ).bind(userData.id, user.id).run();
  }

  const token = await generateToken(user.id, user.email, c.env);
  const appUrl = (c.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const cookieOpts = `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`;
  c.header('Set-Cookie', `darpan_token=${token}; ${cookieOpts}`);

  return c.redirect(`${appUrl}/login?token=${token}`);
});

authRoutes.post('/auth/login', rateLimitAuth, async (c) => {
  const body = await c.req.json();
  const { email, password } = authSchema.parse(body);

  const user = await c.env.DB.prepare(
    'SELECT id, email, password FROM users WHERE email = ?'
  ).bind(email).first<{ id: number; email: string; password: string | null }>();

  if (!user || !user.password || !(await verifyPassword(password, user.password))) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } }, 401);
  }

  const token = await generateToken(user.id, user.email, c.env);
  const cookieOpts = `HttpOnly${c.env.ENVIRONMENT === 'production' ? '; Secure' : ''}; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`;
  c.header('Set-Cookie', `darpan_token=${token}; ${cookieOpts}`);
  return c.json({ data: { token, user: { id: user.id, email: user.email } } });
});

authRoutes.post('/auth/forgot-password', rateLimitAuth, async (c) => {
  const body = await c.req.json();
  const email = z.string().email().parse(body.email);

  const user = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (!user) return c.json({ error: { code: 'NOT_FOUND', message: 'No account found with that email' } }, 404);

  const token = await generateResetToken(email, c.env);
  const appUrl = (c.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetLink = `${appUrl}/reset-password?token=${token}`;

  return c.json({ data: { message: 'Reset link generated', resetLink } });
});

authRoutes.post('/auth/reset-password', async (c) => {
  const body = await c.req.json();
  const { token, password } = z.object({
    token: z.string(),
    password: z.string().min(12).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/).regex(/[!@#$%^&*]/),
  }).parse(body);

  const email = await verifyResetToken(token, c.env);
  const hashed = await hashPassword(password);
  await c.env.DB.prepare('UPDATE users SET password = ? WHERE email = ?').bind(hashed, email).run();

  return c.json({ data: { message: 'Password updated successfully' } });
});

authRoutes.post('/auth/register', rateLimitAuth, async (c) => {
  const body = await c.req.json();
  const { email, password } = authSchema.parse(body);

  const existing = await c.env.DB.prepare(
    'SELECT id FROM users WHERE email = ?'
  ).bind(email).first();

  if (existing) {
    return c.json({ error: { code: 'CONFLICT', message: 'Email already registered' } }, 409);
  }

  const hashedPassword = await hashPassword(password);
  const result = await c.env.DB.prepare(
    'INSERT INTO users (email, password) VALUES (?, ?)'
  ).bind(email, hashedPassword).run();

  const userId = result.meta.last_row_id;
  const token = await generateToken(userId, email, c.env);
  const cookieOpts = `HttpOnly${c.env.ENVIRONMENT === 'production' ? '; Secure' : ''}; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`;
  c.header('Set-Cookie', `darpan_token=${token}; ${cookieOpts}`);
  return c.json({ data: { token, user: { id: userId, email } } }, 201);
});

export default authRoutes;
