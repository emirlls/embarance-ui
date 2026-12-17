import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, readThemePreference, setThemePreference, ThemeStorageKey } from './theme';

const mockSystemDark = (dark: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('dark') ? dark : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
};

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });
  afterEach(() => vi.unstubAllGlobals());

  it('follows the system until the user chooses', () => {
    mockSystemDark(true);

    expect(readThemePreference()).toBe('system');
    applyTheme(readThemePreference());

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('keeps a chosen theme over the system one', () => {
    mockSystemDark(true);

    setThemePreference('light');

    expect(localStorage.getItem(ThemeStorageKey)).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem(ThemeStorageKey, 'sepia');

    expect(readThemePreference()).toBe('system');
  });
});
