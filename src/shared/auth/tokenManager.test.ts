import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestRefreshToken } from './oauthClient';
import { useSessionStore } from './sessionStore';
import { tokenManager } from './tokenManager';

vi.mock('./oauthClient', () => ({ requestRefreshToken: vi.fn(), requestPasswordToken: vi.fn() }));
const refreshMock = vi.mocked(requestRefreshToken);

const signIn = (expiresInMs: number) =>
  useSessionStore.getState().set({ accessToken: 'old', refreshToken: 'r1', expiresAt: Date.now() + expiresInMs, tenant: 'demo' });

describe('tokenManager', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    useSessionStore.setState({ session: null, signedOut: false });
  });

  it('uses the current token while it has more than a minute left', async () => {
    signIn(5 * 60_000);
    expect(await tokenManager.getAccessToken()).toBe('old');
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('refreshes once for requests that arrive together, keeping the refresh token when none is returned', async () => {
    signIn(30_000);
    refreshMock.mockResolvedValue({ access_token: 'new', expires_in: 3600 });

    const tokens = await Promise.all([tokenManager.getAccessToken(), tokenManager.getAccessToken(), tokenManager.getAccessToken()]);

    expect(tokens).toEqual(['new', 'new', 'new']);
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(refreshMock).toHaveBeenCalledWith('r1', 'demo');
    expect(useSessionStore.getState().session?.refreshToken).toBe('r1');
  });

  it('ends the session as expired when the refresh is refused', async () => {
    signIn(0);
    refreshMock.mockRejectedValue(new Error('invalid_grant'));

    expect(await tokenManager.getAccessToken()).toBeNull();
    expect(useSessionStore.getState()).toMatchObject({ session: null, signedOut: false });
  });
});
