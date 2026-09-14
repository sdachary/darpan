import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

const scanSchema = z.object({
  profileId: z.coerce.number(),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
});

const scansRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

scansRoutes.get('/scheduled-scans', async (c) => {
  const user = c.get('user');
  const { results } = await c.env.DB.prepare(
    `SELECT s.*, p.handle, p.platform FROM scheduled_scans s
     JOIN profiles p ON p.id = s.profile_id
     WHERE s.user_id = ? ORDER BY s.next_run_at ASC`
  ).bind(user.userId).all();
  return c.json({ data: results });
});

scansRoutes.post('/scheduled-scans', async (c) => {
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

scansRoutes.delete('/scheduled-scans/:id', async (c) => {
  const user = c.get('user');
  const { id } = c.req.param();
  const result = await c.env.DB.prepare(
    'DELETE FROM scheduled_scans WHERE id = ? AND user_id = ?'
  ).bind(id, user.userId).run();
  if (result.meta.changes === 0) return c.json({ error: { code: 'NOT_FOUND', message: 'Schedule not found' } }, 404);
  return c.json({ data: { success: true } });
});

export default scansRoutes;