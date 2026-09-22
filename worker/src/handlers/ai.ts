import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

const analyzeSchema = z.object({
  prompt: z.string().max(4000).optional(),
  platform: z.string().max(40).optional(),
  handle: z.string().max(40).optional(),
  stats: z.any().optional(),
});

const aiRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

aiRoutes.post('/ai/analyze', async (c) => {
  const body = await c.req.json();
  const parsed = analyzeSchema.parse(body);
  const prompt = parsed.prompt || `Analyze the social media presence of ${parsed.platform || 'unknown'} account @${parsed.handle || 'unknown'}. Profile data: ${JSON.stringify(parsed.stats || {}).slice(0, 4000)}. Provide a detailed audit covering follower engagement, content quality, posting consistency, brand alignment, growth opportunities, and actionable recommendations. Format the response as JSON with these sections: overview, engagement_metrics, content_quality, posting_consistency, brand_alignment, growth_opportunities, recommendations, moodboard, hashtags, keywords.`;
  // Server-side instruction only — clients cannot override it (prompt-injection surface).
  const systemInstruction = 'You are a social media audit expert. Analyze the provided profile data and return a structured JSON audit.';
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

export default aiRoutes;