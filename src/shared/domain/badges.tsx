import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, type BadgeTone } from '@/shared/ui/badge';
import { formatDateTime, formatRelative } from '@/shared/lib/format';
import {
  ClaimPriority, ClaimStatus, DocumentStatus, FindingReviewStatus, FindingSeverity, enumKey, isClaimClosed,
} from './enums';

const claimStatusTone: Record<number, BadgeTone> = {
  [ClaimStatus.Draft]: 'neutral',
  [ClaimStatus.Submitted]: 'info',
  [ClaimStatus.DocumentsPending]: 'caution',
  [ClaimStatus.Processing]: 'info',
  [ClaimStatus.ReviewRequired]: 'marker',
  [ClaimStatus.InReview]: 'marker',
  [ClaimStatus.WaitingForInformation]: 'caution',
  [ClaimStatus.ReadyForDecision]: 'ok',
  [ClaimStatus.Completed]: 'ok',
  [ClaimStatus.Cancelled]: 'neutral',
  [ClaimStatus.ProcessingFailed]: 'risk',
};

export function ClaimStatusBadge({ status }: { status: number }) {
  const { t } = useTranslation();
  return <Badge tone={claimStatusTone[status] ?? 'neutral'}>{t(enumKey(ClaimStatus, 'ClaimStatus', status))}</Badge>;
}

const priorityTone: Record<number, BadgeTone> = {
  [ClaimPriority.Low]: 'neutral',
  [ClaimPriority.Normal]: 'neutral',
  [ClaimPriority.High]: 'caution',
  [ClaimPriority.Urgent]: 'risk',
};

export function PriorityBadge({ priority }: { priority: number }) {
  const { t } = useTranslation();
  return <Badge tone={priorityTone[priority] ?? 'neutral'}>{t(enumKey(ClaimPriority, 'ClaimPriority', priority))}</Badge>;
}

const documentStatusTone: Record<number, BadgeTone> = {
  [DocumentStatus.Uploaded]: 'neutral',
  [DocumentStatus.Queued]: 'info',
  [DocumentStatus.Processing]: 'info',
  [DocumentStatus.Processed]: 'ok',
  [DocumentStatus.NeedsReview]: 'marker',
  [DocumentStatus.Failed]: 'risk',
  [DocumentStatus.Rejected]: 'risk',
  [DocumentStatus.Archived]: 'neutral',
};

export function DocumentStatusBadge({ status }: { status: number }) {
  const { t } = useTranslation();
  return <Badge tone={documentStatusTone[status] ?? 'neutral'}>{t(enumKey(DocumentStatus, 'DocumentStatus', status))}</Badge>;
}

const severityTone: Record<number, BadgeTone> = {
  [FindingSeverity.Low]: 'neutral',
  [FindingSeverity.Medium]: 'caution',
  [FindingSeverity.High]: 'risk',
};

export function SeverityBadge({ severity }: { severity: number }) {
  const { t } = useTranslation();
  return <Badge tone={severityTone[severity] ?? 'neutral'}>{t(enumKey(FindingSeverity, 'FindingSeverity', severity))}</Badge>;
}

const findingReviewTone: Record<number, BadgeTone> = {
  [FindingReviewStatus.Open]: 'marker',
  [FindingReviewStatus.Confirmed]: 'risk',
  [FindingReviewStatus.Dismissed]: 'neutral',
};

export function FindingReviewBadge({ status }: { status: number }) {
  const { t } = useTranslation();
  return <Badge tone={findingReviewTone[status] ?? 'neutral'}>{t(enumKey(FindingReviewStatus, 'FindingReviewStatus', status))}</Badge>;
}

const DueSoonMs = 24 * 60 * 60_000;

/** The SLA as time left, red once it has passed; nothing for closed claims. */
export function SlaIndicator({ slaDueAt, status, now = Date.now() }: { slaDueAt: string | null; status: number; now?: number }) {
  const { t } = useTranslation();
  if (!slaDueAt) return <span className="text-ink-faint">—</span>;
  if (isClaimClosed(status)) return <span className="text-ink-faint">{formatDateTime(slaDueAt)}</span>;
  const left = new Date(slaDueAt).getTime() - now;
  const tone = left < 0 ? 'text-risk font-medium' : left < DueSoonMs ? 'text-caution font-medium' : 'text-ink-soft';
  return (
    <span className={`inline-flex items-center gap-1 ${tone}`} title={formatDateTime(slaDueAt)}>
      <Clock className="size-3.5" aria-hidden />
      {left < 0 ? t('sla.overdue', { when: formatRelative(slaDueAt, now) }) : formatRelative(slaDueAt, now)}
    </span>
  );
}
