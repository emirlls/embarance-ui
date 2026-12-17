import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { getSignUpStatus } from '@/features/auth/signUpApi';
import { OrganizationsPage } from './OrganizationsPage';
import { getMyOrganizations, openOrganization } from './organizationsApi';

vi.mock('./organizationsApi', () => ({ getMyOrganizations: vi.fn(), openOrganization: vi.fn(), myOrganizationsKey: ['my-organizations'] }));
vi.mock('@/features/auth/signUpApi', () => ({ getSignUpStatus: vi.fn(), signUpStatusKey: ['sign-up-status'] }));
const listMock = vi.mocked(getMyOrganizations);
const openMock = vi.mocked(openOrganization);

const leylek = { id: 'o1', code: 'leylek-sigorta', role: 0 as const };
const lojistik = { id: 'o2', code: 'ornek-lojistik', role: 4 as const };

const renderPage = (state?: unknown) => {
  const router = createMemoryRouter(
    [{ path: '/organizations', element: <OrganizationsPage /> }, { path: '/claims', element: <p>claims</p> }, { path: '/', element: <p>home</p> }],
    { initialEntries: [{ pathname: '/organizations', state }] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

describe('OrganizationsPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    useSessionStore.setState({
      session: { accessToken: 't', refreshToken: null, expiresAt: Date.now() + 3_600_000 },
      organization: null,
      lastOrganizationId: null,
      signedOut: false,
    });
    vi.mocked(getSignUpStatus).mockResolvedValue({ isEnabled: true });
    await i18n.changeLanguage('tr');
  });

  it('goes straight into the only organization, to the page asked for', async () => {
    listMock.mockResolvedValue([leylek]);
    renderPage({ from: '/claims' });

    expect(await screen.findByText('claims')).toBeInTheDocument();
    expect(useSessionStore.getState().organization).toEqual({ id: 'o1', code: 'leylek-sigorta' });
  });

  it('lets an account of several organizations pick one, the last one marked', async () => {
    useSessionStore.setState({ lastOrganizationId: 'o2' });
    listMock.mockResolvedValue([leylek, lojistik]);
    renderPage();

    const last = await screen.findByRole('button', { name: /ornek-lojistik/ });
    expect(last).toHaveTextContent('Son kullanılan');
    expect(last).toHaveTextContent('Denetçi');
    await userEvent.click(screen.getByRole('button', { name: /leylek-sigorta/ }));

    expect(await screen.findByText('home')).toBeInTheDocument();
    expect(useSessionStore.getState()).toMatchObject({ organization: { id: 'o1', code: 'leylek-sigorta' }, lastOrganizationId: 'o1' });
  });

  it('does not pick for someone switching on purpose', async () => {
    useSessionStore.setState({ organization: { id: 'o1', code: 'leylek-sigorta' } });
    listMock.mockResolvedValue([leylek]);
    renderPage({ switching: true });

    expect(await screen.findByRole('button', { name: /leylek-sigorta/ })).toHaveTextContent('Şu an açık');
  });

  it('lets an account without an organization open one and work in it', async () => {
    listMock.mockResolvedValue([]);
    openMock.mockResolvedValue({ id: 'o3', code: 'leylek-lojistik', role: 0 });
    renderPage();

    expect(await screen.findByText('Henüz bir organizasyonun üyesi değilsiniz')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Organizasyon kodu'), 'Leylek Lojistik');
    await userEvent.click(screen.getByRole('button', { name: 'Organizasyonu aç' }));

    expect(await screen.findByText('home')).toBeInTheDocument();
    expect(openMock).toHaveBeenCalledWith('leylek-lojistik');
    expect(useSessionStore.getState().organization).toEqual({ id: 'o3', code: 'leylek-lojistik' });
  });

  it('shows a taken code next to the code field', async () => {
    listMock.mockResolvedValue([]);
    openMock.mockRejectedValue(new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined,
      { status: 409, data: { error: { message: 'Bu organizasyon kodu kullanılıyor.' } }, headers: {}, statusText: '', config: {} } as AxiosResponse));
    renderPage();

    await userEvent.type(await screen.findByLabelText('Organizasyon kodu'), 'leylek-sigorta');
    await userEvent.click(screen.getByRole('button', { name: 'Organizasyonu aç' }));

    expect(await screen.findByText('Bu organizasyon kodu kullanılıyor.')).toBeInTheDocument();
    expect(useSessionStore.getState().organization).toBeNull();
  });

  it('asks a member-less account to be added when no one may open organizations', async () => {
    vi.mocked(getSignUpStatus).mockResolvedValue({ isEnabled: false });
    listMock.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText(/yöneticisinden sizi eklemesini isteyin/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Organizasyon kodu')).not.toBeInTheDocument();
  });
});
