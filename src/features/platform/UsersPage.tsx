import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAppConfig } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { DefaultPageSize } from '@/shared/api/paging';
import { RoleKeys } from '@/shared/domain/roles';
import { formatDate, formatRelative } from '@/shared/lib/format';
import { useDebounced } from '@/shared/lib/useDebounced';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm';
import { Input, NativeSelect } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { disableUser, enableUser, getOrganizations, getUsers, type PlatformUser } from './platformApi';

const fullName = (u: PlatformUser) => [u.name, u.surname].filter(Boolean).join(' ') || null;

/** Every account of the platform, the organizations it works in, and whether it may sign in. */
export function UsersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const me = useAppConfig().data?.currentUser.id;
  const [search, setSearch] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [page, setPage] = useState(1);
  const [disabling, setDisabling] = useState<PlatformUser | null>(null);
  const filter = useDebounced(search.trim());

  const users = useQuery({
    queryKey: ['platform-users', filter, organizationId, page],
    queryFn: () => getUsers({ filter, organizationId, page }),
    placeholderData: keepPreviousData,
  });
  const organizations = useQuery({ queryKey: ['platform-organizations', 'all'], queryFn: () => getOrganizations({ page: 1, all: true }) });
  const toggle = useMutation({
    mutationFn: ({ user, enable }: { user: PlatformUser; enable: boolean }) => (enable ? enableUser(user.id) : disableUser(user.id)),
    onSuccess: (_, { user, enable }) => {
      toast.success(t(enable ? 'platform.users.enabled' : 'platform.users.disabled', { name: user.userName }));
      setDisabling(null);
      return queryClient.invalidateQueries({ queryKey: ['platform-users'] });
    },
    onError: (error) => toast.error(toApiError(error).message ?? t('errors.saveFailed')),
  });

  return (
    <>
      <PageHeader title={t('platform.users.title')} description={t('platform.users.description')} />
      <Panel>
        <div className="flex flex-wrap gap-3 border-b border-line p-3">
          <label className="relative block w-full max-w-sm">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input className="pl-9" placeholder={t('platform.users.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </label>
          <label className="block w-full max-w-xs">
            <span className="sr-only">{t('platform.users.organizationFilter')}</span>
            <NativeSelect value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); setPage(1); }}>
              <option value="">{t('platform.users.allOrganizations')}</option>
              {(organizations.data?.items ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </NativeSelect>
          </label>
        </div>
        {users.isPending ? <LoadingRows /> : users.isError ? <ErrorState error={users.error} onRetry={() => void users.refetch()} /> : users.data.items.length === 0 ? (
          <EmptyState title={filter || organizationId ? t('platform.users.emptyFiltered') : t('platform.users.empty')} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>{t('platform.users.person')}</Th>
                    <Th>{t('platform.users.organizations')}</Th>
                    <Th>{t('platform.users.lastSignIn')}</Th>
                    <Th>{t('platform.users.status')}</Th>
                    <Th className="w-16"><span className="sr-only">{t('common.actions')}</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.items.map((u) => (
                    <Tr key={u.id}>
                      <Td>
                        <span className="block font-medium">{fullName(u) ?? u.userName}</span>
                        <span className="flex flex-wrap gap-x-2 text-[13px] text-ink-faint">
                          {fullName(u) ? <span>{u.userName}</span> : null}
                          <span>{u.email}</span>
                        </span>
                      </Td>
                      <Td>
                        {u.isPlatformAdmin ? <Badge tone="info">{t('nav.platformAdmin')}</Badge> : null}
                        <ul className="flex flex-col gap-0.5">
                          {u.organizations.map((m) => (
                            <li key={m.organizationId} className={m.isActive ? undefined : 'text-ink-faint line-through'}>
                              <span className="font-medium">{m.organizationName ?? '—'}</span>{' '}
                              <span className="text-[13px] text-ink-soft">{t(`roles.${RoleKeys[m.role]}.name`)}</span>
                            </li>
                          ))}
                        </ul>
                      </Td>
                      <Td className="whitespace-nowrap text-ink-soft" title={u.lastSignInAt ?? undefined}>
                        {u.lastSignInAt ? formatRelative(u.lastSignInAt) : t('platform.users.never')}
                        <span className="block text-[12px] text-ink-faint">{t('platform.users.createdAt', { date: formatDate(u.createdAt) })}</span>
                      </Td>
                      <Td>{u.isActive ? <Badge tone="ok">{t('platform.users.active')}</Badge> : <Badge tone="risk">{t('platform.users.inactive')}</Badge>}</Td>
                      <Td className="text-right">
                        {!u.isActive ? (
                          <Button variant="ghost" size="icon" aria-label={t('platform.users.enable', { name: u.userName })} onClick={() => toggle.mutate({ user: u, enable: true })}><UserCheck /></Button>
                        ) : u.id !== me ? (
                          <Button variant="ghost" size="icon" aria-label={t('platform.users.disable', { name: u.userName })} onClick={() => setDisabling(u)}><UserX /></Button>
                        ) : null}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <Pagination page={page} pageSize={DefaultPageSize} total={users.data.totalCount} onPage={setPage} />
          </>
        )}
      </Panel>
      <ConfirmDialog
        open={disabling !== null}
        onOpenChange={(open) => !open && setDisabling(null)}
        title={t('platform.users.disableTitle', { name: disabling?.userName ?? '' })}
        description={t('platform.users.disableDetail')}
        confirmLabel={t('platform.users.disableConfirm')}
        danger
        busy={toggle.isPending}
        onConfirm={() => disabling && toggle.mutate({ user: disabling, enable: false })}
      />
    </>
  );
}
