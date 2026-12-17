import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useRequirements, useUpdateRequirements } from '@/features/analysis/queries';
import type { RequirementSet } from '@/features/analysis/types';
import { toApiError } from '@/shared/api/errors';
import { DocumentCategory, enumKey } from '@/shared/domain/enums';
import { FieldsByCategory } from '@/shared/domain/fieldSchemas';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { ErrorState, LoadingRows } from '@/shared/ui/states';

type Draft = Record<number, string[] | null>;

const toDraft = (set: RequirementSet): Draft => {
  const draft: Draft = {};
  for (const category of Object.keys(FieldsByCategory).map(Number)) draft[category] = null;
  for (const d of set.documents) draft[d.category] = [...d.requiredFields];
  return draft;
};

/** Which documents, and which of their fields, every claim of the organization must have. */
export function RequirementsPage() {
  const { t } = useTranslation();
  const requirements = useRequirements();
  const update = useUpdateRequirements();
  const [draft, setDraft] = useState<Draft>({});

  useEffect(() => { if (requirements.data) setDraft(toDraft(requirements.data)); }, [requirements.data]);

  const toggleDocument = (category: number, required: boolean) => setDraft((d) => ({ ...d, [category]: required ? [] : null }));
  const toggleField = (category: number, key: string, required: boolean) =>
    setDraft((d) => ({ ...d, [category]: required ? [...(d[category] ?? []), key] : (d[category] ?? []).filter((k) => k !== key) }));

  const save = async () => {
    const documents = Object.entries(draft)
      .filter(([, fields]) => fields !== null)
      .map(([category, fields]) => ({ category: Number(category), requiredFields: fields! }));
    try {
      await update.mutateAsync(documents);
      toast.success(t('requirements.saved'));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  const dirty = requirements.data ? JSON.stringify(toDraft(requirements.data)) !== JSON.stringify(draft) : false;

  return (
    <>
      <PageHeader
        title={t('requirements.title')}
        description={t('requirements.description')}
        actions={<Button loading={update.isPending} disabled={!dirty} onClick={() => void save()}>{t('common.saveChanges')}</Button>}
      />
      {requirements.isPending ? <Panel><LoadingRows /></Panel> : requirements.isError ? (
        <Panel><ErrorState error={requirements.error} onRetry={() => void requirements.refetch()} /></Panel>
      ) : (
        <Panel>
          {requirements.data.isDefault ? <p className="border-b border-line px-4 py-3 text-ink-soft"><Badge tone="info">{t('requirements.default')}</Badge> {t('requirements.defaultDetail')}</p> : null}
          <ul className="divide-y divide-line">
            {Object.entries(FieldsByCategory).map(([key, fields]) => {
              const category = Number(key);
              const required = draft[category];
              return (
                <li key={category} className="px-4 py-3">
                  <label className="flex items-center gap-2 font-medium">
                    <input type="checkbox" className="size-4 accent-petrol" checked={required != null} onChange={(e) => toggleDocument(category, e.target.checked)} />
                    {t(enumKey(DocumentCategory, 'DocumentCategory', category))}
                  </label>
                  {required != null ? (
                    <fieldset className="mt-2 pl-6">
                      <legend className="mb-1 text-[13px] text-ink-soft">{t('requirements.requiredFields')}</legend>
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                        {fields.map((field) => (
                          <label key={field} className="flex items-center gap-1.5 text-[13px]">
                            <input type="checkbox" className="size-3.5 accent-petrol" checked={required.includes(field)} onChange={(e) => toggleField(category, field, e.target.checked)} />
                            {t(`fieldKeys.${field}`)}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </>
  );
}
