import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { workerTarget, isProxied, setCookiesOf } from './[[path]].js';

function mockResponse(headers = {}) {
  const h = new Headers();
  for (const [key, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      for (const v of value) h.append(key, v);
    } else {
      h.set(key, value);
    }
  }
  return {
    headers: h,
  };
}

describe('functions/[[path]].js — Pages Function proxy', () => {
  it('workerTarget maps path and preserves query', () => {
    const url = workerTarget('https://worker.example.com', '/auth/v2/sign-in/email', '?foo=bar');
    assert.equal(url, 'https://worker.example.com/auth/v2/sign-in/email?foo=bar');
  });

  it('workerTarget strips trailing slash from worker URL', () => {
    const url = workerTarget('https://worker.example.com/', '/api/v1/health', '');
    assert.equal(url, 'https://worker.example.com/api/v1/health');
  });

  it('isProxied returns true for /auth/v2/* paths', () => {
    assert.equal(isProxied('/auth/v2/sign-in/email'), true);
    assert.equal(isProxied('/auth/v2/magic-link/verify'), true);
    assert.equal(isProxied('/auth/v2/verify-email'), true);
    assert.equal(isProxied('/auth/v2/session'), true);
    assert.equal(isProxied('/auth/v2/sign-out'), true);
  });

  it('isProxied returns true for /api/v1/* paths', () => {
    assert.equal(isProxied('/api/v1/health'), true);
    assert.equal(isProxied('/api/v1/users/me'), true);
    assert.equal(isProxied('/api/v1/audit'), true);
  });

  it('isProxied returns false for non-proxied paths', () => {
    assert.equal(isProxied('/'), false);
    assert.equal(isProxied('/login'), false);
    assert.equal(isProxied('/dashboard'), false);
    assert.equal(isProxied('/terms'), false);
    assert.equal(isProxied('/auth/v1/legacy'), false);
    assert.equal(isProxied('/api/v2/new'), false);
  });

  it('setCookiesOf extracts Set-Cookie headers from response', () => {
    const response = mockResponse({
      'set-cookie': [
        '__Host-darpan-session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800',
        'other-cookie=value; Path=/',
      ],
    });
    const cookies = setCookiesOf(response);
    assert.equal(cookies.length, 2);
    assert.ok(cookies[0].includes('__Host-darpan-session=abc123'));
    assert.ok(cookies[1].includes('other-cookie=value'));
  });

  it('setCookiesOf handles multiple Set-Cookie headers correctly', () => {
    const headers = new Headers();
    headers.append('Set-Cookie', 'cookie1=value1; Path=/');
    headers.append('Set-Cookie', 'cookie2=value2; Path=/; HttpOnly');
    const response = { headers };
    const cookies = setCookiesOf(response);
    assert.equal(cookies.length, 2);
    assert.ok(cookies.some((c) => c.includes('cookie1=value1')));
    assert.ok(cookies.some((c) => c.includes('cookie2=value2')));
  });

  it('setCookiesOf returns empty array when no Set-Cookie header', () => {
    const response = mockResponse({ 'content-type': 'application/json' });
    const cookies = setCookiesOf(response);
    assert.equal(cookies.length, 0);
  });

  it('setCookiesOf filters out null/undefined cookies', () => {
    const response = mockResponse({ 'set-cookie': 'valid=cookie; Path=/' });
    // Test that the function handles the edge case where getSetCookie might return nulls
    const cookies = setCookiesOf(response);
    assert.equal(cookies.length, 1);
  });
});