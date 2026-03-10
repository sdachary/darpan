import { Hono } from 'hono';
import { cors } from 'hono/cors';

export interface Env {
  DB: D1Database;
  GEMINI_API_KEY: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  const appUrl = c.env.APP_URL || '*';
  return cors({
    origin: appUrl,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })(c, next);
});

app.use('*', async (c, next) => {
  (c as any).user = { id: 1, email: 'demo@example.com' };
  await next();
});

app.get('/api/health', (c) => {
  return c.json({ status: 'ok' });
});

app.get('/api/profiles', async (c) => {
  const userId = 1;
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM profiles WHERE user_id = ?'
  ).bind(userId).all();
  return c.json(results);
});

app.post('/api/profiles', async (c) => {
  const userId = 1;
  const body = await c.req.json<{
    platform: string;
    handle: string;
    profile_url: string;
    followers: number;
    following: number;
    total_posts: number;
    engagement_rate: number;
  }>();

  const result = await c.env.DB.prepare(
    `INSERT INTO profiles (user_id, platform, handle, profile_url, followers, following, total_posts, engagement_rate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      userId,
      body.platform,
      body.handle,
      body.profile_url,
      body.followers,
      body.following,
      body.total_posts,
      body.engagement_rate
    )
    .run();

  return c.json({ id: result.meta.last_row_id });
});

app.get('/api/audits/:profileId', async (c) => {
  const { profileId } = c.req.param();
  const audit = await c.env.DB.prepare(
    'SELECT * FROM audits WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
  )
    .bind(profileId)
    .first();
  return c.json(audit);
});

app.post('/api/audits', async (c) => {
  const userId = 1;
  const body = await c.req.json<{ profileId: number; data: unknown }>();

  const result = await c.env.DB.prepare(
    'INSERT INTO audits (profile_id, user_id, data) VALUES (?, ?, ?)'
  )
    .bind(body.profileId, userId, JSON.stringify(body.data))
    .run();

  await c.env.DB.prepare(
    'UPDATE profiles SET last_analysis_id = ? WHERE id = ?'
  )
    .bind(result.meta.last_row_id, body.profileId)
    .run();

  return c.json({ id: result.meta.last_row_id });
});

app.post('/api/ai/analyze', async (c) => {
  const body = await c.req.json<{ prompt: string; systemInstruction: string }>();

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-06-05:generateContent?key=${c.env.GEMINI_API_KEY}`,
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

app.post('/api/create-checkout-session', async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: 'Stripe not configured' }, 500);
  }

  const body = await c.req.json<{ priceId: string }>();
  const appUrl = c.env.APP_URL || 'http://localhost:3000';

  const params = new URLSearchParams({
    'payment_method_types[]': 'card',
    'line_items[0][price]': body.priceId,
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
