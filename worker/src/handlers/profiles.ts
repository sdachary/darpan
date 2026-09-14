import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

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

const profilesRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

profilesRoutes.get('/profiles', async (c) => {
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

profilesRoutes.post('/profiles', async (c) => {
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

export default profilesRoutes;
