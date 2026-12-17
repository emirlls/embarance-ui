import { AlertTriangle, Inbox } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toApiError } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-control bg-line/70', className)} />;
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <div role="status" aria-label={t('common.loading')} className="flex flex-col gap-2 p-4">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-8" />)}
    </div>
  );
}

export function EmptyState({ title, description, action, className, icon: Icon = Inbox }: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-6 py-12 text-center', className)}>
      <Icon className="size-6 text-ink-faint" aria-hidden />
      <p className="font-medium">{title}</p>
      {description ? <p className="max-w-[50ch] text-ink-soft">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Shows what failed, in the server's words when it sent any, and offers to try again. */
export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const { t } = useTranslation();
  const apiError = toApiError(error);
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-2 px-6 py-12 text-center', className)}>
      <AlertTriangle className="size-6 text-risk" aria-hidden />
      <p className="font-medium">{apiError.status === 404 ? t('errors.notFound') : t('errors.loadFailed')}</p>
      <p className="max-w-[60ch] text-ink-soft">{apiError.message ?? t('errors.tryAgainLater')}</p>
      {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>{t('common.retry')}</Button> : null}
    </div>
  );
}
