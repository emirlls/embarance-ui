import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/shared/i18n';
import { LanguageSwitch, ThemeSwitch } from './preferences';

describe('preferences', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.className = '';
    await i18n.changeLanguage('tr');
  });

  it('switches to the dark theme and marks the choice', () => {
    render(<ThemeSwitch />);

    fireEvent.click(screen.getByRole('button', { name: 'Koyu tema' }));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('button', { name: 'Koyu tema' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Açık tema' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches the language', () => {
    render(<LanguageSwitch />);

    fireEvent.click(screen.getByRole('button', { name: 'English' }));

    expect(i18n.language).toBe('en');
  });
});
