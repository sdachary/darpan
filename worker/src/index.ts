import { Hono } from 'hono';
import type { Context, Next } from 'hono';
import { swaggerUI } from '@hono/swagger-ui';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { z } from 'zod';

type AppContext = Context<{ Bindings: Env; Variables: Variables }>;
import { generateToken, verifyToken, hashPassword, verifyPassword, generateResetToken, verifyResetToken } from './auth';
import { checkKV } from './rate-limit';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  GEMINI_API_KEY: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
  JWT_SECRET: string;
  BETTER_AUTH_URL: string;
  ENVIRONMENT: string;
}

type Variables = {
  user: { userId: number; email: string };
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

const APP_NAME = 'darpan';

// Better-Auth proxy — /auth/v2/*
async function proxyBetterAuth(c: AppContext, _next: Next) {
  const reqPath = c.req.path;
  const search = new URL(c.req.url).search;
  const BETTER_AUTH_URL = c.env.BETTER_AUTH_URL;

  if (!BETTER_AUTH_URL) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'BETTER_AUTH_URL not configured' } }, 500);
  }

  const targetPath = reqPath.replace(/^\/auth\/v2/, '/api/auth');
  const targetUrl = `${BETTER_AUTH_URL}${targetPath}${search}`;

  // Forward headers, remove host
  const forwardHeaders = new Headers(c.req.raw.headers);
  forwardHeaders.delete('host');

  try {
    const response = await fetch(targetUrl, {
      method: c.req.method,
      headers: forwardHeaders,
      body: c.req.method === 'GET' || c.req.method === 'HEAD' ? null : await c.req.raw.arrayBuffer(),
      redirect: 'follow',
    });

    // Collect all Set-Cookie headers (multiple cookies = separate headers)
    const getSetCookie = (res: Response): string[] => {
      const hs = res.headers as Headers & { getSetCookie?: () => string[] };
      return hs.getSetCookie?.() ?? (res.headers.get('set-cookie') ? [res.headers.get('set-cookie') as string] : []);
    };
    const setCookies = getSetCookie(response);

    // App isolation check paths
    const appCheckPaths = [
      '/auth/v2/sign-in/email',
      '/auth/v2/sign-up/email',
      '/auth/v2/session',
      '/auth/v2/verify',
    ];

    const shouldCheckApp = appCheckPaths.some((p) => reqPath === p || reqPath.startsWith(p));

    if (shouldCheckApp && response.ok && response.headers.get('content-type')?.includes('json')) {
      const body = await response.json<{ user?: { app?: string }; data?: { user?: { app?: string } } }>();
      const user = body?.user || body?.data?.user || null;

      if (user && !user.app) user.app = APP_NAME;
      if (user && user.app !== APP_NAME) {
        return c.json({ error: { code: 'FORBIDDEN', message: `Access denied: this account is not registered with ${APP_NAME}.` } }, 403);
      }

      // Rewrite Set-Cookie for cross-site (SameSite=None; Secure)
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      headers.set('Access-Control-Allow-Origin', c.env.APP_URL);
      headers.set('Vary', 'Origin');

      for (const cookie of setCookies) {
        let modifiedCookie = cookie;
        // Replace SameSite=Lax|Strict|None with SameSite=None
        modifiedCookie = modifiedCookie.replace(/SameSite=(Lax|Strict|None)/i, 'SameSite=None');
        // Add Secure if missing
        if (!/;\s*Secure\b/i.test(modifiedCookie)) {
          modifiedCookie += '; Secure';
        }
        headers.append('Set-Cookie', modifiedCookie);
      }

      return new Response(JSON.stringify(body), { status: response.status, headers });
    }

    // For other paths (including sign-out), just forward
    const headers = new Headers(response.headers);
    headers.delete('set-cookie');
    headers.set('Access-Control-Allow-Origin', c.env.APP_URL);
    headers.set('Vary', 'Origin');

    // Rewrite Set-Cookie for cross-site
    for (const cookie of setCookies) {
      let modifiedCookie = cookie;
      modifiedCookie = modifiedCookie.replace(/SameSite=(Lax|Strict|None)/i, 'SameSite=None');
      if (!/;\s*Secure\b/i.test(modifiedCookie)) {
        modifiedCookie += '; Secure';
      }
      headers.append('Set-Cookie', modifiedCookie);
    }

    // Sign-out: also clear darpan_token and better-auth.session_token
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

// Logger
app.use('*', logger());

// CORS middleware
app.use('*', async (c, next) => {
  const appUrl = c.env.APP_URL;
  if (!appUrl) {
    console.error('APP_URL not configured. Rejecting request for security.');
    return c.json({ error: 'Server not configured properly' }, 500);
  }
  return cors({
    origin: appUrl,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })(c, next);
});

// Remove X-Powered-By header
app.use('*', async (c, next) => {
  await next();
  c.header('X-Powered-By', '');
});

// General rate limit middleware (100 req/min per IP)
const generalRateLimit = async (c: AppContext, next: Next) => {
  const ip = c.req.raw.headers.get('cf-connecting-ip') || 'unknown';
  const allowed = await checkKV(c.env, `general:${ip}`, 100, 60_000);
  if (!allowed) {
    return c.json({ error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Try again later.' } }, 429);
  }
  await next();
};

app.use('*', generalRateLimit);

// Rate limit middleware
const rateLimitAuth = async (c: AppContext, next: Next) => {
  const ip = c.req.raw.headers.get('cf-connecting-ip') || 'unknown';
  const allowed = await checkKV(c.env, `auth:${ip}`, 5, 900_000);
  if (!allowed) {
    return c.json({ error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many auth attempts. Try again in 15 minutes.' } }, 429);
  }
  await next();
};

// Auth middleware (v1) — dual mode: legacy JWT (darpan_token) OR Better-Auth cookie session
const authMiddleware = async (c: AppContext, next: Next) => {
  const publicPaths = ['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/health',   '/api/v1/auth/google/url', '/api/v1/auth/google/callback', '/api/v1/privacy/dpo', '/api/v1/auth/forgot-password', '/api/v1/auth/reset-password'];
  if (publicPaths.includes(c.req.path)) {
    await next();
    return;
  }

  // 1. Try legacy Authorization: Bearer <JWT> or darpan_token cookie
  const authHeader = c.req.header('Authorization');
  const cookieToken = c.req.header('Cookie')?.split(';').find((p: string) => p.trim().startsWith('darpan_token='))?.split('=')[1];
  const legacyToken = authHeader?.replace('Bearer ', '') || cookieToken;

  if (legacyToken) {
    try {
      const user = await verifyToken(legacyToken, c.env);
      c.set('user', user);
      await next();
      return;
    } catch {
      // Legacy token invalid/expired — fall through to cookie session check
    }
  }

  // 2. Try Better-Auth cookie session (better-auth.session_token)
  const cookieHeader = c.req.header('Cookie');
  const sessionToken = cookieHeader?.split(';').find((p: string) => p.trim().startsWith('better-auth.session_token='))?.split('=')[1];

  if (sessionToken) {
    const BETTER_AUTH_URL = c.env.BETTER_AUTH_URL;
    if (!BETTER_AUTH_URL) {
      return c.json({ error: { code: 'CONFIG_ERROR', message: 'BETTER_AUTH_URL not configured' } }, 500);
    }

    try {
      // Forward the cookie to Better-Auth /session endpoint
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

      // App isolation: reject if user.app !== 'darpan'
      if (user.app && user.app !== APP_NAME) {
        return c.json({ error: { code: 'FORBIDDEN', message: `Access denied: this account is not registered with ${APP_NAME}.` } }, 403);
      }

      // Upsert user in D1 by email
      let dbUser = await c.env.DB.prepare('SELECT id, email FROM users WHERE email = ?').bind(userEmail).first<{ id: number; email: string }>();

      if (!dbUser) {
        const result = await c.env.DB.prepare('INSERT INTO users (email) VALUES (?)').bind(userEmail).run();
        dbUser = { id: result.meta.last_row_id, email: userEmail };
      }

      c.set('user', { userId: dbUser.id, email: dbUser.email });
      await next();
      return;
    } catch (err) {
      console.error('[auth] session validation failed:', err);
      return c.json({ error: { code: 'UNAUTHORIZED', message: 'Session validation failed' } }, 401);
    }
  }

  // 3. No valid auth found
  return c.json({ error: { code: 'UNAUTHORIZED', message: 'Missing token' } }, 401);
};

// Mount Better-Auth proxy BEFORE /api/v1 so it's not gated by authMiddleware
app.all('/auth/v2/*', proxyBetterAuth);

const v1 = new Hono<{ Bindings: Env; Variables: Variables }>();
v1.use('*', authMiddleware);

// Error handling
app.onError((err, c) => {
  const isDev = c.env.ENVIRONMENT === 'development';
  console.error(`[${c.req.method}] ${c.req.url} - Error:`, err);
  
  if (err instanceof z.ZodError) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Input validation failed', details: err.issues } }, 400);
  }
  
  // Only show detailed error in dev
  const message = isDev ? err.message : 'Internal server error';
  return c.json({ error: { code: 'INTERNAL_ERROR', message } }, 500);
});

// Swagger UI
app.get('/api/docs', swaggerUI({ url: '/api/v1/openapi.json' }));
v1.get('/openapi.json', (c) => {
  return c.json({
    openapi: '3.0.0',
    info: { title: 'Darpan API', version: '1.0.0', description: 'Social media AI analytics — DPDP compliant' },
    servers: [{ url: '/api/v1' }],
    paths: {
      '/health': { get: { summary: 'Health check', responses: { '200': { description: 'OK' } } } },
      '/auth/login': { post: { summary: 'Login', responses: { '200': { description: 'Success' } } } },
      '/auth/register': { post: { summary: 'Register', responses: { '201': { description: 'Created' } } } },
      '/profiles': { 
        get: { summary: 'Get profiles (paginated)', responses: { '200': { description: 'Success' } } },
        post: { summary: 'Create profile', responses: { '201': { description: 'Created' } } }
      },
      '/audits/{profileId}': { get: { summary: 'Get latest audit', parameters: [{name: 'profileId', in: 'path', required: true}], responses: { '200': { description: 'Success' } } } },
      '/audits': { post: { summary: 'Create audit', responses: { '201': { description: 'Created' } } } },
      '/ai/analyze': { post: { summary: 'AI Analysis', responses: { '200': { description: 'Success' } } } },
      '/create-checkout-session': { post: { summary: 'Stripe Checkout', responses: { '200': { description: 'Success' } } } },
      '/scheduled-scans': {
        get: { summary: 'List scheduled scans', responses: { '200': { description: 'Success' } } },
        post: { summary: 'Create scheduled scan', responses: { '201': { description: 'Created' } } }
      },
      '/scheduled-scans/{id}': { delete: { summary: 'Delete scheduled scan', responses: { '200': { description: 'Success' } } } }
    }
  });
});

// Health Check
v1.get('/health', (c) => c.json({ data: { status: 'ok' } }));

// Auth Endpoints
const passwordSchema = z.string().min(12, 'Password must be at least 12 characters').regex(/[A-Z]/, 'Must contain uppercase letter').regex(/[a-z]/, 'Must contain lowercase letter').regex(/[0-9]/, 'Must contain number').regex(/[!@#$%^&*]/, 'Must contain special character (!@#$%^&*)');

const authSchema = z.object({
  email: z.string().email().max(255),
  password: passwordSchema,
});

v1.get('/auth/google/url', async (c) => {
  const clientId = c.env.GOOGLE_CLIENT_ID;
  if (!clientId) return c.json({ error: { code: 'CONFIG_ERROR', message: 'Google OAuth not configured' } }, 500);

  // Use explicit URL from config if possible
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

v1.get('/auth/google/callback', async (c) => {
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

v1.post('/auth/login', rateLimitAuth, async (c) => {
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

v1.post('/auth/forgot-password', rateLimitAuth, async (c) => {
  const body = await c.req.json();
  const email = z.string().email().parse(body.email);

  const user = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (!user) return c.json({ error: { code: 'NOT_FOUND', message: 'No account found with that email' } }, 404);

  const token = await generateResetToken(email, c.env);
  const appUrl = (c.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetLink = `${appUrl}/reset-password?token=${token}`;

  return c.json({ data: { message: 'Reset link generated', resetLink } });
});

v1.post('/auth/reset-password', async (c) => {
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

v1.post('/auth/register', rateLimitAuth, async (c) => {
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

// Profiles
const profileSchema = z.object({
  platform: z.string(),
  handle: z.string(),
  profile_url: z.string().optional(),
  followers: z.number().optional(),
  following: z.number().optional(),
  total_posts: z.number().optional(),
  engagement_rate: z.number().optional(),
});

function sanitizeProfile(data: z.infer<typeof profileSchema>): z.infer<typeof profileSchema> {
  const sanitize = (s: string) => s.replace(/[<>"'&]/g, c => ({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#x27;','&':'&amp;'})[c]||c).replace(/<[^>]*>/g, '');
  const safeUrl = (url: string) => { try { const p = new URL(url); return ['http:','https:'].includes(p.protocol) ? p.toString() : null; } catch { return null; }};
  return {
    platform: sanitize(data.platform),
    handle: sanitize(data.handle),
    profile_url: data.profile_url ? (safeUrl(data.profile_url) || '') : undefined,
    followers: data.followers,
    following: data.following,
    total_posts: data.total_posts,
    engagement_rate: data.engagement_rate,
  };
}

v1.get('/profiles', async (c) => {
  const user = c.get('user');
  const page = parseInt(c.req.query('page') || '1');
  const limit = Math.min(parseInt(c.req.query('limit') || '20'), 100);
  const offset = (page - 1) * limit;

  const { results } = await c.env.DB.prepare(
    'SELECT * FROM profiles WHERE user_id = ? LIMIT ? OFFSET ?'
  ).bind(user.userId, limit, offset).all();

  const countResult = await c.env.DB.prepare(
    'SELECT COUNT(*) as count FROM profiles WHERE user_id = ?'
  ).bind(user.userId).first<{ count: number }>();
  const count = countResult?.count ?? 0;

  return c.json({
    data: results,
    pagination: { page, limit, total: count, hasMore: (offset + limit) < count }
  });
});

v1.post('/profiles', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = sanitizeProfile(profileSchema.parse(body));

  const result = await c.env.DB.prepare(
    `INSERT INTO profiles (user_id, platform, handle, profile_url, followers, following, total_posts, engagement_rate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    user.userId,
    data.platform,
    data.handle,
    data.profile_url || '',
    data.followers || 0,
    data.following || 0,
    data.total_posts || 0,
    data.engagement_rate || 0
  ).run();

  return c.json({ data: { id: result.meta.last_row_id } }, 201);
});

// Audits
v1.get('/audits/:profileId', async (c) => {
  const { profileId } = c.req.param();
  const user = c.get('user');
  
  const audit = await c.env.DB.prepare(
    'SELECT * FROM audits WHERE profile_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).bind(profileId, user.userId).first();
  
  return c.json({ data: audit });
});

const auditSchema = z.object({
  profileId: z.coerce.number(),
  data: z.any(),
});

v1.post('/audits', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const { profileId, data } = auditSchema.parse(body);

  const result = await c.env.DB.prepare(
    'INSERT INTO audits (profile_id, user_id, data) VALUES (?, ?, ?)'
  ).bind(profileId, user.userId, JSON.stringify(data)).run();

  const auditId = result.meta.last_row_id;
  await c.env.DB.prepare(
    'UPDATE profiles SET last_analysis_id = ? WHERE id = ? AND user_id = ?'
  ).bind(auditId, profileId, user.userId).run();

  return c.json({ data: { id: auditId } }, 201);
});

// AI Analysis — accepts both legacy {prompt, systemInstruction} and frontend {platform, handle, stats}
const analyzeSchema = z.object({
  prompt: z.string().optional(),
  systemInstruction: z.string().optional(),
  platform: z.string().optional(),
  handle: z.string().optional(),
  stats: z.any().optional(),
});

v1.post('/ai/analyze', async (c) => {
  const body = await c.req.json();
  const parsed = analyzeSchema.parse(body);
  const prompt = parsed.prompt || `Analyze the social media presence of ${parsed.platform || 'unknown'} account @${parsed.handle || 'unknown'}. Profile data: ${JSON.stringify(parsed.stats || {})}. Provide a detailed audit covering follower engagement, content quality, posting consistency, brand alignment, growth opportunities, and actionable recommendations. Format the response as JSON with these sections: overview, engagement_metrics, content_quality, posting_consistency, brand_alignment, growth_opportunities, recommendations, moodboard, hashtags, keywords.`;
  const systemInstruction = parsed.systemInstruction || 'You are a social media audit expert. Analyze the provided profile data and return a structured JSON audit.';
  const apiKey = c.env.GEMINI_API_KEY;

  if (!apiKey) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'Gemini API Key not configured' } }, 500);
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`,
    {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey 
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    return c.json({ error: { code: 'AI_SERVICE_ERROR', message: errText } }, 502);
  }

  const data = await response.json<{
    candidates: { content: { parts: { text: string }[] } }[];
  }>();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  return c.json({ data: JSON.parse(text) });
});

// DPDP Consent Management
const consentFeatureSchema = z.object({
  feature: z.string().min(1).max(100),
  granted: z.boolean(),
});

v1.post('/consent', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const { feature, granted } = consentFeatureSchema.parse(body);

  if (granted) {
    await c.env.DB.prepare(
      'INSERT INTO consent_records (user_id, feature, granted) VALUES (?, ?, 1) ON CONFLICT DO NOTHING'
    ).bind(user.userId, feature).run();
  } else {
    await c.env.DB.prepare(
      'UPDATE consent_records SET granted = 0, revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND feature = ?'
    ).bind(user.userId, feature).run();
  }

  return c.json({ data: { feature, granted } });
});

v1.get('/consent', async (c) => {
  const user = c.get('user');
  const { results } = await c.env.DB.prepare(
    'SELECT feature, granted, granted_at, revoked_at FROM consent_records WHERE user_id = ?'
  ).bind(user.userId).all();
  return c.json({ data: results });
});

// Data Export
v1.post('/account/export', async (c) => {
  const user = c.get('user');

  const userData = await c.env.DB.prepare(
    'SELECT id, email, subscription_plan, created_at FROM users WHERE id = ?'
  ).bind(user.userId).first();

  const profiles = await c.env.DB.prepare(
    'SELECT * FROM profiles WHERE user_id = ?'
  ).bind(user.userId).all();

  const audits = await c.env.DB.prepare(
    'SELECT * FROM audits WHERE user_id = ?'
  ).bind(user.userId).all();

  const consents = await c.env.DB.prepare(
    'SELECT feature, granted, granted_at, revoked_at FROM consent_records WHERE user_id = ?'
  ).bind(user.userId).all();

  return c.json({
    data: {
      exported_at: new Date().toISOString(),
      user: userData,
      profiles: profiles.results,
      audits: audits.results,
      consents: consents.results,
    }
  });
});

// Account Deletion (Erasure — 30-day grace period per DPDP Section 12)
v1.post('/account/delete', async (c) => {
  const user = c.get('user');

  const existing = await c.env.DB.prepare(
    'SELECT id FROM deletion_requests WHERE user_id = ? AND status = ?'
  ).bind(user.userId, 'pending').first();

  if (existing) {
    return c.json({ error: { code: 'CONFLICT', message: 'Deletion request already pending' } }, 409);
  }

  await c.env.DB.prepare(
    'INSERT INTO deletion_requests (user_id, status) VALUES (?, ?)'
  ).bind(user.userId, 'pending').run();

  return c.json({
    data: {
      message: 'Deletion request received. Your account will be permanently deleted after a 30-day cooling period. You may cancel this request anytime within 30 days.',
      cooling_period_days: 30,
    }
  });
});

v1.post('/account/delete/cancel', async (c) => {
  const user = c.get('user');

  const result = await c.env.DB.prepare(
    'DELETE FROM deletion_requests WHERE user_id = ? AND status = ?'
  ).bind(user.userId, 'pending').run();

  if (result.meta.changes === 0) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'No pending deletion request found' } }, 404);
  }

  return c.json({ data: { message: 'Deletion request cancelled. Your account is safe.' } });
});

v1.get('/account/delete/status', async (c) => {
  const user = c.get('user');

  const request = await c.env.DB.prepare(
    `SELECT id, requested_at, 
            datetime(requested_at, '+30 days') AS scheduled_at,
            status 
     FROM deletion_requests 
     WHERE user_id = ? AND status = ?`
  ).bind(user.userId, 'pending').first();

  if (!request) {
    return c.json({ data: { active: false } });
  }

  return c.json({ data: { active: true, requested_at: request.requested_at, scheduled_at: request.scheduled_at } });
});

// DPO Information (public)
v1.get('/privacy/dpo', (c) => {
  return c.json({
    data: {
      officer: 'Data Protection Officer',
      email: 'dpo@darpan.app',
      response_time: '72 hours',
      jurisdiction: 'India (DPDP Act 2023)',
      address: 'Bengaluru, Karnataka, India',
    }
  });
});

// Stripe Checkout
const checkoutSchema = z.object({
  priceId: z.string(),
});

v1.post('/create-checkout-session', async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'Stripe not configured' } }, 500);
  }

  const body = await c.req.json();
  const { priceId } = checkoutSchema.parse(body);
  const appUrl = c.env.APP_URL || 'http://localhost:5173';

  const params = new URLSearchParams({
    'payment_method_types[]': 'card',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    mode: 'subscription',
    success_url: `${appUrl}/?success=true`,
    cancel_url: `${appUrl}/pricing?canceled=true`,
  });

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${c.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const err = await response.json<{ error: { message: string } }>();
    return c.json({ error: { code: 'PAYMENT_ERROR', message: err.error.message } }, 500);
  }

  const session = await response.json<{ url: string }>();
  return c.json({ data: { url: session.url } });
});

// Scheduled Scans CRUD
const scanSchema = z.object({
  profileId: z.coerce.number(),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
});

v1.get('/scheduled-scans', async (c) => {
  const user = c.get('user');
  const { results } = await c.env.DB.prepare(
    `SELECT s.*, p.handle, p.platform FROM scheduled_scans s
     JOIN profiles p ON p.id = s.profile_id
     WHERE s.user_id = ? ORDER BY s.next_run_at ASC`
  ).bind(user.userId).all();
  return c.json({ data: results });
});

v1.post('/scheduled-scans', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const { profileId, frequency } = scanSchema.parse(body);

  const profile = await c.env.DB.prepare(
    'SELECT id FROM profiles WHERE id = ? AND user_id = ?'
  ).bind(profileId, user.userId).first();
  if (!profile) return c.json({ error: { code: 'NOT_FOUND', message: 'Profile not found' } }, 404);

  const nextRun = new Date();
  nextRun.setDate(nextRun.getDate() + (frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30));

  const result = await c.env.DB.prepare(
    'INSERT INTO scheduled_scans (user_id, profile_id, frequency, next_run_at) VALUES (?, ?, ?, ?)'
  ).bind(user.userId, profileId, frequency, nextRun.toISOString()).run();

  return c.json({ data: { id: result.meta.last_row_id } }, 201);
});

v1.delete('/scheduled-scans/:id', async (c) => {
  const user = c.get('user');
  const { id } = c.req.param();
  const result = await c.env.DB.prepare(
    'DELETE FROM scheduled_scans WHERE id = ? AND user_id = ?'
  ).bind(id, user.userId).run();
  if (result.meta.changes === 0) return c.json({ error: { code: 'NOT_FOUND', message: 'Schedule not found' } }, 404);
  return c.json({ data: { success: true } });
});

// Scheduled CRON handler
async function scheduled(_event: ScheduledEvent, env: Env, _ctx: ExecutionContext) {
  // Process deletion requests past 30-day cooling period
  const deletions = await env.DB.prepare(
    `SELECT id, user_id FROM deletion_requests 
     WHERE status = 'pending' AND requested_at <= datetime('now', '-30 days')`
  ).all<{ id: number; user_id: number }>();

  for (const req of deletions.results) {
    await env.DB.prepare('DELETE FROM consent_records WHERE user_id = ?').bind(req.user_id).run();
    await env.DB.prepare('DELETE FROM audits WHERE user_id = ?').bind(req.user_id).run();
    const profileIds = await env.DB.prepare('SELECT id FROM profiles WHERE user_id = ?').bind(req.user_id).all<{ id: number }>();
    for (const p of profileIds.results) await env.DB.prepare('DELETE FROM audits WHERE profile_id = ?').bind(p.id).run();
    await env.DB.prepare('DELETE FROM profiles WHERE user_id = ?').bind(req.user_id).run();
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(req.user_id).run();
    await env.DB.prepare('UPDATE deletion_requests SET status = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?').bind('completed', req.id).run();
  }

  // Process scheduled scans
  const scans = await env.DB.prepare(
    `SELECT s.id, s.profile_id, s.frequency, p.handle, p.platform, p.followers, p.following, p.total_posts, p.engagement_rate
     FROM scheduled_scans s JOIN profiles p ON p.id = s.profile_id
     WHERE s.active = 1 AND s.next_run_at <= datetime('now')`
  ).all<{ id: number; profile_id: number; frequency: string; handle: string; platform: string; followers: number; following: number; total_posts: number; engagement_rate: number }>();

  for (const scan of scans.results) {
    try {
      const apiKey = env.GEMINI_API_KEY;
      if (!apiKey) continue;

      const prompt = `Analyze the social media presence of ${scan.platform} account @${scan.handle}. Profile data: ${JSON.stringify({ followers: scan.followers, following: scan.following, total_posts: scan.total_posts, engagement_rate: scan.engagement_rate })}. Provide a detailed audit in JSON.`;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: 'You are a social media audit expert. Return JSON.' }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

      if (res.ok) {
        const data = await res.json<{ candidates: { content: { parts: { text: string }[] } }[] }>();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
        await env.DB.prepare('INSERT INTO audits (profile_id, user_id, data) VALUES (?, (SELECT user_id FROM scheduled_scans WHERE id = ?), ?)').bind(scan.profile_id, scan.id, text).run();
      }

      const nextRun = new Date();
      nextRun.setDate(nextRun.getDate() + (scan.frequency === 'daily' ? 1 : scan.frequency === 'weekly' ? 7 : 30));
      await env.DB.prepare('UPDATE scheduled_scans SET next_run_at = ? WHERE id = ?').bind(nextRun.toISOString(), scan.id).run();
    } catch (e) {
      console.error('Scheduled scan failed:', scan.id, e);
    }
  }
}

// Mount /api/v1 sub-app AFTER all v1 routes so Hono registers them (Hono captures sub-app routes at mount time)
app.route('/api/v1', v1);

export default { ...app, scheduled };
