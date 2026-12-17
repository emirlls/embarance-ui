import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { EvidenceList } from '@/features/analysis/components/Evidence';
import type { ClaimAnalysis } from '@/features/analysis/types';
import { SeverityBadge } from '@/shared/domain/badges';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { Panel, PanelHeader } from '@/shared/ui/panel';
import { LoadingRows } from '@/shared/ui/states';
import type { ClaimDetail } from '../types';

function Details({ claim }: { claim: ClaimDetail }) {
  const { t } = useTranslation();
  const rows: [string, string | null][] = [
    [t('claims.fields.policyNumber'), claim.policyNumber],
    [t('claims.fields.externalReference'), claim.externalReference],
    [t('claims.fields.insuredName'), claim.insuredName],
    [t('claims.fields.plateNumber'), claim.plateNumber],
    [t('claims.fields.incidentDate'), claim.incidentDate ? formatDate(claim.incidentDate) : null],
    [t('claims.fields.incidentLocation'), claim.incidentLocation],
    [t('claims.fields.slaDueAt'), claim.slaDueAt ? formatDateTime(claim.slaDueAt) : null],
    [t('claims.fields.createdAt'), formatDateTime(claim.creationTime)],
  ];
  return (
    <Panel>
      <PanelHeader title={t('claims.overview.details')} />
      <dl className="grid gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-ink-soft">{label}</dt>
            <dd className={value ? '' : 'text-ink-faint'}>{value ?? '—'}</dd>
          </div>
        ))}
        <div className="sm:col-span-2">
          <dt className="text-[13px] text-ink-soft">{t('claims.fields.description')}</dt>
          <dd className={`max-w-[80ch] whitespace-pre-line ${claim.description ? '' : 'text-ink-faint'}`}>{claim.description ?? '—'}</dd>
        </div>
      </dl>
    </Panel>
  );
}

export function OverviewTab({ claim, analysis }: { claim: ClaimDetail; analysis: UseQueryResult<ClaimAnalysis> }) {
  const { t } = useTranslation();
  const points = analysis.data?.reviewPoints ?? [];
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex flex-col gap-5">
        <Details claim={claim} />
        <Panel>
          <PanelHeader title={t('analysis.summary')} actions={<Link to="?tab=analysis" className="text-petrol hover:underline">{t('analysis.open')}</Link>} />
          <div className="p-4">
            {analysis.isPending ? <LoadingRows rows={2} /> : (analysis.data?.incidentSummary.length ?? 0) === 0 ? (
              <p className="text-ink-soft">{t('analysis.noSummary')}</p>
            ) : (
              <ul className="flex max-w-[80ch] flex-col gap-3">
                {analysis.data!.incidentSummary.map((s, i) => (
                  <li key={i}>
                    <p>{s.text}</p>
                    {!s.isVerified ? <p className="text-[13px] text-caution">{t('analysis.unverified')}</p> : null}
                    <div className="mt-1"><EvidenceList items={s.sources.slice(0, 1)} /></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>
      <Panel className="self-start">
        <PanelHeader title={t('claims.overview.attention')} />
        {points.length === 0 ? <p className="p-4 text-ink-soft">{t('claims.overview.nothingToReview')}</p> : (
          <ul className="divide-y divide-line">
            {points.map((p, i) => (
              <li key={i} className="flex items-start gap-3 px-4 py-3">
                <SeverityBadge severity={p.severity} />
                <div className="min-w-0 flex-1">
                  <p>{t(`ruleCodes.${p.reason}`, { defaultValue: p.reason })}</p>
                  {p.claimDocumentId ? (
                    <Link to={`/documents/${p.claimDocumentId}`} className="text-[13px] text-petrol hover:underline">{t('claims.overview.openDocument')}</Link>
                  ) : p.findingId ? (
                    <Link to="?tab=inconsistencies" className="text-[13px] text-petrol hover:underline">{t('claims.overview.openFinding')}</Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
