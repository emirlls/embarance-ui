import { Loader2, RefreshCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermission } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { ClaimAnalysisStatus } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { formatDateTime, formatValue } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Panel, PanelHeader } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { useAnalyzeClaim, useClaimAnalysis } from '../queries';
import { EvidenceList } from './Evidence';

export function AnalysisTab({ claimId, closed }: { claimId: string; closed: boolean }) {
  const { t } = useTranslation();
  const analysis = useClaimAnalysis(claimId);
  const analyze = useAnalyzeClaim(claimId);
  const canAnalyze = usePermission(Permissions.Claims.Default);

  if (analysis.isPending) return <Panel><LoadingRows /></Panel>;
  if (analysis.isError) return <Panel><ErrorState error={analysis.error} onRetry={() => void analysis.refetch()} /></Panel>;
  const a = analysis.data;
  const running = a.status === ClaimAnalysisStatus.Pending || a.status === ClaimAnalysisStatus.Running;

  const run = async () => {
    try {
      await analyze.mutateAsync();
      toast.success(t('analysis.requested'));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-ink-soft">
          {running ? <><Loader2 className="size-4 animate-spin" aria-hidden />{t('analysis.running')}</> : null}
          {a.status === ClaimAnalysisStatus.Completed && a.completedAt ? t('analysis.completedAt', { at: formatDateTime(a.completedAt) }) : null}
          {a.status === ClaimAnalysisStatus.Failed ? <Badge tone="risk">{t('analysis.failed', { code: a.lastErrorCode ?? '' })}</Badge> : null}
        </p>
        {canAnalyze && !closed ? (
          <Button variant="secondary" loading={analyze.isPending} disabled={running} onClick={() => void run()}>
            <RefreshCcw />{t('analysis.rerun')}
          </Button>
        ) : null}
      </div>

      <Panel>
        <PanelHeader title={t('analysis.summary')} actions={a.summaryModel ? <span className="text-[13px] text-ink-faint">{a.summaryModel}</span> : null} />
        <div className="p-4">
          {a.summaryWarning ? <p className="mb-3 rounded-control bg-caution-soft px-3 py-2 text-caution">{a.summaryWarning}</p> : null}
          {a.incidentSummary.length === 0 ? <p className="text-ink-soft">{t('analysis.noSummary')}</p> : (
            <ol className="flex max-w-[80ch] flex-col gap-4">
              {a.incidentSummary.map((s, i) => (
                <li key={i} className="flex flex-col gap-1.5">
                  <p>{s.text}</p>
                  {!s.isVerified ? <p className="text-[13px] text-caution">{t('analysis.unverified')}</p> : null}
                  <EvidenceList items={s.sources} />
                </li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-[13px] text-ink-faint">{t('analysis.disclaimer')}</p>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t('analysis.keyFacts')} />
        {a.keyFacts.length === 0 ? <p className="p-4 text-ink-soft">{t('analysis.noFacts')}</p> : (
          <Table>
            <thead><tr><Th>{t('analysis.field')}</Th><Th>{t('analysis.value')}</Th><Th>{t('analysis.sources')}</Th></tr></thead>
            <tbody>
              {a.keyFacts.map((f) => (
                <Tr key={f.key}>
                  <Td className="whitespace-nowrap align-top text-ink-soft">{t(`fieldKeys.${f.key}`, { defaultValue: f.key })}</Td>
                  <Td className="align-top font-medium">{formatValue(f.value)}</Td>
                  <Td className="align-top"><EvidenceList items={f.sources} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
