import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Session {
  accessToken: string;
  refreshToken: string | null;
  /** Epoch milliseconds when the access token expires. */
  expiresAt: number;
}

/** The organization the account works in; the API takes its id in the `__tenant` header. */
export interface Organization {
  id: string;
  code: string;
  /** The platform admin opened the organization read-only; members never have this. */
  visiting?: boolean;
}

interface SessionState {
  session: Session | null;
  /** Picked after signing in; `null` until then, and always for the platform administrator. */
  organization: Organization | null;
  /** The organization picked last, marked first on the next sign-in. Kept after signing out. */
  lastOrganizationId: string | null;
  /** True when the user ended the session themself, so sign-in does not return to their last page. */
  signedOut: boolean;
  set: (session: Session) => void;
  selectOrganization: (organization: Organization | null) => void;
  /** Ends the session; by default because it could not be renewed. */
  clear: (reason?: 'expired' | 'signedOut') => void;
}

/** The signed-in session, kept across reloads. Only tokens and the organization: user data comes from the API. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      organization: null,
      lastOrganizationId: null,
      signedOut: false,
      set: (session) => set({ session, signedOut: false }),
      selectOrganization: (organization) =>
        set((state) => ({ organization, lastOrganizationId: organization?.id ?? state.lastOrganizationId })),
      clear: (reason = 'expired') => set({ session: null, organization: null, signedOut: reason === 'signedOut' }),
    }),
    {
      name: 'embarance.session',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        session: state.session,
        organization: state.organization,
        lastOrganizationId: state.lastOrganizationId,
        signedOut: state.signedOut,
      }),
    },
  ),
);

export const getSession = () => useSessionStore.getState().session;
export const getOrganization = () => useSessionStore.getState().organization;
