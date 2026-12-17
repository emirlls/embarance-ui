import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUserName } from '@/features/users/userLookup';
import {
  ClaimStatus, FieldDecisionKind, FindingReviewStatus, TimelineEntryType, enumKey,
} from '@/shared/domain/enums';
import { formatDateTime } from '@/shared/lib/format';
import { Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { useClaimTimeline } from '../queries';
import type { TimelineEntry } from '../types';

function useDescribe() {
  const { t } = useTranslation();
  return (e: TimelineEntry) => {
    const status = (value: number) => t(enumKey(ClaimStatus, 'ClaimStatus', value));
    const field = e.fieldKey ? t(`fieldKeys.${e.fieldKey}`, { defaultValue: e.fieldKey }) : '';
    switch (e.type) {
      case TimelineEntryType.StatusChanged:
        return e.fromStatus === null
          ? t('timeline.claimOpened', { status: status(e.toStatus) })
          : t('timeline.statusChanged', { from: status(e.fromStatus), to: status(e.toStatus) });
      case TimelineEntryType.DocumentUploaded:
        return t('timeline.documentUploaded', { file: e.fileName });
      case TimelineEntryType.DocumentVersionUploaded:
        return t('timeline.versionUploaded', { file: e.fileName, version: e.versionNumber });
      case TimelineEntryType.DocumentRejected:
        return t('timeline.documentRejected', { file: e.fileName });
      case TimelineEntryType.DocumentReviewCompleted:
        return t('timeline.reviewCompleted', { file: e.fileName });
      case TimelineEntryType.FieldDecided:
        return t('timeline.fieldDecided', { field, decision: t(enumKey(FieldDecisionKind, 'FieldDecisionKind', e.fieldDecision)) });
      case TimelineEntryType.FindingReviewed:
        return t('timeline.findingReviewed', {
          rule: t(`ruleCodes.${e.ruleCode}`, { defaultValue: e.ruleCode ?? '' }),
          status: t(enumKey(FindingReviewStatus, 'FindingReviewStatus', e.findingReviewStatus)),
        });
      case TimelineEntryType.NoteAdded:
        return t('timeline.noteAdded');
      case TimelineEntryType.TaskCreated:
        return t('timeline.taskCreated');
      case TimelineEntryType.TaskCompleted:
        return t('timeline.taskCompleted');
      case TimelineEntryType.TaskCancelled:
        return t('timeline.taskCancelled');
      default:
        return t('timeline.other');
    }
  };
}

export function TimelineTab({ claimId }: { claimId: string }) {
  const { t } = useTranslation();
  const timeline = useClaimTimeline(claimId);
  const userName = useUserName();
  const describe = useDescribe();

  if (timeline.isPending) return <Panel><LoadingRows /></Panel>;
  if (timeline.isError) return <Panel><ErrorState error={timeline.error} onRetry={() => void timeline.refetch()} /></Panel>;
  if (timeline.data.length === 0) return <Panel><EmptyState title={t('timeline.empty')} /></Panel>;

  return (
    <Panel>
      <ol className="relative px-4 py-2">
        {timeline.data.map((entry, i) => (
          <li key={i} className="relative flex gap-4 border-l border-line py-3 pl-5">
            <span className="absolute -left-[5px] top-5 size-2.5 rounded-full border-2 border-surface bg-petrol" aria-hidden />
            <div className="min-w-0 flex-1">
              <p>{describe(entry)}</p>
              {entry.text ? <p className="mt-0.5 max-w-[80ch] whitespace-pre-line text-ink-soft">{entry.text}</p> : null}
              {entry.value ? <p className="mt-0.5 text-ink-soft">{t('timeline.value')}: <span className="text-ink">{entry.value}</span></p> : null}
              {entry.claimDocumentId ? (
                <Link to={`/documents/${entry.claimDocumentId}`} className="text-[13px] text-petrol hover:underline">{t('timeline.openDocument')}</Link>
              ) : null}
            </div>
            <div className="shrink-0 text-right text-[13px] text-ink-soft">
              <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
              <p>{userName(entry.userId) ?? t('timeline.system')}</p>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
