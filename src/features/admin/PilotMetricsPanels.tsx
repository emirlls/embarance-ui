import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatNumber, formatPercent } from '@/shared/lib/format';
import { Panel, PanelHeader } from '@/shared/ui/panel';

export interface PilotMetrics {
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

export const duration = (t: TFunction, seconds: number | null) => {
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

/** The pilot measurements of one organization or of the whole platform. */
export function PilotMetricsPanels({ metrics: m }: { metrics: PilotMetrics }) {
  const { t } = useTranslation();
  return (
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
  );
}
