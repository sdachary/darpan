import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';

type Bindings = {
  DB: D1Database;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
};

const app = new Hono<{ Bindings: Bindings }>().basePath('/api');

// Health Check
app.get('/health', (c) => c.json({ status: 'ok' }));

// Profiles
app.get('/profiles', async (c) => {
  // Mock Auth for now (using user_id: 1)
  const userId = 1;
  const { results } = await c.env.DB.prepare('SELECT * FROM profiles WHERE user_id = ?').bind(userId).all();
  return c.json(results);
});

app.post('/profiles', async (c) => {
  const userId = 1;
  const { platform, handle, profile_url, followers, following, total_posts, engagement_rate } = await c.req.json();
  
  const result = await c.env.DB.prepare(`
    INSERT INTO profiles (user_id, platform, handle, profile_url, followers, following, total_posts, engagement_rate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(userId, platform, handle, profile_url, followers, following, total_posts, engagement_rate).run();
  
  return c.json({ id: result.meta.last_row_id });
});

// Audits
app.get('/audits/:profileId', async (c) => {
  const { profileId } = c.req.param();
  const result = await c.env.DB.prepare('SELECT * FROM audits WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1').bind(profileId).first();
  return c.json(result);
});

app.post('/audits', async (c) => {
  const userId = 1;
  const { profileId, data } = await c.req.json();
  
  const result = await c.env.DB.prepare(`
    INSERT INTO audits (profile_id, user_id, data)
    VALUES (?, ?, ?)
  `).bind(profileId, userId, JSON.stringify(data)).run();
  
  const auditId = result.meta.last_row_id;
  
  await c.env.DB.prepare('UPDATE profiles SET last_analysis_id = ? WHERE id = ?').bind(auditId, profileId).run();
  
  return c.json({ id: auditId });
});

// Stripe Checkout
app.post('/create-checkout-session', async (c) => {
  const { priceId } = await c.req.json();
  const stripeSecretKey = c.env.STRIPE_SECRET_KEY;
  const appUrl = c.env.APP_URL;

  if (!stripeSecretKey) {
    return c.json({ error: 'Stripe not configured' }, 500);
  }

  // Note: For Workers, we use the Stripe package as usual, but it must be initialized with the key
  // Since we are in a worker, we should use the standard node stripe package (it works in workers now)
  // or use the fetch API directly.
  
  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'payment_method_types[]': 'card',
        'line_items[0][price]': priceId,
        'line_items[0][quantity]': '1',
        'mode': 'subscription',
        'success_url': `${appUrl}/?success=true`,
        'cancel_url': `${appUrl}/pricing?canceled=true`,
      }),
    });

    const session: any = await response.json();
    if (session.error) throw new Error(session.error.message);
    
    return c.json({ url: session.url });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

export const onRequest = handle(app);
