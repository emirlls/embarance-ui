import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { RequireAuth } from './guards';

function LoginProbe() {
  const state = useLocation().state as { from?: string } | null;
  return <p>from: {state?.from ?? 'none'}</p>;
}

const renderAt = (path: string) => {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginProbe /> },
      { element: <RequireAuth />, children: [{ path: '/claims', element: <p>claims</p> }] },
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
  beforeEach(() => useSessionStore.setState({ session: null, signedOut: false }));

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
});
