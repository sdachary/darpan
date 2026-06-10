const store = new Map<string, { count: number; resetAt: number }>();

export function checkLocal(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count++;
  return entry.count <= limit;
}

export async function checkKV(env: { KV: KVNamespace }, key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const ttl = Math.ceil(windowMs / 1000);
  const kvKey = `ratelimit:${key}`;

  try {
    const record = await env.KV.get(kvKey, 'json') as { count: number; resetAt: number } | null;
    let count = 1;
    let resetAt = now + windowMs;

    if (record && record.resetAt > now) {
      count = record.count + 1;
      resetAt = record.resetAt;
    }

    if (count > limit) return false;

    if (count === 1 || count % 10 === 0 || count >= limit - 5) {
      await env.KV.put(kvKey, JSON.stringify({ count, resetAt }), { expirationTtl: ttl });
    }

    return true;
  } catch {
    return true;
  }
}
