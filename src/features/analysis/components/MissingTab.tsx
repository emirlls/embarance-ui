import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DocumentCategory, enumKey } from '@/shared/domain/enums';
import { cn } from '@/shared/lib/cn';
import { Panel, PanelHeader } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';
import { useClaimAnalysis } from '../queries';

/** The required documents checklist: which documents and fields the claim has, and which it still lacks. */
export function MissingTab({ claimId }: { claimId: string }) {
  const { t } = useTranslation();
  const analysis = useClaimAnalysis(claimId);

  if (analysis.isPending) return <Panel><LoadingRows /></Panel>;
  if (analysis.isError) return <Panel><ErrorState error={analysis.error} onRetry={() => void analysis.refetch()} /></Panel>;
  const checklist = analysis.data.checklist;
  const lacking = checklist.filter((c) => !c.isPresent || c.fields.some((f) => !f.isPresent)).length;

  return (
    <Panel>
      <PanelHeader title={lacking === 0 ? t('missing.complete') : t('missing.lacking', { count: lacking })} />
      {checklist.length === 0 ? <p className="p-4 text-ink-soft">{t('missing.noRequirements')}</p> : (
        <ul className="divide-y divide-line">
          {checklist.map((item) => (
            <li key={item.category} className="px-4 py-3">
              <div className="flex items-center gap-2">
                <Mark present={item.isPresent} />
                <span className="font-medium">{t(enumKey(DocumentCategory, 'DocumentCategory', item.category))}</span>
                {!item.isPresent ? <span className="text-caution">{t('missing.documentMissing')}</span> : null}
              </div>
              {item.fields.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 pl-7">
                  {item.fields.map((f) => (
                    <li key={f.key} className={cn('flex items-center gap-1.5 text-[13px]', f.isPresent ? 'text-ink-soft' : 'text-caution')}>
                      <Mark present={f.isPresent} small />
                      {t(`fieldKeys.${f.key}`, { defaultValue: f.key })}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Mark({ present, small }: { present: boolean; small?: boolean }) {
  const { t } = useTranslation();
  const size = small ? 'size-3.5' : 'size-5';
  return present
    ? <Check className={cn(size, 'text-ok')} aria-label={t('missing.present')} />
    : <X className={cn(size, 'text-caution')} aria-label={t('missing.absent')} />;
}
