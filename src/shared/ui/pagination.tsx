import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './button';

export function Pagination({ page, pageSize, total, onPage }: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <nav aria-label={t('common.pagination')} className="flex items-center justify-end gap-2 px-3 py-2 text-ink-soft">
      <span>{t('common.pageOf', { page, pages })}</span>
      <Button variant="secondary" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('common.previous')}>
        <ChevronLeft />
      </Button>
      <Button variant="secondary" size="icon" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t('common.next')}>
        <ChevronRight />
      </Button>
    </nav>
  );
}
