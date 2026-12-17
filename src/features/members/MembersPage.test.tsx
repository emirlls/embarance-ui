import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppConfig } from '@/features/auth/appConfig';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { MembersPage } from './MembersPage';
import { addMember, changeMemberRole, createAccountMember, deactivateMember, getMembers, type Member } from './membersApi';

vi.mock('./membersApi', () => ({
  membersKey: ['members'],
  getMembers: vi.fn(),
  addMember: vi.fn(),
  createAccountMember: vi.fn(),
  changeMemberRole: vi.fn(),
  deactivateMember: vi.fn(),
  activateMember: vi.fn(),
}));
vi.mock('@/features/auth/appConfig', () => ({ useAppConfig: vi.fn(), usePermission: vi.fn(() => true) }));

const member = (over: Partial<Member>): Member => ({
  id: 'm1', userId: 'u1', userName: 'emir.leylek', name: 'Emir', surname: 'Leylek', email: 'emir@example.test',
  role: 0, isActive: true, joinedAt: '2026-12-01T00:00:00Z', ...over,
});
const self = member({});
const adjuster = member({ id: 'm2', userId: 'u2', userName: 'mehmet', name: null, surname: null, email: 'mehmet@example.test', role: 2 });

describe('MembersPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(useAppConfig).mockReturnValue({ data: { currentUser: { id: 'u1' } } } as ReturnType<typeof useAppConfig>);
    vi.mocked(getMembers).mockResolvedValue({ items: [self, adjuster], totalCount: 2 });
    await i18n.changeLanguage('tr');
  });

  it('lists the members with their roles and keeps one\'s own membership out of reach', async () => {
    renderWithProviders(<MembersPage />);

    const own = (await screen.findByText('emir.leylek')).closest('tr')!;
    expect(within(own).getByText('Organizasyon yöneticisi')).toBeInTheDocument();
    expect(within(own).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(own).queryByRole('button', { name: 'Üyelikten çıkar' })).not.toBeInTheDocument();
  });

  it('changes a member\'s role and removes a member', async () => {
    vi.mocked(changeMemberRole).mockResolvedValue({ ...adjuster, role: 4 });
    vi.mocked(deactivateMember).mockResolvedValue({ ...adjuster, isActive: false });
    renderWithProviders(<MembersPage />);

    const row = (await screen.findByText('mehmet')).closest('tr')!;
    await userEvent.selectOptions(within(row).getByRole('combobox', { name: 'mehmet rolü' }), 'Denetçi');
    expect(changeMemberRole).toHaveBeenCalledWith('m2', 4);

    await userEvent.click(within(row).getByRole('button', { name: 'Üyelikten çıkar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Çıkar' }));
    expect(deactivateMember).toHaveBeenCalledWith('m2');
  });

  it('adds an existing account by its user name or e-mail address', async () => {
    vi.mocked(addMember).mockResolvedValue(member({ id: 'm3', userId: 'u3', userName: 'elif', role: 1 }));
    renderWithProviders(<MembersPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Üye ekle' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Mevcut hesap' }));
    await userEvent.type(screen.getByLabelText('Kullanıcı adı veya e-posta'), 'elif@example.test');
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Hasar yöneticisi');
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }));

    expect(addMember).toHaveBeenCalledWith('elif@example.test', 1);
  });

  it('opens a new account for someone without one', async () => {
    vi.mocked(createAccountMember).mockResolvedValue(member({ id: 'm4', userId: 'u4', userName: 'selin', role: 3 }));
    renderWithProviders(<MembersPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Üye ekle' }));
    await userEvent.type(screen.getByLabelText('Kullanıcı adı'), 'selin');
    await userEvent.type(screen.getByLabelText('E-posta'), 'selin@example.test');
    await userEvent.type(screen.getByLabelText('Parola'), 'Guclu!Parola1');
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Belge operatörü');
    await userEvent.click(screen.getByRole('button', { name: 'Hesabı aç ve ekle' }));

    expect(createAccountMember).toHaveBeenCalledWith({
      userName: 'selin', email: 'selin@example.test', name: null, surname: null, password: 'Guclu!Parola1', role: 3,
    });
  });
});
