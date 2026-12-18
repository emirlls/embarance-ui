import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { http } from '@/shared/api/http';
import { Field, Input } from '@/shared/ui/field';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';
import { PilotMetricsPanels, type PilotMetrics } from './PilotMetricsPanels';

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** What the pilot measured, without targets: rates stay empty until there is something to measure. */
export function PilotReportPage() {
  const { t } = useTranslation();
  const today = new Date();
  const [from, setFrom] = useState(isoDay(new Date(today.getTime() - 30 * 86_400_000)));
  const [to, setTo] = useState(isoDay(today));
  const valid = from && to && from < to;

  const report = useQuery({
    queryKey: ['pilot-metrics', from, to],
    queryFn: async () => (await http.get<PilotMetrics>('/api/app/reports/pilot-metrics', {
      params: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
    })).data,
    enabled: Boolean(valid),
  });
  const m = report.data;

  return (
    <>
      <PageHeader title={t('pilot.title')} description={t('pilot.description')} />
      <Panel className="mb-5 flex flex-wrap items-end gap-4 p-4">
        <Field label={t('pilot.from')} htmlFor="pilot-from"><Input id="pilot-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={t('pilot.to')} htmlFor="pilot-to"><Input id="pilot-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
        {!valid ? <p role="alert" className="pb-2 text-risk">{t('pilot.invalidRange')}</p> : null}
      </Panel>
      {report.isPending && valid ? <Panel><LoadingRows /></Panel> : report.isError ? (
        <Panel><ErrorState error={report.error} onRetry={() => void report.refetch()} /></Panel>
      ) : m ? (
        <PilotMetricsPanels metrics={m} />
      ) : null}
    </>
  );
}
