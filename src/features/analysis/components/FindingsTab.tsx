import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermission } from '@/features/auth/appConfig';
import { useUserName } from '@/features/users/userLookup';
import { toApiError } from '@/shared/api/errors';
import { FindingReviewBadge, SeverityBadge } from '@/shared/domain/badges';
import { FindingKind, FindingReviewStatus, enumKey } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/field';
import { Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { useFindings, useReviewFinding } from '../queries';
import type { ClaimFinding } from '../types';
import { EvidenceList } from './Evidence';

const ReviewKinds = [FindingKind.Inconsistency, FindingKind.UnreadableDocument];

function FindingCard({ finding, canReview }: { finding: ClaimFinding; canReview: boolean }) {
  const { t } = useTranslation();
  const review = useReviewFinding(finding.claimFileId);
  const userName = useUserName();
  const [note, setNote] = useState('');

  const decide = async (status: number) => {
    try {
      await review.mutateAsync({ id: finding.id, status, note: note.trim() || null });
      setNote('');
      toast.success(t(status === FindingReviewStatus.Confirmed ? 'findings.confirmed' : 'findings.dismissed'));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <article className="flex flex-col gap-3 px-4 py-4">
      <header className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={finding.severity} />
        <h3 className="text-[15px]">{t(`ruleCodes.${finding.ruleCode}`, { defaultValue: finding.ruleCode })}</h3>
        {finding.fieldKey ? <span className="text-ink-soft">{t(`fieldKeys.${finding.fieldKey}`, { defaultValue: finding.fieldKey })}</span> : null}
        <span className="flex-1" />
        <FindingReviewBadge status={finding.reviewStatus} />
      </header>
      <EvidenceList items={finding.evidence} />
      {finding.reviewHistory.length > 0 ? (
        <ul className="flex flex-col gap-1 border-t border-line pt-2 text-[13px] text-ink-soft">
          {finding.reviewHistory.map((h, i) => (
            <li key={i}>
              {t('findings.historyEntry', {
                status: t(enumKey(FindingReviewStatus, 'FindingReviewStatus', h.status)),
                user: userName(h.userId) ?? '—',
                at: formatDateTime(h.at),
              })}
              {h.note ? <span className="text-ink">: {h.note}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {canReview && finding.isActive ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="sr-only">{t('findings.note')}</span>
            <Textarea rows={1} maxLength={1000} placeholder={t('findings.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-9" />
          </label>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" loading={review.isPending} disabled={finding.reviewStatus === FindingReviewStatus.Dismissed} onClick={() => void decide(FindingReviewStatus.Dismissed)}>
              {t('findings.dismiss')}
            </Button>
            <Button size="sm" loading={review.isPending} disabled={finding.reviewStatus === FindingReviewStatus.Confirmed} onClick={() => void decide(FindingReviewStatus.Confirmed)}>
              {t('findings.confirm')}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

/** Inconsistencies and unreadable documents for a person to confirm or dismiss. */
export function FindingsTab({ claimId, closed }: { claimId: string; closed: boolean }) {
  const { t } = useTranslation();
  const [showRetired, setShowRetired] = useState(false);
  const findings = useFindings(claimId, showRetired);
  const canReview = usePermission(Permissions.Claims.ReviewFindings) && !closed;

  if (findings.isPending) return <Panel><LoadingRows /></Panel>;
  if (findings.isError) return <Panel><ErrorState error={findings.error} onRetry={() => void findings.refetch()} /></Panel>;
  const items = findings.data.filter((f) => ReviewKinds.includes(f.kind));

  return (
    <div className="flex flex-col gap-3">
      <label className="inline-flex items-center gap-2 self-end text-ink-soft">
        <input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} className="size-4 accent-petrol" />
        {t('findings.showRetired')}
      </label>
      <Panel>
        {items.length === 0 ? <EmptyState title={t('findings.empty')} description={t('findings.emptyDetail')} /> : (
          <div className="divide-y divide-line">
            {items.map((f) => <FindingCard key={f.id} finding={f} canReview={canReview} />)}
          </div>
        )}
      </Panel>
    </div>
  );
}
