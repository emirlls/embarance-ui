import type { InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenManager } from '@/shared/auth/tokenManager';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { http } from './http';

const seen: InternalAxiosRequestConfig[] = [];

/** Answers from a queue of statuses and records every request it was sent. */
const respondWith = (...statuses: number[]) => {
  http.defaults.adapter = async (config) => {
    seen.push(config);
    const status = statuses.shift() ?? 200;
    const response = { data: {}, status, statusText: '', headers: {}, config };
    if (status >= 400) throw Object.assign(new Error(String(status)), { isAxiosError: true, config, response });
    return response;
  };
};

describe('http', () => {
  beforeEach(() => {
    seen.length = 0;
    vi.restoreAllMocks();
    useSessionStore.getState().set({ accessToken: 'a1', refreshToken: 'r1', expiresAt: Date.now() + 3_600_000 });
    useSessionStore.getState().selectOrganization({ id: 'org-1', code: 'leylek-sigorta' });
  });

  it('sends the token, the language and the chosen organization', async () => {
    respondWith(200);
    await http.get('/api/app/claims');
    const headers = seen[0]!.headers;
    expect(headers.get('Authorization')).toBe('Bearer a1');
    expect(headers.get('__tenant')).toBe('org-1');
    expect(headers.get('Accept-Language')).toBeTruthy();
  });

  // The account and the list of its organizations live on the platform side, outside any organization.
  it.each(['/api/account/my-profile', '/api/app/my-organizations', '/api/app/organization-sign-up/status'])(
    'calls %s without an organization',
    async (url) => {
      respondWith(200);
      await http.get(url);
      expect(seen[0]!.headers.get('__tenant')).toBeUndefined();
    },
  );

  it('retries once with a renewed token after a 401', async () => {
    respondWith(401, 200);
    vi.spyOn(tokenManager, 'forceRefresh').mockResolvedValue('a2');
    vi.spyOn(tokenManager, 'getAccessToken').mockResolvedValueOnce('a1').mockResolvedValueOnce('a2');

    await http.get('/api/app/claims');

    expect(seen).toHaveLength(2);
    expect(seen[1]!.headers.get('Authorization')).toBe('Bearer a2');
  });

  it('ends the session when the token cannot be renewed', async () => {
    respondWith(401);
    vi.spyOn(tokenManager, 'forceRefresh').mockResolvedValue(null);

    await expect(http.get('/api/app/claims')).rejects.toBeTruthy();
    expect(seen).toHaveLength(1);
    expect(useSessionStore.getState().session).toBeNull();
  });
});
