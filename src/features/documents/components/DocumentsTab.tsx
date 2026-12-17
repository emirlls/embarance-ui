import { Archive, Eye, FilePlus2, Loader2, MoreHorizontal, RotateCcw, Tag, Upload, XCircle } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import type { ClaimDetail } from '@/features/claims/types';
import { usePermission } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { DocumentStatusBadge } from '@/shared/domain/badges';
import { DocumentCategory, DocumentStatus, ProcessingJobStatus, ProcessingStage, enumKey, enumValues, isClaimClosed } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { formatBytes, formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { NativeSelect } from '@/shared/ui/field';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu';
import { Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { documentsApi } from '../api';
import { isProcessing, useClaimDocuments, useDocumentAction, useUploadDocument } from '../queries';
import type { ClaimDocument } from '../types';
import { AcceptAttribute, uploadProblem } from '../upload';
import { CategoryDialog, RejectDialog } from './DocumentDialogs';

function UploadZone({ claimId }: { claimId: string }) {
  const { t } = useTranslation();
  const upload = useUploadDocument(claimId);
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState(String(DocumentCategory.Unknown));
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const send = async (files: File[]) => {
    for (const file of files) {
      const problem = uploadProblem(file);
      if (problem) {
        toast.error(t(problem, { file: file.name }));
        continue;
      }
      setUploading(file.name);
      try {
        await upload.mutateAsync({ file, category: Number(category) });
        toast.success(t('documents.upload.done', { file: file.name }));
      } catch (error) {
        toast.error(toApiError(error).message ?? t('documents.upload.failed', { file: file.name }));
      }
    }
    setUploading(null);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void send(Array.from(e.dataTransfer.files));
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn('flex flex-wrap items-center gap-3 rounded-panel border border-dashed border-line-strong bg-surface p-4', dragging && 'border-petrol bg-petrol-soft')}
    >
      <Upload className="size-5 text-ink-faint" aria-hidden />
      <div className="min-w-[14rem] flex-1">
        <p className="font-medium">{uploading ? t('documents.upload.uploading', { file: uploading }) : t('documents.upload.title')}</p>
        <p className="text-[13px] text-ink-soft">{t('documents.upload.hint')}</p>
      </div>
      <NativeSelect aria-label={t('documents.category')} className="w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
        {enumValues(DocumentCategory).map((c) => (
          <option key={c} value={c}>{c === DocumentCategory.Unknown ? t('documents.upload.autoCategory') : t(enumKey(DocumentCategory, 'DocumentCategory', c))}</option>
        ))}
      </NativeSelect>
      <input ref={input} type="file" multiple accept={AcceptAttribute} className="sr-only" tabIndex={-1} aria-hidden
        onChange={(e) => { void send(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      <Button onClick={() => input.current?.click()} loading={uploading !== null}>{t('documents.upload.choose')}</Button>
    </div>
  );
}

function ProcessingNote({ document }: { document: ClaimDocument }) {
  const { t } = useTranslation();
  const p = document.processing;
  if (!p) return null;
  const stage = t(enumKey(ProcessingStage, 'ProcessingStage', p.stage));
  if (isProcessing(document)) {
    return (
      <span className="inline-flex items-center gap-1 text-[13px] text-ink-soft">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        {p.attemptCount > 1 ? t('documents.processing.retrying', { stage, attempt: p.attemptCount }) : stage}
      </span>
    );
  }
  if (p.status === ProcessingJobStatus.Failed) {
    return <span className="text-[13px] text-risk">{t('documents.processing.failed', { stage, code: p.lastErrorCode ?? '' })}</span>;
  }
  return null;
}

function DocumentRow({ document, closed }: { document: ClaimDocument; closed: boolean }) {
  const { t } = useTranslation();
  const versionInput = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'category' | 'reject' | null>(null);
  const reprocess = useDocumentAction(() => documentsApi.reprocess(document.id));
  const archive = useDocumentAction(() => documentsApi.archive(document.id));
  const newVersion = useDocumentAction((file: File) => documentsApi.uploadVersion(document.id, file));
  const can = {
    upload: usePermission(Permissions.Documents.Upload),
    classify: usePermission(Permissions.Documents.Classify),
    reject: usePermission(Permissions.Documents.Reject),
    archive: usePermission(Permissions.Documents.Archive),
    reprocess: usePermission(Permissions.Documents.Reprocess),
  };
  const editable = !closed && document.status !== DocumentStatus.Rejected && document.status !== DocumentStatus.Archived;
  const current = document.versions.find((v) => v.versionNumber === document.currentVersionNumber) ?? document.versions.at(-1);

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.success(t(done));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  const onVersion = (file: File | undefined) => {
    if (!file) return;
    const problem = uploadProblem(file);
    if (problem) {
      toast.error(t(problem, { file: file.name }));
      return;
    }
    void run(() => newVersion.mutateAsync(file), 'documents.versionUploaded');
  };

  const showMenu = editable && (can.upload || can.classify || can.reject || can.archive || can.reprocess);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-[14rem] flex-1">
        <Link to={`/documents/${document.id}`} className="font-medium text-petrol hover:underline">{current?.fileName ?? t('documents.untitled')}</Link>
        <p className="flex flex-wrap items-center gap-x-3 text-[13px] text-ink-soft">
          <span>
            {t(enumKey(DocumentCategory, 'DocumentCategory', document.category))}
            {!document.isCategoryConfirmed && document.category !== DocumentCategory.Unknown ? ` (${t('documents.suggested')})` : ''}
          </span>
          {current ? <span>{formatBytes(current.sizeInBytes)}</span> : null}
          {document.versions.length > 1 ? <span>{t('documents.versionCount', { count: document.versions.length })}</span> : null}
          {current ? <span>{formatDateTime(current.uploadedAt)}</span> : null}
        </p>
        {document.rejectionReason ? <p className="text-[13px] text-risk">{t('documents.rejectionReason', { reason: document.rejectionReason })}</p> : null}
      </div>
      <div className="flex flex-col items-start gap-1">
        <DocumentStatusBadge status={document.status} />
        <ProcessingNote document={document} />
      </div>
      <div className="flex items-center gap-1">
        <Button asChild variant={document.status === DocumentStatus.NeedsReview ? 'primary' : 'secondary'} size="sm">
          <Link to={`/documents/${document.id}`}>
            <Eye />{document.status === DocumentStatus.NeedsReview ? t('documents.review') : t('documents.open')}
          </Link>
        </Button>
        {showMenu ? (
          <Menu>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t('documents.actions')}><MoreHorizontal /></Button>
            </MenuTrigger>
            <MenuContent>
              {can.upload ? <MenuItem onSelect={() => versionInput.current?.click()}><FilePlus2 />{t('documents.newVersion')}</MenuItem> : null}
              {can.classify ? <MenuItem onSelect={() => setDialog('category')}><Tag />{t('documents.changeCategory')}</MenuItem> : null}
              {can.reprocess ? (
                <MenuItem disabled={isProcessing(document)} onSelect={() => void run(() => reprocess.mutateAsync(undefined), 'documents.reprocessQueued')}>
                  <RotateCcw />{t('documents.reprocess')}
                </MenuItem>
              ) : null}
              {can.archive ? <MenuItem onSelect={() => void run(() => archive.mutateAsync(undefined), 'documents.archived')}><Archive />{t('documents.archive')}</MenuItem> : null}
              {can.reject ? <MenuItem danger onSelect={() => setDialog('reject')}><XCircle />{t('documents.reject')}</MenuItem> : null}
            </MenuContent>
          </Menu>
        ) : null}
        <input ref={versionInput} type="file" accept={AcceptAttribute} className="sr-only" tabIndex={-1} aria-hidden
          onChange={(e) => { onVersion(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <CategoryDialog document={document} open={dialog === 'category'} onOpenChange={(o) => setDialog(o ? 'category' : null)} />
      <RejectDialog document={document} open={dialog === 'reject'} onOpenChange={(o) => setDialog(o ? 'reject' : null)} />
    </li>
  );
}

export function DocumentsTab({ claim }: { claim: ClaimDetail }) {
  const { t } = useTranslation();
  const documents = useClaimDocuments(claim.id);
  const canUpload = usePermission(Permissions.Documents.Upload);
  const closed = isClaimClosed(claim.status);
  const [showInactive, setShowInactive] = useState(false);
  const all = documents.data ?? [];
  const inactive = all.filter((d) => d.status === DocumentStatus.Rejected || d.status === DocumentStatus.Archived);
  const visible = showInactive ? all : all.filter((d) => !inactive.includes(d));

  return (
    <div className="flex flex-col gap-4">
      {canUpload && !closed ? <UploadZone claimId={claim.id} /> : null}
      <Panel>
        {documents.isPending ? <LoadingRows /> : documents.isError ? <ErrorState error={documents.error} onRetry={() => void documents.refetch()} /> : visible.length === 0 ? (
          <EmptyState title={t('documents.empty')} description={canUpload && !closed ? t('documents.emptyDetail') : undefined} />
        ) : (
          <ul className="divide-y divide-line">{visible.map((d) => <DocumentRow key={d.id} document={d} closed={closed} />)}</ul>
        )}
      </Panel>
      {inactive.length > 0 ? (
        <Button variant="link" className="self-start" onClick={() => setShowInactive((s) => !s)}>
          {showInactive ? t('documents.hideInactive') : t('documents.showInactive', { count: inactive.length })}
        </Button>
      ) : null}
    </div>
  );
}
