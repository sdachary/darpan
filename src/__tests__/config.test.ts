import { describe, it, expect, vi } from 'vitest';

describe('config', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('builds correct API URL without trailing slash in base', async () => {
    import.meta.env.VITE_API_URL = 'https://api.example.com';
    const { apiUrl } = await import('../config');
    expect(apiUrl('/consent')).toBe('https://api.example.com/api/v1/consent');
  });

  it('builds correct API URL with trailing slash in base', async () => {
    import.meta.env.VITE_API_URL = 'https://api.example.com/';
    const { apiUrl } = await import('../config');
    expect(apiUrl('/consent')).toBe('https://api.example.com/api/v1/consent');
  });

  it('handles path without leading slash', async () => {
    import.meta.env.VITE_API_URL = 'https://api.example.com';
    const { apiUrl } = await import('../config');
    expect(apiUrl('consent')).toBe('https://api.example.com/api/v1/consent');
  });
});
