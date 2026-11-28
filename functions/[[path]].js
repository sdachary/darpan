/**
 * Darpan — Cloudflare Pages Functions
 * Same-origin proxy for the Worker API (/auth/v2/* and /api/v1/* → darpan-worker).
 *
 * Why this exists (darpan#51): the SPA (darpan.vayalabs.in) and the auth
 * worker (*.workers.dev) were different sites, so the session cookie was a
 * third-party cookie. Firefox refused to attach it and purged the workers.dev
 * state as a "bounce tracker"; SameSite=None is no escape because third-party
 * cookie blocking still applies. Proxying keeps auth on the SPA's own origin,
 * so the cookie is first-party and SameSite=Lax works.
 *
 * Everything else falls through to the static/SPA handler (public/_redirects).
 */

const PROXY_PREFIXES = ['/auth/v2/', '/api/v1/'];

// Public worker URL. Override with the WORKER_URL Pages env var if the
// deployment ever moves.
const DEFAULT_WORKER_URL = 'https://darpan-worker.sdachary-582.workers.dev';

/** Map an incoming path to the upstream worker URL (query preserved). */
export function workerTarget(workerUrl, pathname, search) {
  const base = workerUrl.replace(/\/$/, '');
  return `${base}${pathname}${search}`;
}

/** True when this request belongs to the worker API rather than the SPA. */
export function isProxied(pathname) {
  return PROXY_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/** Copy every Set-Cookie from the upstream response (session + sign-out clears). */
export function setCookiesOf(response) {
  const headers = response.headers;
  const cookies = headers.getSetCookie?.() ?? [headers.get('set-cookie')];
  return cookies.filter(Boolean);
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!isProxied(url.pathname)) return context.next();

  const workerUrl = env.WORKER_URL || DEFAULT_WORKER_URL;

  const headers = new Headers(request.headers);
  headers.delete('host');
  // Forward Origin unchanged so the worker's originGuard (CSRF) sees the real
  // origin of the browser request.
  const origin = request.headers.get('Origin');
  if (origin) headers.set('Origin', origin);

  let body = null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer();
  }

  try {
    const upstream = await fetch(workerTarget(workerUrl, url.pathname, url.search), {
      method: request.method,
      headers,
      body,
      redirect: 'follow',
    });

    const out = new Headers(upstream.headers);
    out.delete('set-cookie');
    for (const cookie of setCookiesOf(upstream)) out.append('Set-Cookie', cookie);

    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch {
    return new Response(JSON.stringify({ error: 'Worker unreachable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
