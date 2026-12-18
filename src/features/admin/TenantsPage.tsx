import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermission } from '@/features/auth/appConfig';
import { OrganizationPanel } from '@/features/platform/OrganizationPanel';
import { getOrganizations } from '@/features/platform/platformApi';
import { SignUpSettingPanel } from '@/features/platform/SignUpSettingPanel';
import { toApiError } from '@/shared/api/errors';
import { http } from '@/shared/api/http';
import { DefaultPageSize } from '@/shared/api/paging';
import { Permissions } from '@/shared/domain/permissions';
import { formatDate, formatNumber, formatRelative } from '@/shared/lib/format';
import { useDebounced } from '@/shared/lib/useDebounced';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm';
import { Dialog } from '@/shared/ui/dialog';
import { Field, Input } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';

interface Tenant {
  id: string;
  name: string;
  concurrencyStamp: string;
}

/** What the dialogs need of an organization; renaming reads the current concurrency stamp itself. */
type TenantRef = Pick<Tenant, 'id' | 'name'>;

const base = '/api/multi-tenancy/tenants';

function TenantDialog({ tenant, open, onOpenChange }: { tenant?: TenantRef; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  useEffect(() => { if (open) { setName(tenant?.name ?? ''); setEmail(''); setPassword(''); } }, [open, tenant]);

  const save = useMutation({
    mutationFn: async () => {
      if (!tenant) return (await http.post<Tenant>(base, { name: name.trim(), adminEmailAddress: email.trim(), adminPassword: password })).data;
      const current = (await http.get<Tenant>(`${base}/${tenant.id}`)).data;
      return (await http.put<Tenant>(`${base}/${tenant.id}`, { name: name.trim(), concurrencyStamp: current.concurrencyStamp })).data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platform-organizations'] }),
  });

  const valid = name.trim() && (tenant || (email.trim() && password));
  const submit = async () => {
    try {
      await save.mutateAsync();
      toast.success(tenant ? t('tenants.renamed') : t('tenants.created', { name: name.trim() }));
      onOpenChange(false);
    } catch (error) {
      const apiError = toApiError(error);
      toast.error(apiError.message ?? t('errors.saveFailed'), { description: apiError.validation.join(' ') || undefined });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={tenant ? t('tenants.renameTitle') : t('tenants.newTitle')}
      description={tenant ? undefined : t('tenants.newDescription')}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={save.isPending} disabled={!valid} onClick={() => void submit()}>{tenant ? t('common.saveChanges') : t('tenants.create')}</Button></>}
    >
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (valid) void submit(); }}>
        <Field label={t('tenants.name')} htmlFor="tenant-name" hint={t('tenants.nameHint')}>
          <Input id="tenant-name" maxLength={64} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        {!tenant ? (
          <>
            <Field label={t('tenants.adminEmail')} htmlFor="tenant-email">
              <Input id="tenant-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={t('tenants.adminPassword')} htmlFor="tenant-password" hint={t('tenants.adminPasswordHint')}>
              <Input id="tenant-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </>
        ) : null}
        <button type="submit" className="hidden" />
      </form>
    </Dialog>
  );
}

export function TenantsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<TenantRef | 'new' | null>(null);
  const [deleting, setDeleting] = useState<TenantRef | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const filter = useDebounced(search.trim());
  const canManagePlatform = usePermission(Permissions.PlatformSettings);
  const can = { create: usePermission(Permissions.TenantsCreate), update: usePermission(Permissions.TenantsUpdate), remove: usePermission(Permissions.TenantsDelete) };

  const tenants = useQuery({
    queryKey: ['platform-organizations', filter, page],
    queryFn: () => getOrganizations({ filter, page }),
    placeholderData: keepPreviousData,
  });
  const remove = useMutation({
    mutationFn: (id: string) => http.delete(`${base}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platform-organizations'] }),
  });

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success(t('tenants.deleted', { name: deleting.name }));
      setDeleting(null);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <>
      <PageHeader title={t('tenants.title')} description={t('tenants.description')} actions={can.create ? <Button onClick={() => setEditing('new')}><Plus />{t('tenants.new')}</Button> : null} />
      {canManagePlatform ? <SignUpSettingPanel /> : null}
      <Panel>
        <div className="border-b border-line p-3">
          <label className="relative block max-w-sm">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input className="pl-9" placeholder={t('tenants.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </label>
        </div>
        {tenants.isPending ? <LoadingRows /> : tenants.isError ? <ErrorState error={tenants.error} onRetry={() => void tenants.refetch()} /> : tenants.data.items.length === 0 ? (
          <EmptyState title={filter ? t('tenants.emptyFiltered') : t('tenants.empty')} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>{t('tenants.name')}</Th>
                  <Th>{t('platform.organizations.admin')}</Th>
                  <Th className="text-right">{t('platform.organizations.members')}</Th>
                  <Th className="text-right">{t('platform.organizations.claims')}</Th>
                  <Th className="text-right">{t('platform.organizations.documents')}</Th>
                  <Th>{t('platform.organizations.lastActivity')}</Th>
                  <Th className="w-24"><span className="sr-only">{t('common.actions')}</span></Th>
                </tr>
              </thead>
              <tbody>
                {tenants.data.items.map((tenant) => (
                  <Tr key={tenant.id}>
                    <Td>
                      <button type="button" className="text-left font-medium text-petrol hover:underline" aria-label={t('platform.organizations.open', { name: tenant.name })} onClick={() => setOpened(tenant.id)}>
                        {tenant.name}
                      </button>
                      <span className="block text-[12px] text-ink-faint">{t('platform.organizations.since', { date: formatDate(tenant.createdAt) })}</span>
                    </Td>
                    <Td>
                      {tenant.adminName ? (
                        <>
                          <span className="block">{tenant.adminName}</span>
                          <span className="block text-[13px] text-ink-faint">{tenant.adminEmail}</span>
                        </>
                      ) : <span className="text-ink-faint">{t('platform.organizations.noAdmin')}</span>}
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(tenant.members)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(tenant.claims)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(tenant.documents)}</Td>
                    <Td className="whitespace-nowrap text-ink-soft">{tenant.lastActivityAt ? formatRelative(tenant.lastActivityAt) : t('platform.organizations.noActivity')}</Td>
                    <Td className="whitespace-nowrap text-right">
                      {can.update ? <Button variant="ghost" size="icon" aria-label={t('tenants.rename', { name: tenant.name })} onClick={() => setEditing(tenant)}><Pencil /></Button> : null}
                      {can.remove ? <Button variant="ghost" size="icon" aria-label={t('tenants.delete', { name: tenant.name })} onClick={() => setDeleting(tenant)}><Trash2 /></Button> : null}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={DefaultPageSize} total={tenants.data.totalCount} onPage={setPage} />
          </>
        )}
      </Panel>
      <OrganizationPanel organizationId={opened} onClose={() => setOpened(null)} />
      <TenantDialog tenant={editing === 'new' || !editing ? undefined : editing} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('tenants.deleteTitle', { name: deleting?.name ?? '' })}
        description={t('tenants.deleteDetail')}
        confirmLabel={t('tenants.deleteConfirm')}
        danger
        busy={remove.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
