import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import '../i18n';

vi.mock('../lib/auth', () => ({
  isAuthenticated: () => false,
  getAuthToken: () => null,
}));

vi.mock('../lib/apiClient', () => ({
  apiFetch: vi.fn(),
}));

describe('App', () => {
  it('renders Landing page when not authenticated', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /Your AI-Powered/ })).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('shows cookie consent banner on Landing', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Essential Cookies')).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});
