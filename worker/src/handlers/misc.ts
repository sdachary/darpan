import { Hono } from 'hono';
import type { AppContext } from '../types';

const miscRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

miscRoutes.get('/openapi.json', (c) => {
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

miscRoutes.get('/health', (c) => c.json({ data: { status: 'ok' } }));

miscRoutes.get('/privacy/dpo', (c) => {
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

// Scheduled CRON handler
export async function scheduled(_event: ScheduledEvent, env: AppContext['env'], _ctx: ExecutionContext) {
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

export default miscRoutes;