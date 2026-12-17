import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { AccountPage } from './AccountPage';
import { changePassword, getProfile, updateProfile } from './accountApi';

vi.mock('./accountApi', () => ({ getProfile: vi.fn(), updateProfile: vi.fn(), changePassword: vi.fn(), profileKey: ['my-profile'] }));
const profile = { userName: 'admin', email: 'kurucu@example.test', name: null, surname: null, phoneNumber: null, concurrencyStamp: 's1' };

describe('AccountPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(getProfile).mockResolvedValue(profile);
    await i18n.changeLanguage('tr');
  });

  it('saves the name with the stamp it was read with', async () => {
    vi.mocked(updateProfile).mockResolvedValue({ ...profile, name: 'Ayşe', concurrencyStamp: 's2' });
    const user = userEvent.setup();
    renderWithProviders(<AccountPage />);

    await user.type(await screen.findByLabelText('Ad'), 'Ayşe');
    await user.click(screen.getByRole('button', { name: 'Profili kaydet' }));

    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ayşe', email: 'kurucu@example.test', concurrencyStamp: 's1' }));
  });

  it('changes the password only when the new one is typed twice the same', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountPage />);

    await user.type(await screen.findByLabelText('Mevcut parola'), 'Eski!Parola1');
    await user.type(screen.getByLabelText('Yeni parola'), 'Yeni!Parola1');
    await user.type(screen.getByLabelText('Yeni parola tekrarı'), 'Yeni!Parola2');
    await user.click(screen.getByRole('button', { name: 'Parolayı değiştir' }));

    expect(await screen.findByText('Parolalar aynı değil.')).toBeInTheDocument();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('shows why the server refused the new password', async () => {
    vi.mocked(changePassword).mockRejectedValue(new AxiosError('x', 'ERR', undefined, undefined,
      { status: 400, data: { error: { message: 'Mevcut parola yanlış.' } }, headers: {}, statusText: '', config: {} } as AxiosResponse));
    const user = userEvent.setup();
    renderWithProviders(<AccountPage />);

    await user.type(await screen.findByLabelText('Mevcut parola'), 'Eski!Parola1');
    await user.type(screen.getByLabelText('Yeni parola'), 'Yeni!Parola1');
    await user.type(screen.getByLabelText('Yeni parola tekrarı'), 'Yeni!Parola1');
    await user.click(screen.getByRole('button', { name: 'Parolayı değiştir' }));

    expect(changePassword).toHaveBeenCalledWith('Eski!Parola1', 'Yeni!Parola1');
    expect(await screen.findByText('Mevcut parola yanlış.')).toBeInTheDocument();
  });
});
