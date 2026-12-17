import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestPasswordToken } from '@/shared/auth/oauthClient';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { RegisterPage } from './RegisterPage';
import { getSignUpStatus, signUp } from './signUpApi';

vi.mock('@/shared/auth/oauthClient', () => ({ requestPasswordToken: vi.fn(), requestRefreshToken: vi.fn() }));
vi.mock('./signUpApi', () => ({ getSignUpStatus: vi.fn(), signUp: vi.fn(), signUpStatusKey: ['sign-up-status'] }));
const tokenMock = vi.mocked(requestPasswordToken);
const statusMock = vi.mocked(getSignUpStatus);
const signUpMock = vi.mocked(signUp);

const failWith = (status: number, message?: string) =>
  new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined,
    { status, data: { error: { message } }, headers: {}, statusText: '', config: {} } as AxiosResponse);

const fill = async (code = 'Deneme Sigorta', password = 'Kurucu!Parola1', repeat = password) => {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Organizasyon kodu'), code);
  await user.type(screen.getByLabelText('E-posta'), 'kurucu@example.test');
  await user.type(screen.getByLabelText('Parola'), password);
  await user.type(screen.getByLabelText('Parola tekrarı'), repeat);
  await user.click(screen.getByRole('button', { name: 'Organizasyonu aç' }));
};

describe('RegisterPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    useSessionStore.setState({ session: null, signedOut: false });
    statusMock.mockResolvedValue({ isEnabled: true });
    await i18n.changeLanguage('tr');
  });

  it('opens the organization and signs the founder in to it', async () => {
    signUpMock.mockResolvedValue({ organizationId: 'o1', organizationCode: 'deneme-sigorta', userName: 'admin' });
    tokenMock.mockResolvedValue({ access_token: 't', refresh_token: 'r', expires_in: 3600 });
    renderWithProviders(<RegisterPage />);

    await fill();

    expect(signUpMock).toHaveBeenCalledWith({ organizationCode: 'deneme-sigorta', emailAddress: 'kurucu@example.test', password: 'Kurucu!Parola1' });
    expect(tokenMock).toHaveBeenCalledWith('kurucu@example.test', 'Kurucu!Parola1', 'deneme-sigorta');
    expect(useSessionStore.getState().session?.tenant).toBe('deneme-sigorta');
    expect(localStorage.getItem('embarance.lastTenant')).toBe('deneme-sigorta');
  });

  it('asks for the same password twice before sending anything', async () => {
    renderWithProviders(<RegisterPage />);

    await fill('deneme', 'Kurucu!Parola1', 'Baska!Parola1');

    expect(await screen.findByText('Parolalar aynı değil.')).toBeInTheDocument();
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('shows a taken code next to the code field', async () => {
    signUpMock.mockRejectedValue(failWith(409, 'Bu organizasyon kodu kullanılıyor. Başka bir kod seçin.'));
    renderWithProviders(<RegisterPage />);

    await fill();

    expect(await screen.findByText('Bu organizasyon kodu kullanılıyor. Başka bir kod seçin.')).toBeInTheDocument();
    expect(tokenMock).not.toHaveBeenCalled();
  });

  it('shows the password rules the server refused', async () => {
    signUpMock.mockRejectedValue(failWith(400, 'Şifre en az bir büyük harf içermeli.'));
    renderWithProviders(<RegisterPage />);

    await fill();

    expect(await screen.findByText('Şifre en az bir büyük harf içermeli.')).toBeInTheDocument();
  });

  it('explains that sign-up is closed instead of showing the form', async () => {
    statusMock.mockResolvedValue({ isEnabled: false });
    renderWithProviders(<RegisterPage />);

    expect(await screen.findByText('Yeni organizasyon kaydı kapalı')).toBeInTheDocument();
    expect(screen.queryByLabelText('Organizasyon kodu')).toBeNull();
  });
});
