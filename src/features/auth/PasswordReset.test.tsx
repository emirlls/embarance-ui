import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes } from 'react-router';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { LoginPage } from './LoginPage';
import { resetPassword, sendPasswordResetLink, verifyPasswordResetLink } from './passwordResetApi';
import { ResetPasswordPage } from './ResetPasswordPage';

vi.mock('@/shared/auth/oauthClient', () => ({ requestPasswordToken: vi.fn(), requestRefreshToken: vi.fn() }));
vi.mock('./signUpApi', () => ({ getSignUpStatus: vi.fn().mockResolvedValue({ isEnabled: false }), signUpStatusKey: ['sign-up-status'] }));
vi.mock('./passwordResetApi', () => ({ sendPasswordResetLink: vi.fn(), verifyPasswordResetLink: vi.fn(), resetPassword: vi.fn() }));
const sendMock = vi.mocked(sendPasswordResetLink);
const verifyMock = vi.mocked(verifyPasswordResetLink);
const resetMock = vi.mocked(resetPassword);

const failWith = (status: number, message?: string, code?: string) =>
  new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined,
    { status, data: { error: { message, code } }, headers: {}, statusText: '', config: {} } as AxiosResponse);

const requestLink = async (email = 'emir@example.test') => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-posta'), email);
  await user.click(screen.getByRole('button', { name: 'Bağlantı gönder' }));
};

const resetLink = '/reset-password?userId=u-1&resetToken=a%2Bb%2Fc%3D';

const renderResetFlow = (route = resetLink) => renderWithProviders(
  <Routes>
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/login" element={<LoginPage />} />
  </Routes>,
  { route },
);

const choosePassword = async (password = 'Yeni!Parola1', repeat = password) => {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Yeni parola'), password);
  await user.type(screen.getByLabelText('Yeni parola tekrarı'), repeat);
  await user.click(screen.getByRole('button', { name: 'Parolayı değiştir' }));
};

describe('password reset', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    useSessionStore.setState({ session: null, organization: null, signedOut: false });
    await i18n.changeLanguage('tr');
  });

  it('offers the way to a new password from the sign-in page', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByRole('link', { name: 'Parolamı unuttum' })).toHaveAttribute('href', '/forgot-password');
  });

  it('sends the link to the account with the address', async () => {
    sendMock.mockResolvedValue();
    renderWithProviders(<ForgotPasswordPage />);
    await requestLink(' emir@example.test ');

    expect(sendMock).toHaveBeenCalledWith('emir@example.test');
    expect(await screen.findByText('Yeni parola belirleme bağlantısını emir@example.test adresine gönderdik.')).toBeInTheDocument();
  });

  it('says so under the field when no account uses the address', async () => {
    sendMock.mockRejectedValue(failWith(400, 'x', 'Embarance:Account:EmailNotRegistered'));
    renderWithProviders(<ForgotPasswordPage />);
    await requestLink();

    expect(await screen.findByText('Bu e-posta adresiyle kayıtlı hesap yok.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-posta')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText(/adresine gönderdik/)).not.toBeInTheDocument();
  });

  it('asks to wait when a link was sent a short while ago', async () => {
    sendMock.mockRejectedValue(failWith(400, 'x', 'Embarance:Account:ResetLinkRecentlySent'));
    renderWithProviders(<ForgotPasswordPage />);
    await requestLink();

    expect(await screen.findByRole('alert')).toHaveTextContent('Bu adrese kısa süre önce bir bağlantı gönderildi.');
  });

  it('asks for a valid e-mail address before sending anything', async () => {
    renderWithProviders(<ForgotPasswordPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('E-posta'), 'emir');
    await user.click(screen.getByRole('button', { name: 'Bağlantı gönder' }));

    expect(await screen.findByText('Geçerli bir e-posta adresi girin.')).toBeInTheDocument();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('sets the new password with the link and sends the person to sign in', async () => {
    verifyMock.mockResolvedValue(true);
    resetMock.mockResolvedValue();
    renderResetFlow();
    await choosePassword();

    expect(verifyMock).toHaveBeenCalledWith('u-1', 'a+b/c=');
    expect(resetMock).toHaveBeenCalledWith({ userId: 'u-1', resetToken: 'a+b/c=', password: 'Yeni!Parola1' });
    expect(await screen.findByText('Parolanız değişti. Yeni parolanızla oturum açın.')).toBeInTheDocument();
  });

  it('checks that the two passwords match', async () => {
    verifyMock.mockResolvedValue(true);
    renderResetFlow();
    await choosePassword('Yeni!Parola1', 'Yeni!Parola2');

    expect(await screen.findByText('Parolalar aynı değil.')).toBeInTheDocument();
    expect(resetMock).not.toHaveBeenCalled();
  });

  it('shows why the server refused the password', async () => {
    verifyMock.mockResolvedValue(true);
    resetMock.mockRejectedValue(failWith(400, 'Parola en az bir rakam içermeli.'));
    renderResetFlow();
    await choosePassword();

    expect(await screen.findByText('Parola en az bir rakam içermeli.')).toBeInTheDocument();
  });

  it.each([
    ['an expired or used link', resetLink, true],
    ['a link without its token', '/reset-password?userId=u-1', false],
  ])('explains %s and offers a new one', async (_, route, checked) => {
    verifyMock.mockResolvedValue(false);
    renderResetFlow(route);

    expect(await screen.findByText('Bu bağlantı geçersiz ya da süresi dolmuş.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Yeni bağlantı iste' })).toHaveAttribute('href', '/forgot-password');
    expect(screen.queryByLabelText('Yeni parola')).not.toBeInTheDocument();
    expect(verifyMock).toHaveBeenCalledTimes(checked ? 1 : 0);
  });
});
