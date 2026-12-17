import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestPasswordToken } from '@/shared/auth/oauthClient';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { LoginPage } from './LoginPage';

vi.mock('@/shared/auth/oauthClient', () => ({ requestPasswordToken: vi.fn(), requestRefreshToken: vi.fn() }));
vi.mock('./signUpApi', () => ({ getSignUpStatus: vi.fn().mockResolvedValue({ isEnabled: true }), signUpStatusKey: ['sign-up-status'] }));
const tokenMock = vi.mocked(requestPasswordToken);

const failWith = (status: number) =>
  new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, { status, data: {}, headers: {}, statusText: '', config: {} } as AxiosResponse);

const submit = async (tenant: string) => {
  const user = userEvent.setup();
  if (tenant) await user.type(screen.getByLabelText('Organizasyon kodu'), tenant);
  await user.type(screen.getByLabelText('Kullanıcı adı veya e-posta'), 'ayse');
  await user.type(screen.getByLabelText('Parola'), 'secret');
  await user.click(screen.getByRole('button', { name: 'Oturum aç' }));
};

describe('LoginPage', () => {
  beforeEach(async () => {
    tokenMock.mockReset();
    useSessionStore.setState({ session: null, signedOut: false });
    await i18n.changeLanguage('tr');
  });

  it.each([
    [404, 'Bu kodla bir organizasyon bulunamadı. Kodu kontrol edin.'],
    [400, 'Kullanıcı adı veya parola hatalı.'],
    [429, 'Çok fazla deneme yapıldı. Bir dakika bekleyip tekrar deneyin.'],
  ])('explains a %i answer', async (status, message) => {
    tokenMock.mockRejectedValue(failWith(status));
    renderWithProviders(<LoginPage />);
    await submit('yok-boyle-kurum');
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('signs in to the organization typed and remembers it for next time', async () => {
    tokenMock.mockResolvedValue({ access_token: 't', refresh_token: 'r', expires_in: 3600 });
    renderWithProviders(<LoginPage />);
    await submit(' demo-sigorta ');
    expect(tokenMock).toHaveBeenCalledWith('ayse', 'secret', 'demo-sigorta');
    expect(useSessionStore.getState().session?.tenant).toBe('demo-sigorta');
    expect(localStorage.getItem('embarance.lastTenant')).toBe('demo-sigorta');
  });
});
