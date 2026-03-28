/// <reference types="vite/client" />

const apiBase: string = import.meta.env.VITE_API_URL ?? '';

export function apiUrl(path: string): string {
  const base = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}/api/v1${normalizedPath}`;
}
