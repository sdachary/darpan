import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

const consentFeatureSchema = z.object({
  feature: z.string().min(1).max(100),
  granted: z.boolean(),
});

const consentRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

consentRoutes.post('/consent', async (c) => {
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
  console.log(JSON.stringify({ action: granted ? 'consent_granted' : 'consent_revoked', userId: user.userId, feature }));

  return c.json({ data: { feature, granted } });
});

consentRoutes.get('/consent', async (c) => {
  const user = c.get('user');
  const { results } = await c.env.DB.prepare(
    'SELECT feature, granted, granted_at, revoked_at FROM consent_records WHERE user_id = ?'
  ).bind(user.userId).all();
  return c.json({ data: results });
});

export default consentRoutes;