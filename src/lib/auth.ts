import { apiUrl } from '../config';

export async function login(email: string, password: string) {
  const response = await fetch(apiUrl('/api/v1/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }

  const { token } = await response.json();
  localStorage.setItem('authToken', token);
  localStorage.setItem('isAuthenticated', 'true');
  return token;
}

export async function register(email: string, password: string) {
  const response = await fetch(apiUrl('/api/v1/auth/register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Registration failed');
  }

  const { token } = await response.json();
  localStorage.setItem('authToken', token);
  localStorage.setItem('isAuthenticated', 'true');
  return token;
}

export function getAuthToken(): string | null {
  return localStorage.getItem('authToken');
}

export function logout() {
  localStorage.removeItem('authToken');
  localStorage.setItem('isAuthenticated', 'false');
  window.location.href = '/login';
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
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
