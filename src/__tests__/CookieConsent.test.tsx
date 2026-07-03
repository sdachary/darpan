import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CookieConsent from '../components/CookieConsent';

vi.mock('../lib/apiClient', () => ({
  apiFetch: vi.fn(),
}));

vi.mock('../lib/auth', () => ({
  getAuthToken: () => null,
}));

describe('CookieConsent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the consent banner when no consent stored', async () => {
    render(
      <MemoryRouter>
        <CookieConsent />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Essential Cookies')).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByText('Accept')).toBeInTheDocument();
    expect(screen.getByText('Decline')).toBeInTheDocument();
  });

  it('does not render when consent already stored', () => {
    localStorage.setItem('cookie-consent', 'accepted');

    render(
      <MemoryRouter>
        <CookieConsent />
      </MemoryRouter>
    );

    expect(screen.queryByText('Essential Cookies')).not.toBeInTheDocument();
  });

  it('links to privacy page', async () => {
    render(
      <MemoryRouter>
        <CookieConsent />
      </MemoryRouter>
    );

    await waitFor(() => {
      const link = screen.getByText('Learn more');
      expect(link.getAttribute('href')).toBe('/privacy');
    }, { timeout: 3000 });
  });
});
