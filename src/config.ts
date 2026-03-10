/// <reference types="vite/client" />

const apiBase: string = import.meta.env.VITE_API_URL ?? '';

export function apiUrl(path: string): string {
  return `${apiBase}${path}`;
}
