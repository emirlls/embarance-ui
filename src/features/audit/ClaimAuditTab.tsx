import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ClaimPriority, ClaimStatus, DocumentCategory, DocumentStatus, enumKey } from '@/shared/domain/enums';
import { formatDateTime } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { auditApi } from './api';


/** Properties whose stored number is an enum member, by the entity that owns them. */
const enumProperties: Record<string, Record<string, [Record<string, number>, string]>> = {
  ClaimFile: { Status: [ClaimStatus, 'ClaimStatus'], Priority: [ClaimPriority, 'ClaimPriority'] },
  ClaimDocument: { Status: [DocumentStatus, 'DocumentStatus'], Category: [DocumentCategory, 'DocumentCategory'] },
};

export function ClaimAuditTab({ claimId }: { claimId: string }) {
  const { t, i18n } = useTranslation();
  // Internal fields such as keys and storage paths have no label and are left out.
  const isReadable = (property: string) => i18n.exists(`audit.property.${property}`);
  const valueOf = (entityType: string, property: string, value: string | null) => {
    const member = enumProperties[entityType]?.[property];
    // Stored values are JSON: strings lose their quotes, booleans and null read as words.
    if (value === null || value === 'null') return '—';
    if (value === 'true' || value === 'false') return t(value === 'true' ? 'common.yes' : 'common.no');
    if (member && /^\d+$/.test(value)) return t(enumKey(member[0], member[1], Number(value)));
    return value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
  };
  const changes = useQuery({ queryKey: ['audit', 'claim', claimId], queryFn: () => auditApi.claimChanges(claimId) });

  if (changes.isPending) return <Panel><LoadingRows /></Panel>;
  if (changes.isError) return <Panel><ErrorState error={changes.error} onRetry={() => void changes.refetch()} /></Panel>;
  if (changes.data.length === 0) return <Panel><EmptyState title={t('audit.noChanges')} /></Panel>;

  return (
    <Panel>
      <ul className="divide-y divide-line">
        {changes.data.map((c) => (
          <li key={c.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={c.changeType === 'Deleted' ? 'risk' : c.changeType === 'Created' ? 'ok' : 'info'}>{t(`audit.changeType.${c.changeType}`, { defaultValue: c.changeType })}</Badge>
              <span className="font-medium">{t(`audit.entity.${c.entityType}`, { defaultValue: c.entityType })}</span>
              <span className="flex-1" />
              <span className="text-[13px] text-ink-soft">{c.userName ?? t('timeline.system')}, {formatDateTime(c.changeTime)}</span>
            </div>
            {c.propertyChanges.some((p) => isReadable(p.propertyName)) ? (
              <table className="mt-2 w-full text-[13px]">
                <tbody>
                  {c.propertyChanges.filter((p) => isReadable(p.propertyName)).map((p) => (
                    <tr key={p.propertyName} className="align-top">
                      <td className="w-48 py-0.5 pr-3 text-ink-soft">{t(`audit.property.${p.propertyName}`)}</td>
                      <td className="py-0.5 pr-3 text-ink-faint line-through decoration-ink-faint/50">{valueOf(c.entityType, p.propertyName, p.originalValue)}</td>
                      <td className="py-0.5">{valueOf(c.entityType, p.propertyName, p.newValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
