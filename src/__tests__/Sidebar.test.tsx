import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

vi.mock('../lib/auth', () => ({
  getAuthToken: () => 'mock-token',
  logout: vi.fn(),
}));

vi.mock('../lib/apiClient', () => ({
  apiFetch: vi.fn(),
}));

describe('Sidebar', () => {
  it('renders the app title', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText('Social Manager AI')).toBeInTheDocument();
  });

  it('renders all navigation items', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Profile Audit')).toBeInTheDocument();
    expect(screen.getByText('Content Strategy')).toBeInTheDocument();
    expect(screen.getByText('Grid Planner')).toBeInTheDocument();
    expect(screen.getByText('Brand Kit')).toBeInTheDocument();
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByText('Pricing')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('renders Logout button', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText('Logout')).toBeInTheDocument();
  });

  it('renders LanguageSwitcher', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });
});
