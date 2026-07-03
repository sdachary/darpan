import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/auth', () => ({
  getAuthToken: () => 'mock-token',
}));

const { apiFetch } = await import('../lib/apiClient');

describe('apiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('appends auth header when token exists', async () => {
    const mockJson = vi.fn().mockResolvedValue({ data: { id: 1 } });
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: mockJson });

    const result = await apiFetch('/test');
    const headers = (globalThis.fetch as any).mock.calls[0][1].headers;

    expect(headers.get('Authorization')).toBe('Bearer mock-token');
    expect(result).toEqual({ id: 1 });
  });

  it('throws on non-ok response', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false, status: 404,
      json: vi.fn().mockResolvedValue({ error: { message: 'Not found' } }),
    });

    await expect(apiFetch('/missing')).rejects.toThrow('Not found');
  });

  it('sets Content-Type to application/json', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({}) });

    await apiFetch('/test', { method: 'POST', body: '{}' });
    const headers = (globalThis.fetch as any).mock.calls[0][1].headers;

    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('returns data field when present', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ data: { id: 42 } }) });

    const result = await apiFetch('/test');
    expect(result).toEqual({ id: 42 });
  });
});
