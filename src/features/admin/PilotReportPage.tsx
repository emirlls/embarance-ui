import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { http } from '@/shared/api/http';
import { formatNumber, formatPercent } from '@/shared/lib/format';
import { Field, Input } from '@/shared/ui/field';
import { PageHeader, Panel, PanelHeader } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';

interface PilotMetrics {
  from: string;
  to: string;
  documentVersionsUploaded: number;
  documentVersionsCompleted: number;
  averageCompletionSeconds: number | null;
  p95CompletionSeconds: number | null;
  textExtractionFinished: number;
  textExtractionSucceeded: number;
  textExtractionSuccessRate: number | null;
  jobsRetried: number;
  jobsRecoveredByRetry: number;
  retryRecoveryRate: number | null;
  modelFields: number;
  fieldsCorrected: number;
  fieldsRejected: number;
  fieldsAddedByReviewers: number;
  fieldCorrectionRate: number | null;
  findingsDetected: number;
  findingsReviewed: number;
  findingsDismissed: number;
  findingFalsePositiveRate: number | null;
  documentReviewsCompleted: number;
  reviewsPerReviewerDay: number | null;
  notMeasured: string[];
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

const duration = (t: TFunction, seconds: number | null) => {
  if (seconds == null) return '—';
  return seconds < 120
    ? t('pilot.seconds', { value: formatNumber(seconds) })
    : t('pilot.minutes', { value: formatNumber(seconds / 60, 1) });
};

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-[20px] font-semibold">{value}</dd>
      {detail ? <dd className="text-[13px] text-ink-faint">{detail}</dd> : null}
    </div>
  );
}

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
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel>
            <PanelHeader title={t('pilot.processing')} />
            <dl className="grid grid-cols-2 divide-line">
              <Metric label={t('pilot.uploaded')} value={formatNumber(m.documentVersionsUploaded)} detail={t('pilot.completed', { count: m.documentVersionsCompleted })} />
              <Metric label={t('pilot.textSuccess')} value={formatPercent(m.textExtractionSuccessRate)} detail={t('pilot.ofFinished', { ok: m.textExtractionSucceeded, total: m.textExtractionFinished })} />
              <Metric label={t('pilot.averageCompletion')} value={duration(t, m.averageCompletionSeconds)} />
              <Metric label={t('pilot.p95Completion')} value={duration(t, m.p95CompletionSeconds)} />
              <Metric label={t('pilot.retryRecovery')} value={formatPercent(m.retryRecoveryRate)} detail={t('pilot.ofRetried', { ok: m.jobsRecoveredByRetry, total: m.jobsRetried })} />
            </dl>
          </Panel>
          <Panel>
            <PanelHeader title={t('pilot.quality')} />
            <dl className="grid grid-cols-2">
              <Metric label={t('pilot.correctionRate')} value={formatPercent(m.fieldCorrectionRate)} detail={t('pilot.corrections', { corrected: m.fieldsCorrected, rejected: m.fieldsRejected, total: m.modelFields })} />
              <Metric label={t('pilot.added')} value={formatNumber(m.fieldsAddedByReviewers)} />
              <Metric label={t('pilot.falsePositive')} value={formatPercent(m.findingFalsePositiveRate)} detail={t('pilot.findings', { dismissed: m.findingsDismissed, reviewed: m.findingsReviewed, detected: m.findingsDetected })} />
              <Metric label={t('pilot.reviewsPerDay')} value={formatNumber(m.reviewsPerReviewerDay, 1)} detail={t('pilot.reviewsCompleted', { count: m.documentReviewsCompleted })} />
            </dl>
          </Panel>
          {m.notMeasured.length > 0 ? (
            <Panel className="xl:col-span-2">
              <PanelHeader title={t('pilot.notMeasured')} />
              <ul className="list-disc px-8 py-3 text-ink-soft">
                {m.notMeasured.map((key) => <li key={key}>{t(`pilot.notMeasuredItems.${key}`, { defaultValue: key })}</li>)}
              </ul>
            </Panel>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
