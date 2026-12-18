import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/shared/auth/sessionStore';
import i18n from '@/shared/i18n';
import { renderWithProviders } from '@/test/render';
import { TenantsPage } from '@/features/admin/TenantsPage';
import { AnalyticsPage } from './AnalyticsPage';
import { OrganizationPanel } from './OrganizationPanel';
import { OverviewPage } from './OverviewPage';
import {
  disableUser, enableUser, getAnalytics, getOrganization, getOrganizations, getOverview, getUsers,
  type PlatformAnalytics, type PlatformOrganizationDetail, type PlatformOverview, type PlatformUser,
} from './platformApi';
import { UsersPage } from './UsersPage';
import { VisitBanner } from './VisitBanner';

vi.mock('./platformApi', () => ({
  getOverview: vi.fn(), getOrganizations: vi.fn(), getOrganization: vi.fn(), getUsers: vi.fn(),
  disableUser: vi.fn(), enableUser: vi.fn(), getAnalytics: vi.fn(),
}));
vi.mock('./platformSettingsApi', () => ({ getPlatformSettings: vi.fn().mockResolvedValue({ isOrganizationSignUpEnabled: true }), updatePlatformSettings: vi.fn(), platformSettingsKey: ['platform-settings'] }));
vi.mock('@/features/auth/appConfig', () => ({
  usePermission: () => true,
  useAppConfig: () => ({ data: { currentUser: { id: 'me' } } }),
}));

const overview: PlatformOverview = {
  organizations: 3, newOrganizations: 1, accounts: 9, newAccounts: 2, claims: 3, documents: 4, documentsUploaded: 4,
  uploadsByDay: [{ date: '2026-12-17T00:00:00Z', count: 1 }, { date: '2026-12-18T00:00:00Z', count: 3 }],
  claimsByOrganization: [
    { organizationId: 'b', name: 'ornek-kasko', count: 2 },
    { organizationId: 'a', name: 'leylek-sigorta', count: 1 },
  ],
  recentOrganizations: [{ id: 'c', name: 'bos-kurum', createdAt: '2026-12-10T00:00:00Z' }],
  recentAccounts: [{ id: 'u1', userName: 'selin', name: 'Selin Kaya', email: 'selin@example.test', createdAt: '2026-12-11T00:00:00Z' }],
};

const user = (over: Partial<PlatformUser>): PlatformUser => ({
  id: 'u1', userName: 'selin', name: 'Selin', surname: 'Kaya', email: 'selin@example.test', isActive: true,
  isPlatformAdmin: false, createdAt: '2026-12-01T00:00:00Z', lastSignInAt: null,
  organizations: [{ organizationId: 'a', organizationName: 'leylek-sigorta', role: 3, isActive: true }],
  ...over,
});

const detail: PlatformOrganizationDetail = {
  id: 'a', name: 'leylek-sigorta', createdAt: '2026-01-01T00:00:00Z', adminName: 'Emir Leylek', adminEmail: 'emir@example.test',
  members: 2, claims: 5, documents: 7, lastActivityAt: '2026-12-18T09:00:00Z',
  memberList: [
    { userId: 'u1', userName: 'emir', name: 'Emir Leylek', email: 'emir@example.test', role: 0, isActive: true, joinedAt: '2026-01-01T00:00:00Z' },
    { userId: 'u2', userName: 'zeynep', name: null, email: 'zeynep@example.test', role: 3, isActive: false, joinedAt: '2026-02-01T00:00:00Z' },
  ],
};

