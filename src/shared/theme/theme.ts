import { useSyncExternalStore } from 'react';

export const Themes = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof Themes)[number];

/** Also read by public/theme-init.js, which applies the theme before the first paint. */
export const ThemeStorageKey = 'embarance.theme';

const DarkQuery = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

const systemIsDark = () => typeof matchMedia === 'function' && matchMedia(DarkQuery).matches;

export const readThemePreference = (): ThemePreference => {
  const saved = localStorage.getItem(ThemeStorageKey);
  return Themes.includes(saved as ThemePreference) ? (saved as ThemePreference) : 'system';
};

/** Sets the class the dark tokens hang on, and the browser's own colour scheme for scrollbars and controls. */
export const applyTheme = (preference: ThemePreference) => {
  const dark = preference === 'dark' || (preference === 'system' && systemIsDark());
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d181c' : '#f6f7f5');
};

export const setThemePreference = (preference: ThemePreference) => {
  localStorage.setItem(ThemeStorageKey, preference);
  applyTheme(preference);
  listeners.forEach((listener) => listener());
};

/** Re-applies "system" when the operating system switches between light and dark. */
export const watchSystemTheme = () => {
  if (typeof matchMedia !== 'function') return () => {};
  const media = matchMedia(DarkQuery);
  const onChange = () => {
    if (readThemePreference() === 'system') applyTheme('system');
  };
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useThemePreference = () => useSyncExternalStore(subscribe, readThemePreference, () => 'system' as ThemePreference);
