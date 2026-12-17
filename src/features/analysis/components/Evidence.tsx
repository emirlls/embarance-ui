import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DocumentCategory, enumKey } from '@/shared/domain/enums';
import { formatValue } from '@/shared/lib/format';
import type { Evidence } from '../types';

/** Where a value comes from: the claim record, or a quote on a page of a document, marked like a highlighter. */
export function EvidenceItem({ evidence }: { evidence: Evidence }) {
  const { t } = useTranslation();
  if (evidence.isClaimRecord) {
    return (
      <div className="text-[13px]">
        <span className="text-ink-soft">{t('analysis.claimRecord')}: </span>
        <span className="font-medium">{formatValue(evidence.value)}</span>
      </div>
    );
  }
  const where = [
    t(enumKey(DocumentCategory, 'DocumentCategory', evidence.category)),
    evidence.pageNumber ? t('analysis.page', { page: evidence.pageNumber }) : null,
  ].filter(Boolean).join(', ');
  const target = evidence.claimDocumentId
    ? `/documents/${evidence.claimDocumentId}${evidence.pageNumber ? `?page=${evidence.pageNumber}` : ''}`
    : null;
  return (
    <div className="flex flex-col gap-1 text-[13px]">
      <div className="flex items-center gap-1.5 text-ink-soft">
        <FileText className="size-3.5" aria-hidden />
        {target ? <Link to={target} className="hover:text-petrol hover:underline">{where}</Link> : <span>{where}</span>}
        {evidence.value ? <span aria-hidden>:</span> : null}
        {evidence.value ? <span className="font-medium text-ink">{formatValue(evidence.value)}</span> : null}
      </div>
      {evidence.sourceText ? (
        <blockquote className="max-w-[72ch] border-l-2 border-marker pl-2 text-ink">
          <mark className="bg-marker-soft px-0.5 text-ink">{evidence.sourceText}</mark>
        </blockquote>
      ) : null}
    </div>
  );
}

export function EvidenceList({ items }: { items: Evidence[] }) {
  if (items.length === 0) return null;
  return <div className="flex flex-col gap-2">{items.map((e, i) => <EvidenceItem key={i} evidence={e} />)}</div>;
}
