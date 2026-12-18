import { useQuery } from '@tanstack/react-query';
import { LogIn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RoleKeys } from '@/shared/domain/roles';
import { formatDate, formatDateTime, formatNumber } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { getOrganization } from './platformApi';
import { useVisitOrganization } from './useVisitOrganization';

/** One organization for the platform admin: its numbers, its members and the way in. */
export function OrganizationPanel({ organizationId, onClose }: { organizationId: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { visit } = useVisitOrganization();
  const organization = useQuery({
    queryKey: ['platform-organization', organizationId],
    queryFn: () => getOrganization(organizationId!),
    enabled: organizationId !== null,
  });
  const o = organization.data;

  return (
    <Dialog
      open={organizationId !== null}
      onOpenChange={(open) => !open && onClose()}
      title={o?.name ?? t('platform.organizations.loading')}
      description={o ? t('platform.organizations.since', { date: formatDate(o.createdAt) }) : undefined}
      wide
      footer={o ? (
        <>
          <p className="mr-auto self-center text-[13px] text-ink-faint">{t('platform.visit.hint')}</p>
          <Button onClick={() => visit({ id: o.id, name: o.name })}><LogIn />{t('platform.visit.enter')}</Button>
        </>
      ) : undefined}
    >
      {organization.isPending ? <LoadingRows /> : organization.isError ? (
        <ErrorState error={organization.error} onRetry={() => void organization.refetch()} />
      ) : o ? (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([
              ['members', o.members], ['claims', o.claims], ['documents', o.documents],
            ] as const).map(([key, value]) => (
              <div key={key}>
                <dt className="text-ink-soft">{t(`platform.organizations.${key}`)}</dt>
                <dd className="text-[20px] font-semibold tabular-nums">{formatNumber(value)}</dd>
              </div>
            ))}
            <div>
              <dt className="text-ink-soft">{t('platform.organizations.lastActivity')}</dt>
              <dd className="font-medium">{o.lastActivityAt ? formatDateTime(o.lastActivityAt) : t('platform.organizations.noActivity')}</dd>
            </div>
          </dl>
          <div className="overflow-x-auto">
            <Table>
              <thead><tr><Th>{t('platform.users.person')}</Th><Th>{t('members.role')}</Th><Th>{t('members.joinedAt')}</Th></tr></thead>
              <tbody>
                {o.memberList.map((m) => (
                  <Tr key={m.userId}>
                    <Td>
                      <span className="block font-medium">{m.name ?? m.userName}</span>
                      <span className="block text-[13px] text-ink-faint">{m.email}</span>
                    </Td>
                    <Td>
                      {t(`roles.${RoleKeys[m.role]}.name`)}
                      {!m.isActive ? <Badge tone="neutral" className="ml-2">{t('members.removedBadge')}</Badge> : null}
                    </Td>
                    <Td className="text-ink-soft">{formatDate(m.joinedAt)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
