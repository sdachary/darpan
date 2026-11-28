import { apiUrl } from '../config';

export async function login(email: string, password: string, website = '') {
  const response = await fetch(apiUrl('/auth/v2/sign-in/email'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password, app: 'darpan', website }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || error.error || 'Login failed');
  }

  // Session is in cookie, no token to store
  const data = await response.json();
  return data.user || data.data?.user;
}

export async function register(email: string, password: string, website = '', name = '') {
  // Better-Auth requires `name` on sign-up — omitting it returns a 400
  // VALIDATION_ERROR before the account is created.
  const response = await fetch(apiUrl('/auth/v2/sign-up/email'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password, name, app: 'darpan', website }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || error.error || 'Registration failed');
  }

  // Session is in cookie, no token to store
  const data = await response.json();
  return data.user || data.data?.user;
}

// Always resolves: the auth server answers identically for known and unknown
// addresses, and the caller shows one generic message either way.
export async function forgotPassword(email: string, website = '') {
  await fetch(apiUrl('/auth/v2/request-password-reset'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, website, app: 'darpan' }),
  });
}

export async function resetPassword(token: string, password: string) {
  const response = await fetch(apiUrl('/auth/v2/reset-password'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ token, newPassword: password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error?.message || error?.message || 'Failed to reset password');
  }
}

export async function logout() {
  // Call Better-Auth sign-out to clear session cookie
  try {
    await fetch(apiUrl('/auth/v2/sign-out'), {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Ignore sign-out errors
  }
  window.location.href = '/login';
}

// Passwordless sign-in: request a one-time link. The link lands on the SPA
// landing page, which exchanges the token with a POST — a GET would be
// consumed by mail/link prefetch (darpan#51).
export async function requestMagicLink(email: string, website = '') {
  await fetch(apiUrl('/auth/v2/magic-link/request'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, website, app: 'darpan' }),
  });
}

export async function verifyMagicLink(token: string) {
  const response = await fetch(apiUrl('/auth/v2/magic-link/verify'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || 'This sign-in link is invalid or has expired');
  }
}

export async function verifyEmail(token: string) {
  const response = await fetch(apiUrl('/auth/v2/verify-email'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || 'This verification link is invalid or has expired');
  }
}

export async function hasSession(): Promise<boolean> {
  try {
    const response = await fetch(apiUrl('/auth/v2/session'), {
      credentials: 'include',
    });
    if (!response.ok) return false;
    const data = await response.json();
    const user = data?.user || data?.data?.user || null;
    // Accept if user exists and (no app field means grandfathered, or app === 'darpan')
    return !!user && (!user.app || user.app === 'darpan');
  } catch {
    return false;
  }
}
