import { describe, it, expect } from 'vitest';
import i18n from '../i18n';
import { SUPPORTED_LANGUAGES } from '../i18n';

describe('i18n', () => {
  it('initializes with English as default', () => {
    expect(i18n.language).toBe('en');
  });

  it('has English and Hindi translations loaded', () => {
    const en = i18n.getResourceBundle('en', 'translation');
    const hi = i18n.getResourceBundle('hi', 'translation');
    expect(en).toBeTruthy();
    expect(hi).toBeTruthy();
  });

  it('supports 2 languages', () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(2);
    expect(SUPPORTED_LANGUAGES[0].code).toBe('en');
    expect(SUPPORTED_LANGUAGES[1].code).toBe('hi');
  });

  it('has expected nav keys in English', () => {
    expect(i18n.t('nav.dashboard')).toBe('Dashboard');
    expect(i18n.t('nav.settings')).toBe('Settings');
    expect(i18n.t('nav.logout')).toBe('Logout');
  });
});
