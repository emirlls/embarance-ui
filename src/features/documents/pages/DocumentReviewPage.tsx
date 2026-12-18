import { ArrowLeft, CheckCheck, FileText, ScanText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { usePermission } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { DocumentStatusBadge } from '@/shared/domain/badges';
import { DocumentCategory, DocumentStatus, PageExtractionMethod, enumKey, isClaimClosed } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { formatDateTime, formatPercent } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { useClaim } from '@/features/claims/queries';
import { useUserName } from '@/features/users/userLookup';
import { Button } from '@/shared/ui/button';
import { Panel } from '@/shared/ui/panel';
import { ErrorState, Skeleton } from '@/shared/ui/states';
import { documentsApi } from '../api';
import { CategoryDialog } from '../components/DocumentDialogs';
import { DocumentViewer, type Focus } from '../components/DocumentViewer';
import { FieldPanel, type DecideInput } from '../components/FieldPanel';
import { isProcessing, useDocument, useDocumentPages, useDocumentPreview, useDocumentReview, useReviewMutation } from '../queries';

export function DocumentReviewPage() {
  const { documentId = '' } = useParams();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const document = useDocument(documentId);
  const claimId = document.data?.claimFileId ?? '';
  const claim = useClaim(claimId);
  const version = document.data?.currentVersionNumber ?? 0;
  const processing = document.data ? isProcessing(document.data) : true;
  const review = useDocumentReview(documentId, !!document.data && !processing);
  const pages = useDocumentPages(documentId, version, !!document.data && !processing);
  const canDownload = usePermission(Permissions.Documents.Download);
  const canReview = usePermission(Permissions.Documents.ReviewFields);
  const canClassify = usePermission(Permissions.Documents.Classify);
  const preview = useDocumentPreview(documentId, version, !!document.data && canDownload);
  const userName = useUserName();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [mode, setMode] = useState<'document' | 'text'>(canDownload ? 'document' : 'text');
  const [categoryOpen, setCategoryOpen] = useState(false);

  const decide = useReviewMutation(documentId, claimId, (input: DecideInput) => documentsApi.decideField(documentId, input));
  const complete = useReviewMutation(documentId, claimId, () => documentsApi.completeReview(documentId));

  useEffect(() => { if (!canDownload) setMode('text'); }, [canDownload]);

  const fields = useMemo(() => review.data?.fields ?? [], [review.data]);
  const selected = fields.find((f) => f.key === selectedKey) ?? null;
  const pageNumber = Number(params.get('page') ?? selected?.pageNumber ?? 1);
  const page = pages.data?.find((p) => p.pageNumber === pageNumber);
  const focus: Focus = selected && selected.pageNumber === pageNumber
    ? { box: selected.boundingBox, quote: selected.sourceText }
    : { box: null, quote: null };

  const select = (key: string) => {
    const next = key === selectedKey ? null : key;
    setSelectedKey(next);
    const field = fields.find((f) => f.key === next);
    if (field?.pageNumber) setParams({ page: String(field.pageNumber) }, { replace: true });
  };

  const onDecide = async (input: DecideInput) => {
    try {
      await decide.mutateAsync(input);
      return true;
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
      return false;
    }
  };

  const onComplete = async () => {
    try {
      await complete.mutateAsync(undefined);
      toast.success(t('review.completed'));
    } catch (error) {
      const apiError = toApiError(error);
      toast.error(apiError.message ?? t('errors.saveFailed'), { description: apiError.details ?? undefined });
    }
  };

  if (document.isPending) return <div className="flex flex-col gap-3"><Skeleton className="h-8 w-72" /><Skeleton className="h-[60vh]" /></div>;
  if (document.isError) return <Panel><ErrorState error={document.error} onRetry={() => void document.refetch()} /></Panel>;

  const d = document.data;
  const current = d.versions.find((v) => v.versionNumber === d.currentVersionNumber);
  const closed = claim.data ? isClaimClosed(claim.data.status) : false;
  const inReview = d.status === DocumentStatus.NeedsReview;
  const editable = canReview && !closed && d.status !== DocumentStatus.Rejected && d.status !== DocumentStatus.Archived && !processing;
  const undecided = fields.filter((f) => f.needsReview && f.decisions.length === 0).length
    + (review.data?.categoryNeedsReview && !review.data.isCategoryConfirmed ? 1 : 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/claims/${d.claimFileId}?tab=documents`} className="inline-flex items-center gap-1 text-ink-soft hover:text-ink">
            <ArrowLeft className="size-4" />{claim.data?.claimNumber ?? t('review.backToClaim')}
          </Link>
          <h1 className="mt-1 truncate text-[20px]">{current?.fileName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
            <DocumentStatusBadge status={d.status} />
            <span>
              {t(enumKey(DocumentCategory, 'DocumentCategory', d.category))}
              {review.data?.categoryNeedsReview && !d.isCategoryConfirmed ? ` (${t('review.categoryDoubtful')})` : ''}
            </span>
            {canClassify && editable ? <Button variant="link" size="sm" className="h-auto" onClick={() => setCategoryOpen(true)}>{t('documents.changeCategory')}</Button> : null}
            <span>{t('review.version', { version: d.currentVersionNumber })}</span>
            {review.data?.reviewCompletedAt ? (
              <span>{t('review.completedBy', { user: userName(review.data.reviewCompletedByUserId) ?? '—', at: formatDateTime(review.data.reviewCompletedAt) })}</span>
            ) : null}
          </p>
        </div>
        {inReview && editable ? (
          <div className="flex items-center gap-3">
            <span className={cn('text-[13px]', undecided > 0 ? 'text-caution' : 'text-ok')}>
              {undecided > 0 ? t('review.undecided', { count: undecided }) : t('review.allDecided')}
            </span>
            <Button loading={complete.isPending} disabled={undecided > 0} onClick={() => void onComplete()}><CheckCheck />{t('review.complete')}</Button>
          </div>
        ) : null}
      </div>

      {processing ? (
        <Panel className="p-6 text-ink-soft">{t('review.stillProcessing')}</Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] xl:grid-cols-[140px_minmax(0,1fr)_minmax(320px,380px)]">
          <nav aria-label={t('review.pages')} className="lg:col-span-2 xl:col-span-1">
            <ul className="flex gap-2 overflow-x-auto xl:flex-col">
              {(pages.data ?? []).map((p) => (
                <li key={p.pageNumber} className="shrink-0 xl:shrink">
                  <button
                    type="button"
                    aria-current={p.pageNumber === pageNumber ? 'page' : undefined}
                    onClick={() => setParams({ page: String(p.pageNumber) }, { replace: true })}
                    className={cn(
                      'w-full whitespace-nowrap rounded-control border border-line bg-surface px-3 py-2 text-left hover:border-line-strong',
                      p.pageNumber === pageNumber && 'border-petrol ring-1 ring-petrol',
                    )}
                  >
                    <span className="block font-medium">{t('review.page', { page: p.pageNumber })}</span>
                    <span className="block text-[12px] text-ink-soft">
                      {p.method === PageExtractionMethod.Ocr ? t('review.ocr', { confidence: formatPercent(p.ocrConfidence) }) : t('review.textLayer')}
                    </span>
                    {fields.some((f) => f.pageNumber === p.pageNumber && f.needsReview && f.decisions.length === 0) ? (
                      <span className="mt-1 block h-1 rounded-full bg-marker" aria-label={t('review.pageHasDoubts')} />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <Panel className="min-h-[60vh] overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <div role="group" aria-label={t('review.viewMode')} className="inline-flex rounded-control border border-line p-0.5">
                {canDownload ? (
                  <button type="button" aria-pressed={mode === 'document'} onClick={() => setMode('document')} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1 text-[13px] aria-pressed:bg-petrol aria-pressed:text-on-petrol">
                    <FileText className="size-3.5" />{t('review.modeDocument')}
                  </button>
                ) : null}
                <button type="button" aria-pressed={mode === 'text'} onClick={() => setMode('text')} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1 text-[13px] aria-pressed:bg-petrol aria-pressed:text-on-petrol">
                  <ScanText className="size-3.5" />{t('review.modeText')}
                </button>
              </div>
              {selected && mode === 'document' && !selected.boundingBox && selected.sourceText ? (
                <button type="button" className="text-[13px] text-petrol hover:underline" onClick={() => setMode('text')}>{t('review.showQuoteInText')}</button>
              ) : null}
            </div>
            <div className="max-h-[78vh] overflow-auto bg-paper p-3">
              <DocumentViewer file={preview.data} contentType={current?.contentType} pageNumber={pageNumber} page={page} focus={focus} mode={mode} />
            </div>
          </Panel>

          <Panel className="self-start lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-[15px]">{t('review.fields')}</h2>
              <p className="text-[13px] text-ink-soft">{t('review.fieldsHint')}</p>
            </div>
            {review.isPending ? <div className="p-4"><Skeleton className="h-40" /></div> : review.isError ? (
              <ErrorState error={review.error} onRetry={() => void review.refetch()} />
            ) : (
              <FieldPanel fields={fields} selectedKey={selectedKey} onSelect={select} editable={editable} busy={decide.isPending} category={d.category} onDecide={onDecide} />
            )}
          </Panel>
        </div>
      )}
      <CategoryDialog document={d} open={categoryOpen} onOpenChange={setCategoryOpen} />
    </div>
  );
}
