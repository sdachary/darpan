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
  const now = Math.floor(Date.now() / 1000);
  const ttl = Math.ceil(windowMs / 1000);
  const windowKey = Math.floor(now / ttl).toString();
  const kvKey = `ratelimit:${key}:${windowKey}`;

  const val = await env.KV.get(kvKey);
  const count = val ? parseInt(val, 10) : 0;

  if (count >= limit) return false;

  await env.KV.put(kvKey, (count + 1).toString(), { expirationTtl: ttl });
  return true;
}
