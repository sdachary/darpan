import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LanguageSwitcher from '../components/LanguageSwitcher';
import i18n from '../i18n';

vi.mock('../lib/auth', () => ({
  getAuthToken: () => null,
}));

describe('LanguageSwitcher', () => {
  it('renders language selector with both options', () => {
    render(<LanguageSwitcher />);

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /English/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /हिन्दी/ })).toBeInTheDocument();
  });

  it('defaults to English', () => {
    render(<LanguageSwitcher />);

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('en');
  });

  it('switches language on selection change', async () => {
    render(<LanguageSwitcher />);

    const select = screen.getByRole('combobox');
    await userEvent.selectOptions(select, 'hi');

    expect((select as HTMLSelectElement).value).toBe('hi');
    expect(i18n.language).toBe('hi');

    await userEvent.selectOptions(select, 'en');
    expect(i18n.language).toBe('en');
  });
});
