import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSignUpStatus } from '@/features/auth/signUpApi';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { WelcomePage } from './WelcomePage';

vi.mock('@/features/auth/signUpApi', () => ({ getSignUpStatus: vi.fn(), signUpStatusKey: ['sign-up-status'] }));
const statusMock = vi.mocked(getSignUpStatus);

const hero = () => within(screen.getByRole('main'));

describe('WelcomePage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    document.documentElement.classList.remove('dark');
    useSessionStore.setState({ session: null, signedOut: false });
    await i18n.changeLanguage('tr');
  });

  it('invites a visitor to open an organization while sign-up is open', async () => {
    statusMock.mockResolvedValue({ isEnabled: true });
    renderWithProviders(<WelcomePage />);

    expect((await hero().findAllByRole('link', { name: 'Organizasyonunuzu açın' }))[0]).toHaveAttribute('href', '/register');
    expect(hero().getAllByRole('link', { name: 'Oturum aç' })[0]).toHaveAttribute('href', '/login');
  });

  it('offers only sign-in once the platform has closed sign-up', async () => {
    statusMock.mockResolvedValue({ isEnabled: false });
    renderWithProviders(<WelcomePage />);

    await hero().findAllByRole('link', { name: 'Oturum aç' });
    expect(screen.queryByRole('link', { name: 'Organizasyonunuzu açın' })).not.toBeInTheDocument();
  });

  it('sends a signed-in user back to the console', async () => {
    useSessionStore.setState({ session: { accessToken: 't', refreshToken: 'r', expiresAt: Date.now() + 60_000, tenant: 'demo' } as never });
    renderWithProviders(<WelcomePage />);

    expect(hero().getAllByRole('link', { name: 'Konsola dön' })[0]).toHaveAttribute('href', '/');
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('shows the chosen screen in the light theme', async () => {
    statusMock.mockResolvedValue({ isEnabled: true });
    renderWithProviders(<WelcomePage />);

    await userEvent.setup().click(screen.getByRole('button', { name: /Pano/ }));

    expect(screen.getByRole('button', { name: /Pano/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: /pano/i })).toHaveAttribute('src', '/welcome/dashboard-light.jpg');
  });
});
