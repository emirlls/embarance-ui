import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAppConfig } from '@/features/auth/appConfig';
import { useUserName } from '@/features/users/userLookup';
import { ClaimStatusBadge, PriorityBadge, SlaIndicator } from '@/shared/domain/badges';
import { ClaimStatus, enumKey } from '@/shared/domain/enums';
import { formatNumber, formatRelative } from '@/shared/lib/format';
import { useCountUp } from '@/shared/lib/useCountUp';
import { cn } from '@/shared/lib/cn';
import { PageHeader, Panel, PanelHeader } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { useDashboard, type Dashboard } from './api';

/** Status colours of the distribution bar, in workflow order. */
const statusColour: Record<number, string> = {
  [ClaimStatus.Draft]: 'bg-line-strong',
  [ClaimStatus.Submitted]: 'bg-petrol/40',
  [ClaimStatus.DocumentsPending]: 'bg-caution/60',
  [ClaimStatus.Processing]: 'bg-petrol/70',
  [ClaimStatus.ReviewRequired]: 'bg-marker',
  [ClaimStatus.InReview]: 'bg-marker/70',
  [ClaimStatus.WaitingForInformation]: 'bg-caution',
  [ClaimStatus.ReadyForDecision]: 'bg-ok',
  [ClaimStatus.ProcessingFailed]: 'bg-risk',
};

function Attention({ dashboard }: { dashboard: Dashboard }) {
  const { t } = useTranslation();
  const items = [
    { value: dashboard.claimsAwaitingReview, label: t('dashboard.awaitingReview'), to: '/review-queue', alert: false },
    { value: dashboard.slaOverdue, label: t('dashboard.slaOverdue'), to: '/claims', alert: dashboard.slaOverdue > 0 },
    { value: dashboard.slaDueSoon, label: t('dashboard.slaDueSoon', { hours: dashboard.slaDueSoonHours }), to: '/claims', alert: false },
    { value: dashboard.claimsMissingDocuments, label: t('dashboard.missingDocuments'), to: '/claims', alert: false },
    { value: dashboard.documentsFailed, label: t('dashboard.documentsFailed'), to: '/claims', alert: dashboard.documentsFailed > 0 },
  ];
  return (
    <Panel className="grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
      {items.map((item) => (
        <Link key={item.label} to={item.to} className="flex flex-col gap-1 px-5 py-4 hover:bg-paper">
          <span className={cn('text-[28px] font-semibold leading-none', item.alert ? 'text-risk' : item.value > 0 ? 'text-ink' : 'text-ink-faint')}>
            <CountUp value={item.value} />
          </span>
          <span className="text-ink-soft">{item.label}</span>
        </Link>
      ))}
    </Panel>
  );
}

/** Counts once to the number, so a changed figure catches the eye; screen readers get the final value. */
function CountUp({ value }: { value: number }) {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden>{formatNumber(shown)}</span>
      <span className="sr-only">{formatNumber(value)}</span>
    </>
  );
}

function StatusDistribution({ dashboard }: { dashboard: Dashboard }) {
  const { t } = useTranslation();
  const total = dashboard.openClaims;
  return (
    <Panel>
      <PanelHeader title={t('dashboard.openClaims', { count: total })} />
      <div className="p-4">
        {total === 0 ? <p className="text-ink-soft">{t('dashboard.noOpenClaims')}</p> : (
          <>
            <div className="flex h-3 overflow-hidden rounded-full bg-paper" role="img" aria-label={t('dashboard.distribution')}>
              {dashboard.claimsByStatus.map((s) => (
                <div key={s.status} className={statusColour[s.status] ?? 'bg-line'} style={{ width: `${(s.count / total) * 100}%` }} />
              ))}
            </div>
            <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {dashboard.claimsByStatus.map((s) => (
                <li key={s.status}>
                  <Link to={`/claims?status=${s.status}`} className="flex items-center gap-2 hover:underline">
                    <span className={cn('size-2.5 rounded-full', statusColour[s.status] ?? 'bg-line')} aria-hidden />
                    <span className="flex-1">{t(enumKey(ClaimStatus, 'ClaimStatus', s.status))}</span>
                    <span className="font-medium">{formatNumber(s.count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Panel>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const dashboard = useDashboard();
  const { data: config } = useAppConfig();
  const userName = useUserName();
  const name = config?.currentUser.name || config?.currentUser.userName;

  return (
    <>
      <PageHeader title={t('dashboard.title', { name })} description={t('dashboard.description')} />
      {dashboard.isPending ? <Panel><LoadingRows rows={4} /></Panel> : dashboard.isError ? (
        <Panel><ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} /></Panel>
      ) : (
        <div className="flex flex-col gap-5">
          <Attention dashboard={dashboard.data} />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <StatusDistribution dashboard={dashboard.data} />
            <Panel>
              <PanelHeader title={t('dashboard.recent')} actions={<Link to="/claims" className="text-petrol hover:underline">{t('dashboard.allClaims')}</Link>} />
              {dashboard.data.recentClaims.length === 0 ? <EmptyState title={t('dashboard.noRecent')} /> : (
                <Table>
                  <thead>
                    <tr>
                      <Th>{t('claims.fields.claimNumber')}</Th>
                      <Th>{t('claims.fields.status')}</Th>
                      <Th>{t('claims.fields.priority')}</Th>
                      <Th>{t('claims.fields.sla')}</Th>
                      <Th>{t('claims.fields.assignee')}</Th>
                      <Th>{t('dashboard.changed')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.data.recentClaims.map((c) => (
                      <Tr key={c.id}>
                        <Td className="whitespace-nowrap"><Link to={`/claims/${c.id}`} className="font-medium text-petrol hover:underline">{c.claimNumber}</Link></Td>
                        <Td><ClaimStatusBadge status={c.status} /></Td>
                        <Td><PriorityBadge priority={c.priority} /></Td>
                        <Td className="whitespace-nowrap"><SlaIndicator slaDueAt={c.slaDueAt} status={c.status} /></Td>
                        <Td className="whitespace-nowrap">{userName(c.assignedUserId) ?? <span className="text-ink-faint">{t('claims.unassigned')}</span>}</Td>
                        <Td className="whitespace-nowrap text-ink-soft">{formatRelative(c.changedAt)}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
