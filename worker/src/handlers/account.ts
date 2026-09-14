import { Hono } from 'hono';
import type { AppContext } from '../types';

const accountRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

accountRoutes.post('/account/export', async (c) => {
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

accountRoutes.post('/account/delete', async (c) => {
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

accountRoutes.post('/account/delete/cancel', async (c) => {
  const user = c.get('user');

  const result = await c.env.DB.prepare(
    'DELETE FROM deletion_requests WHERE user_id = ? AND status = ?'
  ).bind(user.userId, 'pending').run();

  if (result.meta.changes === 0) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'No pending deletion request found' } }, 404);
  }

  return c.json({ data: { message: 'Deletion request cancelled. Your account is safe.' } });
});

accountRoutes.get('/account/delete/status', async (c) => {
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

export default accountRoutes;