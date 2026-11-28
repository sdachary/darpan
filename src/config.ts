/// <reference types="vite/client" />

// Same-origin by default: the Pages Function (functions/[[path]].js) proxies
// /auth/v2/* and /api/v1/* to the worker, so the session cookie is first-party
// on this hostname and never a third-party cookie (darpan#51).
// Set VITE_API_ORIGIN only for local development, e.g. http://localhost:8787.
const apiBase: string = import.meta.env.VITE_API_ORIGIN ?? '';

export function apiUrl(path: string): string {
  const base = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