describe('platform admin', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    useSessionStore.setState({ organization: null });
    await i18n.changeLanguage('tr');
  });

  it('shows the platform at a glance and changes the period', async () => {
    vi.mocked(getOverview).mockResolvedValue(overview);
    renderWithProviders(<OverviewPage />);

    expect(await screen.findByRole('group', { name: 'Kurum' })).toHaveTextContent('3');
    expect(screen.getByRole('group', { name: 'Hesap' })).toHaveTextContent('9');
    expect(screen.getByRole('img', { name: 'ornek-kasko: 2 dosya' })).toBeInTheDocument();
    expect(screen.getByText('bos-kurum')).toBeInTheDocument();
    expect(screen.getByText('Selin Kaya')).toBeInTheDocument();
    expect(getOverview).toHaveBeenLastCalledWith(30);

    await userEvent.setup().click(screen.getByRole('radio', { name: '7 gün' }));
    expect(getOverview).toHaveBeenLastCalledWith(7);
  });

  it('lists accounts with their organizations and disables one after asking', async () => {
    vi.mocked(getUsers).mockResolvedValue({ totalCount: 2, items: [user({}), user({ id: 'me', userName: 'admin', name: null, surname: null, email: 'admin@example.test', isPlatformAdmin: true, organizations: [] })] });
    vi.mocked(disableUser).mockResolvedValue();
    renderWithProviders(<UsersPage />);

    const row = (await screen.findByText('selin@example.test')).closest('tr')!;
    expect(within(row).getByText('leylek-sigorta')).toBeInTheDocument();
    expect(within(row).getByText(/Belge operatörü/)).toBeInTheDocument();
    const own = screen.getByText('admin').closest('tr')!;
    expect(within(own).queryByRole('button', { name: /devre dışı bırak/i })).not.toBeInTheDocument();

    const ui = userEvent.setup();
    await ui.click(within(row).getByRole('button', { name: 'selin hesabını devre dışı bırak' }));
    await ui.click(await screen.findByRole('button', { name: 'Devre dışı bırak' }));
    expect(disableUser).toHaveBeenCalledWith('u1');
  });

  it('enables a disabled account at once', async () => {
    vi.mocked(getUsers).mockResolvedValue({ totalCount: 1, items: [user({ isActive: false })] });
    vi.mocked(enableUser).mockResolvedValue();
    renderWithProviders(<UsersPage />);

    expect(await screen.findByText('Devre dışı')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'selin hesabını etkinleştir' }));
    expect(enableUser).toHaveBeenCalledWith('u1');
  });

  it('searches accounts by name or e-mail', async () => {
    vi.mocked(getUsers).mockResolvedValue({ totalCount: 0, items: [] });
    renderWithProviders(<UsersPage />);

    await userEvent.setup().type(screen.getByPlaceholderText('Ad, kullanıcı adı veya e-posta'), 'selin');
    await vi.waitFor(() => expect(getUsers).toHaveBeenLastCalledWith(expect.objectContaining({ filter: 'selin' })));
  });

  it('shows an organization with its members and opens it read-only', async () => {
    vi.mocked(getOrganization).mockResolvedValue(detail);
    renderWithProviders(
      <Routes>
        <Route path="/admin/tenants" element={<OrganizationPanel organizationId="a" onClose={() => {}} />} />
        <Route path="/" element={<p>Kurum ekranı</p>} />
      </Routes>,
      { route: '/admin/tenants' },
    );

    const dialog = await screen.findByRole('dialog', { name: 'leylek-sigorta' });
    expect(within(dialog).getByText('emir@example.test')).toBeInTheDocument();
    expect(within(dialog).getByText('Çıkarıldı')).toBeInTheDocument();
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Kuruma gir' }));

    expect(useSessionStore.getState().organization).toEqual({ id: 'a', code: 'leylek-sigorta', visiting: true });
    expect(await screen.findByText('Kurum ekranı')).toBeInTheDocument();
  });

  it('reminds the visiting admin where they are and takes them back', async () => {
    useSessionStore.setState({ organization: { id: 'a', code: 'leylek-sigorta', visiting: true } });
    renderWithProviders(
      <Routes>
        <Route path="/" element={<VisitBanner />} />
        <Route path="/admin/overview" element={<p>Genel bakış ekranı</p>} />
      </Routes>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('leylek-sigorta kurumunu platform yöneticisi olarak görüntülüyorsunuz');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Kurumdan çık' }));

    expect(useSessionStore.getState().organization).toBeNull();
    expect(await screen.findByText('Genel bakış ekranı')).toBeInTheDocument();
  });

  it('shows nothing for a member working in their own organization', () => {
    useSessionStore.setState({ organization: { id: 'a', code: 'leylek-sigorta' } });
    renderWithProviders(<VisitBanner />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('lists organizations with their administrator and numbers and opens one', async () => {
    vi.mocked(getOrganizations).mockResolvedValue({ totalCount: 1, items: [{ ...detail, memberList: undefined } as never] });
    vi.mocked(getOrganization).mockResolvedValue(detail);
    renderWithProviders(<TenantsPage />);

    const row = (await screen.findByRole('button', { name: 'leylek-sigorta ayrıntıları' })).closest('tr')!;
    expect(row).toHaveTextContent('Emir Leylek');
    expect(row).toHaveTextContent('emir@example.test');
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual(expect.arrayContaining(['2', '5', '7']));

    await userEvent.setup().click(within(row).getByRole('button', { name: 'leylek-sigorta ayrıntıları' }));
    expect(await screen.findByRole('dialog', { name: 'leylek-sigorta' })).toBeInTheDocument();
  });

  it('compares the organizations rates', async () => {
    const analytics: PlatformAnalytics = {
      overall: {
        from: '', to: '', documentVersionsUploaded: 3, documentVersionsCompleted: 2, averageCompletionSeconds: 30, p95CompletionSeconds: 50,
        textExtractionFinished: 2, textExtractionSucceeded: 2, textExtractionSuccessRate: 1, jobsRetried: 0, jobsRecoveredByRetry: 0, retryRecoveryRate: null,
        modelFields: 0, fieldsCorrected: 0, fieldsRejected: 0, fieldsAddedByReviewers: 0, fieldCorrectionRate: null,
        findingsDetected: 0, findingsReviewed: 0, findingsDismissed: 0, findingFalsePositiveRate: null, documentReviewsCompleted: 0, reviewsPerReviewerDay: null, notMeasured: [],
      },
      byOrganization: [
        { organizationId: 'a', name: 'leylek-sigorta', documentsUploaded: 1, documentsCompleted: 1, textExtractionSuccessRate: 1, fieldCorrectionRate: null, findingFalsePositiveRate: null, averageCompletionSeconds: 30 },
        { organizationId: 'c', name: 'bos-kurum', documentsUploaded: 0, documentsCompleted: 0, textExtractionSuccessRate: null, fieldCorrectionRate: null, findingFalsePositiveRate: null, averageCompletionSeconds: null },
      ],
    };
    vi.mocked(getAnalytics).mockResolvedValue(analytics);
    renderWithProviders(<AnalyticsPage />);

    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText('bos-kurum').closest('tr')).toHaveTextContent('—');
  });
});
