import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCountUp } from './useCountUp';

const stubMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

describe('useCountUp', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('counts from zero to the value, then rests on it', () => {
    stubMotion(false);
    vi.useFakeTimers();
    const { result } = renderHook(() => useCountUp(40, 500));

    expect(result.current).toBe(0);
    act(() => { vi.advanceTimersByTime(250); });
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(40);
    act(() => { vi.advanceTimersByTime(400); });
    expect(result.current).toBe(40);
  });

  it('shows the value at once when the reader asked for less motion', () => {
    stubMotion(true);
    const { result } = renderHook(() => useCountUp(40));

    expect(result.current).toBe(40);
  });
});
