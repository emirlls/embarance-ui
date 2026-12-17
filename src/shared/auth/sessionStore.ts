import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Session {
  accessToken: string;
  refreshToken: string | null;
  /** Epoch milliseconds when the access token expires. */
  expiresAt: number;
  /**
   * Name of the organization signed in to; `null` for the platform administrator. The API resolves the `__tenant`
   * header by id or by name, so the name the user typed is all a request needs.
   */
  tenant: string | null;
}

interface SessionState {
  session: Session | null;
  /** True when the user ended the session themself, so sign-in does not return to their last page. */
  signedOut: boolean;
  set: (session: Session) => void;
  /** Ends the session; by default because it could not be renewed. */
  clear: (reason?: 'expired' | 'signedOut') => void;
}

/** The signed-in session, kept across reloads. Only tokens and the tenant: user data comes from the API. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      signedOut: false,
      set: (session) => set({ session, signedOut: false }),
      clear: (reason = 'expired') => set({ session: null, signedOut: reason === 'signedOut' }),
    }),
    {
      name: 'embarance.session',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ session: state.session, signedOut: state.signedOut }),
    },
  ),
);

export const getSession = () => useSessionStore.getState().session;
