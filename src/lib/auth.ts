import { apiUrl } from '../config';

export async function login(email: string, password: string) {
  const response = await fetch(apiUrl('/auth/v2/sign-in/email'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password, app: 'darpan' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || error.error || 'Login failed');
  }

  // Session is in cookie, no token to store
  const data = await response.json();
  return data.user || data.data?.user;
}

export async function register(email: string, password: string) {
  const response = await fetch(apiUrl('/auth/v2/sign-up/email'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password, app: 'darpan' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || error.error || 'Registration failed');
  }

  // Session is in cookie, no token to store
  const data = await response.json();
  return data.user || data.data?.user;
}

export function getAuthToken(): string | null {
  return localStorage.getItem('authToken');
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
  localStorage.removeItem('authToken');
  localStorage.setItem('isAuthenticated', 'false');
  window.location.href = '/login';
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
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

export async function loginWithGoogle() {
  const response = await fetch(apiUrl('/api/v1/auth/google/url'));
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to initialize Google login');
  }
  const { url } = await response.json();
  window.location.href = url;
}
