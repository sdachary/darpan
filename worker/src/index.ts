import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { z } from 'zod';
import { generateToken, verifyToken, hashPassword, verifyPassword } from './auth';

export interface Env {
  DB: D1Database;
  GEMINI_API_KEY: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
  JWT_SECRET: string;
  ENVIRONMENT: string;
}

type Variables = {
  user: { userId: number; email: string };
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Logger
app.use('*', logger());

// CORS middleware
app.use('*', async (c, next) => {
  const appUrl = c.env.APP_URL || '*';
  return cors({
    origin: appUrl,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })(c, next);
});

// Auth middleware
app.use('/api/*', async (c, next) => {
  // Skip auth for public endpoints
  const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/health'];
  if (publicPaths.includes(c.req.path)) {
    await next();
    return;
  }

  const authHeader = c.req.header('Authorization');
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    return c.json({ error: 'Unauthorized: missing token' }, 401);
  }

  try {
    const user = await verifyToken(token, c.env);
    c.set('user', user);
    await next();
  } catch (error) {
    return c.json({ error: 'Unauthorized: invalid token' }, 401);
  }
});

// Error handling
app.onError((err, c) => {
  console.error(`[${c.req.method}] ${c.req.url} - Error:`, err);
  
  if (err instanceof z.ZodError) {
    return c.json({ error: 'Validation failed', details: err.issues }, 400);
  }
  
  const message = err.message || 'Internal server error';
  return c.json({ error: message }, 500);
});

// Health Check
app.get('/api/health', (c) => c.json({ status: 'ok' }));

// Auth Endpoints
const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

app.post('/api/auth/login', async (c) => {
  const body = await c.req.json();
  const { email, password } = authSchema.parse(body);

  const user = await c.env.DB.prepare(
    'SELECT id, email, password FROM users WHERE email = ?'
  ).bind(email).first<{ id: number; email: string; password: string | null }>();

  if (!user || !user.password || !(await verifyPassword(password, user.password))) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  const token = await generateToken(user.id, user.email, c.env);
  return c.json({ token, user: { id: user.id, email: user.email } });
});

app.post('/api/auth/register', async (c) => {
  const body = await c.req.json();
  const { email, password } = authSchema.parse(body);

  const existing = await c.env.DB.prepare(
    'SELECT id FROM users WHERE email = ?'
  ).bind(email).first();

  if (existing) {
    return c.json({ error: 'Email already registered' }, 409);
  }

  const hashedPassword = await hashPassword(password);
  const result = await c.env.DB.prepare(
    'INSERT INTO users (email, password) VALUES (?, ?)'
  ).bind(email, hashedPassword).run();

  const userId = result.meta.last_row_id;
  const token = await generateToken(userId, email, c.env);
  return c.json({ token, user: { id: userId, email } }, 201);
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

app.get('/api/profiles', async (c) => {
  const user = c.get('user');
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM profiles WHERE user_id = ?'
  ).bind(user.userId).all();
  return c.json(results);
});

app.post('/api/profiles', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = profileSchema.parse(body);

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

  return c.json({ id: result.meta.last_row_id });
});

// Audits
app.get('/api/audits/:profileId', async (c) => {
  const { profileId } = c.req.param();
  const user = c.get('user');
  
  const audit = await c.env.DB.prepare(
    'SELECT * FROM audits WHERE profile_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).bind(profileId, user.userId).first();
  
  return c.json(audit);
});

const auditSchema = z.object({
  profileId: z.coerce.number(),
  data: z.any(),
});

app.post('/api/audits', async (c) => {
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

  return c.json({ id: auditId });
});

// AI Analysis
const analyzeSchema = z.object({
  prompt: z.string(),
  systemInstruction: z.string(),
});

app.post('/api/ai/analyze', async (c) => {
  const body = await c.req.json();
  const { prompt, systemInstruction } = analyzeSchema.parse(body);
  const apiKey = c.env.GEMINI_API_KEY;

  if (!apiKey) {
    return c.json({ error: 'Gemini API Key not configured' }, 500);
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: body.systemInstruction }] },
        contents: [{ parts: [{ text: body.prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    return c.json({ error: err }, 502);
  }

  const data = await response.json<{
    candidates: { content: { parts: { text: string }[] } }[];
  }>();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  return c.json(JSON.parse(text));
});

// Stripe Checkout
const checkoutSchema = z.object({
  priceId: z.string(),
});

app.post('/api/create-checkout-session', async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: 'Stripe not configured' }, 500);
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
    return c.json({ error: err.error.message }, 500);
  }

  const session = await response.json<{ url: string }>();
  return c.json({ url: session.url });
});

export default app;
