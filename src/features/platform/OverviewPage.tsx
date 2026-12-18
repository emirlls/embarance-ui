import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate } from '@/shared/lib/format';
import { PageHeader, Panel, PanelHeader } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { BarList, DailyColumns, PeriodPicker, StatTile } from './charts';
import type { Period } from './period';
import { getOverview } from './platformApi';

/** The platform admin's start page: how many organizations and accounts there are and what they do. */
export function OverviewPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>(30);
  const overview = useQuery({ queryKey: ['platform-overview', period], queryFn: () => getOverview(period), placeholderData: keepPreviousData });
  const o = overview.data;

  return (
    <>
      <PageHeader title={t('platform.overview.title')} description={t('platform.overview.description')} actions={<PeriodPicker value={period} onChange={setPeriod} />} />
      {overview.isPending ? <Panel><LoadingRows /></Panel> : overview.isError ? (
        <Panel><ErrorState error={overview.error} onRetry={() => void overview.refetch()} /></Panel>
      ) : o ? (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label={t('platform.overview.organizations')} value={o.organizations} detail={t('platform.overview.newInPeriod', { count: o.newOrganizations })} />
            <StatTile label={t('platform.overview.accounts')} value={o.accounts} detail={t('platform.overview.newInPeriod', { count: o.newAccounts })} />
            <StatTile label={t('platform.overview.claims')} value={o.claims} />
            <StatTile label={t('platform.overview.documents')} value={o.documents} detail={t('platform.overview.uploadedInPeriod', { count: o.documentsUploaded })} />
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel>
              <PanelHeader title={t('platform.overview.uploads')} />
              <div className="p-4"><DailyColumns days={o.uploadsByDay} label={(count) => t('platform.documentCount', { count })} /></div>
            </Panel>
            <Panel>
              <PanelHeader title={t('platform.overview.claimsByOrganization')} />
              <div className="p-4">
                {o.claimsByOrganization.length === 0 ? <EmptyState title={t('platform.overview.noClaims')} /> : (
                  <BarList
                    items={o.claimsByOrganization.map((c) => ({ key: c.organizationId, name: c.name, count: c.count }))}
                    label={(count) => t('platform.claimCount', { count })}
                  />
                )}
              </div>
            </Panel>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <PanelHeader title={t('platform.overview.recentOrganizations')} actions={<Link to="/admin/tenants" className="text-[13px] font-medium text-petrol hover:underline">{t('platform.overview.all')}</Link>} />
              <ul className="divide-y divide-line">
                {o.recentOrganizations.map((org) => (
                  <li key={org.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="truncate font-medium">{org.name}</span>
                    <span className="shrink-0 text-[13px] text-ink-faint">{formatDate(org.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel>
              <PanelHeader title={t('platform.overview.recentAccounts')} actions={<Link to="/admin/users" className="text-[13px] font-medium text-petrol hover:underline">{t('platform.overview.all')}</Link>} />
              <ul className="divide-y divide-line">
                {o.recentAccounts.map((account) => (
                  <li key={account.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{account.name ?? account.userName}</span>
                      <span className="block truncate text-[13px] text-ink-faint">{account.email}</span>
                    </span>
                    <span className="shrink-0 text-[13px] text-ink-faint">{formatDate(account.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : null}
    </>
  );
}
