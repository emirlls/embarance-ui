import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { http } from '@/shared/api/http';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { HomeRedirect, RequireAuth, RequireOrganization } from './guards';

function LoginProbe() {
  const state = useLocation().state as { from?: string } | null;
  return <p>from: {state?.from ?? 'none'}</p>;
}

function OrganizationsProbe() {
  const state = useLocation().state as { from?: string } | null;
  return <p>pick an organization, then {state?.from ?? 'home'}</p>;
}

/** The application configuration the API answers: which organization the request ended up in, and the policies. */
const answerConfig = (tenantId: string | null, policies: Record<string, boolean> = {}) => {
  http.defaults.adapter = async (config) => ({
    data: {
      auth: { grantedPolicies: policies },
      currentUser: { isAuthenticated: true, id: 'u1', userName: 'emir.leylek', name: null, surName: null, tenantId, roles: [] },
      currentTenant: { id: tenantId, name: null, isAvailable: tenantId !== null },
    },
    status: 200, statusText: '', headers: {}, config,
  });
};

const signIn = () => useSessionStore.getState().set({ accessToken: 't', refreshToken: null, expiresAt: Date.now() + 3_600_000 });

const renderAt = (path: string) => {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginProbe /> },
      { path: '/welcome', element: <p>welcome</p> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/organizations', element: <OrganizationsProbe /> },
          {
            element: <RequireOrganization />,
            children: [
              { path: '/', element: <HomeRedirect><p>home</p></HomeRedirect> },
              { path: '/claims', element: <p>claims</p> },
              { path: '/admin/overview', element: <p>platform overview</p> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

describe('RequireAuth', () => {
  beforeEach(() => useSessionStore.setState({ session: null, organization: null, signedOut: false }));

  it('remembers the page when the session ran out, to return after signing in again', () => {
    useSessionStore.getState().clear();
    renderAt('/claims?status=4');
    expect(screen.getByText('from: /claims?status=4')).toBeInTheDocument();
  });

  // The next person to sign in may be someone else, who must start from their own home page.
  it('forgets the page when the user signed out', () => {
    useSessionStore.getState().clear('signedOut');
    renderAt('/claims');
    expect(screen.getByText('from: none')).toBeInTheDocument();
  });

  it('shows a visitor the introduction instead of the sign-in form at the start address', () => {
    renderAt('/');
    expect(screen.getByText('welcome')).toBeInTheDocument();
  });
});

describe('RequireOrganization', () => {
  beforeEach(() => useSessionStore.setState({ session: null, organization: null, signedOut: false }));

  it('sends a signed-in account to pick an organization first, then to the page asked for', async () => {
    signIn();
    answerConfig(null);
    renderAt('/claims');
    expect(await screen.findByText('pick an organization, then /claims')).toBeInTheDocument();
  });

  it('lets the account in to the organization it picked', async () => {
    signIn();
    useSessionStore.getState().selectOrganization({ id: 'o1', code: 'leylek-sigorta' });
    answerConfig('o1');
    renderAt('/claims');
    expect(await screen.findByText('claims')).toBeInTheDocument();
  });

  it('drops an organization the account is no longer a member of', async () => {
    signIn();
    useSessionStore.getState().selectOrganization({ id: 'o1', code: 'leylek-sigorta' });
    answerConfig(null);
    renderAt('/claims');
    expect(await screen.findByText('pick an organization, then /claims')).toBeInTheDocument();
    expect(useSessionStore.getState().organization).toBeNull();
  });

  it('lets the platform administrator in without an organization, starting on the platform overview', async () => {
    signIn();
    answerConfig(null, { 'AbpTenantManagement.Tenants': true });
    renderAt('/');
    expect(await screen.findByText('platform overview')).toBeInTheDocument();
  });

  it('keeps the platform administrator in an organization the API let them visit', async () => {
    signIn();
    useSessionStore.getState().selectOrganization({ id: 'o2', code: 'ornek-kasko', visiting: true });
    answerConfig('o2', { 'Embarance.Claims.Default': true });
    renderAt('/');
    expect(await screen.findByText('home')).toBeInTheDocument();
    expect(useSessionStore.getState().organization?.visiting).toBe(true);
  });
});
