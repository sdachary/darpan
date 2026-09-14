import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

const auditSchema = z.object({
  profileId: z.coerce.number(),
  data: z.any(),
});

const auditsRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

auditsRoutes.get('/audits/:profileId', async (c) => {
  const { profileId } = c.req.param();
  const user = c.get('user');

  const audit = await c.env.DB.prepare(
    'SELECT * FROM audits WHERE profile_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).bind(profileId, user.userId).first();

  return c.json({ data: audit });
});

auditsRoutes.post('/audits', async (c) => {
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

export default auditsRoutes;