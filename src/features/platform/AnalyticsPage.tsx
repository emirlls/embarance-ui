import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { duration, PilotMetricsPanels } from '@/features/admin/PilotMetricsPanels';
import { formatNumber, formatPercent } from '@/shared/lib/format';
import { PageHeader, Panel, PanelHeader } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { PeriodPicker } from './charts';
import type { Period } from './period';
import { getAnalytics } from './platformApi';

/** How well reading and review work across the platform, and in each organization. */
export function AnalyticsPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>(30);
  const analytics = useQuery({ queryKey: ['platform-analytics', period], queryFn: () => getAnalytics(period), placeholderData: keepPreviousData });
  const a = analytics.data;

  return (
    <>
      <PageHeader title={t('platform.analytics.title')} description={t('platform.analytics.description')} actions={<PeriodPicker value={period} onChange={setPeriod} />} />
      {analytics.isPending ? <Panel><LoadingRows /></Panel> : analytics.isError ? (
        <Panel><ErrorState error={analytics.error} onRetry={() => void analytics.refetch()} /></Panel>
      ) : a ? (
        <div className="flex flex-col gap-5">
          <PilotMetricsPanels metrics={a.overall} />
          <Panel>
            <PanelHeader title={t('platform.analytics.byOrganization')} />
            <div className="overflow-x-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>{t('platform.analytics.organization')}</Th>
                    <Th className="text-right">{t('pilot.uploaded')}</Th>
                    <Th className="text-right">{t('pilot.textSuccess')}</Th>
                    <Th className="text-right">{t('pilot.correctionRate')}</Th>
                    <Th className="text-right">{t('pilot.falsePositive')}</Th>
                    <Th className="text-right">{t('pilot.averageCompletion')}</Th>
                  </tr>
                </thead>
                <tbody>
                  {a.byOrganization.map((o) => (
                    <Tr key={o.organizationId}>
                      <Td className="font-medium">{o.name}</Td>
                      <Td className="text-right tabular-nums">{formatNumber(o.documentsUploaded)}</Td>
                      <Td className="text-right tabular-nums">{formatPercent(o.textExtractionSuccessRate)}</Td>
                      <Td className="text-right tabular-nums">{formatPercent(o.fieldCorrectionRate)}</Td>
                      <Td className="text-right tabular-nums">{formatPercent(o.findingFalsePositiveRate)}</Td>
                      <Td className="text-right tabular-nums">{duration(t, o.averageCompletionSeconds)}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Panel>
        </div>
      ) : null}
    </>
  );
}
