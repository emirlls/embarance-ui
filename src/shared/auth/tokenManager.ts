import { requestRefreshToken, type TokenResponse } from './oauthClient';
import { getSession, useSessionStore, type Session } from './sessionStore';

/** Refresh this long before the access token expires, so a request never leaves with a token about to lapse. */
const RefreshMargin = 60_000;
const LockName = 'embarance.token-refresh';

export const toSession = (token: TokenResponse, tenant: string | null, previousRefreshToken?: string | null): Session => ({
  accessToken: token.access_token,
  // The server rotates refresh tokens; keep the old one only if no new one came back.
  refreshToken: token.refresh_token ?? previousRefreshToken ?? null,
  expiresAt: Date.now() + token.expires_in * 1000,
  tenant,
});

let inFlight: Promise<string | null> | null = null;

/** Runs `work` while holding a lock shared by every tab, so two tabs do not spend the same refresh token. */
const withCrossTabLock = <T,>(work: () => Promise<T>): Promise<T> =>
  typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(LockName, work)
    : work();

const refresh = (): Promise<string | null> => {
  inFlight ??= withCrossTabLock(async () => {
    // Another tab may have refreshed while this one waited for the lock.
    const current = getSession();
    if (!current) return null;
    if (current.expiresAt - RefreshMargin > Date.now()) return current.accessToken;
    if (!current.refreshToken) {
      useSessionStore.getState().clear();
      return null;
    }
    try {
      const token = await requestRefreshToken(current.refreshToken, current.tenant);
      const next = toSession(token, current.tenant, current.refreshToken);
      useSessionStore.getState().set(next);
      return next.accessToken;
    } catch {
      useSessionStore.getState().clear();
      return null;
    }
  }).finally(() => {
    inFlight = null;
  });
  return inFlight;
};

export const tokenManager = {
  /** A valid access token, refreshed when close to expiry; `null` when signed out. */
  async getAccessToken(): Promise<string | null> {
    const session = getSession();
    if (!session) return null;
    return session.expiresAt - RefreshMargin > Date.now() ? session.accessToken : refresh();
  },
  /** Refreshes regardless of expiry: the server refused the current token. */
  async forceRefresh(): Promise<string | null> {
    const session = getSession();
    if (!session) return null;
    useSessionStore.getState().set({ ...session, expiresAt: 0 });
    return refresh();
  },
};
