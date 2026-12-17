import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { getPlatformSettings, updatePlatformSettings } from './platformSettingsApi';
import { SignUpSettingPanel } from './SignUpSettingPanel';

vi.mock('./platformSettingsApi', () => ({ getPlatformSettings: vi.fn(), updatePlatformSettings: vi.fn(), platformSettingsKey: ['platform-settings'] }));

describe('SignUpSettingPanel', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('tr');
  });

  it('turns organization sign-up off and shows the new state', async () => {
    vi.mocked(getPlatformSettings).mockResolvedValue({ isOrganizationSignUpEnabled: true });
    vi.mocked(updatePlatformSettings).mockResolvedValue({ isOrganizationSignUpEnabled: false });
    renderWithProviders(<SignUpSettingPanel />);

    const toggle = await screen.findByRole('switch', { name: 'Herkes kayıt olup kendi organizasyonunu açabilir' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await userEvent.setup().click(toggle);

    expect(updatePlatformSettings).toHaveBeenCalledWith({ isOrganizationSignUpEnabled: false });
    expect(await screen.findByText('Kayıt kapalı: organizasyonları yalnızca siz açarsınız.')).toBeInTheDocument();
  });
});
