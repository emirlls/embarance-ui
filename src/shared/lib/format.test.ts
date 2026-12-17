import { beforeAll, describe, expect, it } from 'vitest';
import i18n from '@/shared/i18n';
import { formatValue } from './format';

describe('formatValue', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('tr');
  });

  it('shows a date-only value as a date, on the same day in every time zone', () => {
    expect(formatValue('2026-03-01')).toBe('1 Mar 2026');
    expect(formatValue('2026-03-01T00:00:00Z')).toBe('1 Mar 2026');
    expect(formatValue('2026-03-01T00:00:00+00:00')).toBe('1 Mar 2026');
  });

  it('shows an instant with a time as date and time', () => {
    expect(formatValue('2026-03-01T09:30:00Z')).toMatch(/^1 Mar 2026/);
    expect(formatValue('2026-03-01T09:30:00Z')).not.toContain('T');
  });

  it('leaves other values as they are', () => {
    expect(formatValue('34 ABC 123')).toBe('34 ABC 123');
    expect(formatValue('12500.50')).toBe('12500.50');
    expect(formatValue(null)).toBe('—');
  });
});
