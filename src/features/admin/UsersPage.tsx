import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAppConfig, usePermission } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { http } from '@/shared/api/http';
import { DefaultPageSize, pageOf, type ListResult, type PagedResult } from '@/shared/api/paging';
import { Permissions } from '@/shared/domain/permissions';
import { useDebounced } from '@/shared/lib/useDebounced';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field, Input } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows, Skeleton } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';

interface IdentityUser {
  id: string;
  userName: string;
  name: string | null;
  surname: string | null;
  email: string;
  phoneNumber: string | null;
  isActive: boolean;
  lockoutEnabled: boolean;
  lockoutEnd: string | null;
  concurrencyStamp: string;
}

interface Role {
  id: string;
  name: string;
}

const base = '/api/identity/users';

interface FormState {
  userName: string;
  name: string;
  surname: string;
  email: string;
  password: string;
  isActive: boolean;
  roleNames: string[];
}

const empty: FormState = { userName: '', name: '', surname: '', email: '', password: '', isActive: true, roleNames: [] };

function UserDialog({ userId, open, onOpenChange }: { userId: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const canManageRoles = usePermission(Permissions.UsersManageRoles);
  const editing = userId !== null;
  const roles = useQuery({ queryKey: ['identity', 'assignable-roles'], queryFn: async () => (await http.get<ListResult<Role>>(`${base}/assignable-roles`)).data.items, enabled: open });
  const user = useQuery({ queryKey: ['identity', 'user', userId], queryFn: async () => (await http.get<IdentityUser>(`${base}/${userId}`)).data, enabled: open && editing });
  const userRoles = useQuery({ queryKey: ['identity', 'user-roles', userId], queryFn: async () => (await http.get<ListResult<Role>>(`${base}/${userId}/roles`)).data.items, enabled: open && editing });
  const [form, setForm] = useState<FormState>(empty);

  useEffect(() => {
    if (!open) return;
    if (!editing) setForm(empty);
    else if (user.data && userRoles.data) {
      setForm({
        userName: user.data.userName, name: user.data.name ?? '', surname: user.data.surname ?? '', email: user.data.email,
        password: '', isActive: user.data.isActive, roleNames: userRoles.data.map((r) => r.name),
      });
    }
  }, [open, editing, user.data, userRoles.data]);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        userName: form.userName.trim(), name: form.name.trim() || null, surname: form.surname.trim() || null, email: form.email.trim(),
        isActive: form.isActive, lockoutEnabled: true, roleNames: form.roleNames,
      };
      return editing
        ? http.put(`${base}/${userId}`, { ...body, password: form.password || null, concurrencyStamp: user.data?.concurrencyStamp, phoneNumber: user.data?.phoneNumber })
        : http.post(base, { ...body, password: form.password });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['identity'] });
      void queryClient.invalidateQueries({ queryKey: ['users', 'lookup'] });
    },
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const valid = form.userName.trim() && form.email.trim() && (editing || form.password);
  const loading = editing && (user.isPending || userRoles.isPending);

  const submit = async () => {
    try {
      await save.mutateAsync();
      toast.success(editing ? t('users.updated') : t('users.created', { name: form.userName.trim() }));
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
      wide
      title={editing ? t('users.editTitle') : t('users.newTitle')}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={save.isPending} disabled={!valid || loading} onClick={() => void submit()}>{editing ? t('common.saveChanges') : t('users.create')}</Button></>}
    >
      {loading ? <Skeleton className="h-48" /> : (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (valid) void submit(); }}>
          <Field label={t('users.userName')} htmlFor="u-username"><Input id="u-username" autoComplete="off" value={form.userName} onChange={(e) => set('userName', e.target.value)} /></Field>
          <Field label={t('users.email')} htmlFor="u-email"><Input id="u-email" type="email" autoComplete="off" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label={t('users.name')} htmlFor="u-name"><Input id="u-name" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label={t('users.surname')} htmlFor="u-surname"><Input id="u-surname" value={form.surname} onChange={(e) => set('surname', e.target.value)} /></Field>
          <Field label={editing ? t('users.newPassword') : t('users.password')} htmlFor="u-password" hint={editing ? t('users.newPasswordHint') : t('users.passwordHint')}>
            <Input id="u-password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2">
            <input type="checkbox" className="size-4 accent-petrol" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            {t('users.active')}
          </label>
          {canManageRoles || !editing ? (
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-[13px] font-medium text-ink-soft">{t('users.roles')}</legend>
              <div className="flex flex-col gap-2">
                {(roles.data ?? []).map((role) => (
                  <label key={role.id} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-petrol"
                      checked={form.roleNames.includes(role.name)}
                      onChange={(e) => set('roleNames', e.target.checked ? [...form.roleNames, role.name] : form.roleNames.filter((r) => r !== role.name))}
                    />
                    <span>
                      <span className="font-medium">{t(`roles.${role.name}.name`, { defaultValue: role.name })}</span>
                      <span className="block text-[13px] text-ink-soft">{t(`roles.${role.name}.description`, { defaultValue: '' })}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <button type="submit" className="hidden" />
        </form>
      )}
    </Dialog>
  );
}

export function UsersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: config } = useAppConfig();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const filter = useDebounced(search.trim());
  const canCreate = usePermission(Permissions.UsersCreate);
  const canUpdate = usePermission(Permissions.UsersUpdate);

  const users = useQuery({
    queryKey: ['identity', 'users', filter, page],
    queryFn: async () => (await http.get<PagedResult<IdentityUser>>(base, { params: { filter: filter || undefined, sorting: 'userName', ...pageOf(page) } })).data,
    placeholderData: keepPreviousData,
  });

  const toggleActive = useMutation({
    mutationFn: async (user: IdentityUser) => {
      const roles = (await http.get<ListResult<Role>>(`${base}/${user.id}/roles`)).data.items.map((r) => r.name);
      await http.put(`${base}/${user.id}`, {
        userName: user.userName, name: user.name, surname: user.surname, email: user.email, phoneNumber: user.phoneNumber,
        isActive: !user.isActive, lockoutEnabled: user.lockoutEnabled, roleNames: roles, concurrencyStamp: user.concurrencyStamp,
      });
      return !user.isActive;
    },
    onSuccess: (active) => {
      toast.success(active ? t('users.activated') : t('users.deactivated'));
      void queryClient.invalidateQueries({ queryKey: ['identity'] });
      void queryClient.invalidateQueries({ queryKey: ['users', 'lookup'] });
    },
    onError: (error) => toast.error(toApiError(error).message ?? t('errors.saveFailed')),
  });

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.description')} actions={canCreate ? <Button onClick={() => setEditing('new')}><Plus />{t('users.new')}</Button> : null} />
      <Panel>
        <div className="border-b border-line p-3">
          <label className="relative block max-w-sm">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input className="pl-9" placeholder={t('users.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </label>
        </div>
        {users.isPending ? <LoadingRows /> : users.isError ? <ErrorState error={users.error} onRetry={() => void users.refetch()} /> : users.data.items.length === 0 ? (
          <EmptyState title={t('users.empty')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('users.userName')}</Th><Th>{t('users.fullName')}</Th><Th>{t('users.email')}</Th><Th>{t('users.state')}</Th><Th><span className="sr-only">{t('common.actions')}</span></Th></tr></thead>
              <tbody>
                {users.data.items.map((user) => {
                  const locked = user.lockoutEnd !== null && new Date(user.lockoutEnd).getTime() > Date.now();
                  const self = user.id === config?.currentUser.id;
                  return (
                    <Tr key={user.id}>
                      <Td className="font-medium">{user.userName}</Td>
                      <Td>{[user.name, user.surname].filter(Boolean).join(' ') || <span className="text-ink-faint">—</span>}</Td>
                      <Td>{user.email}</Td>
                      <Td>
                        <div className="flex gap-1">
                          {user.isActive ? <Badge tone="ok">{t('users.activeBadge')}</Badge> : <Badge>{t('users.inactiveBadge')}</Badge>}
                          {locked ? <Badge tone="risk">{t('users.locked')}</Badge> : null}
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        {canUpdate && !self ? (
                          <Button variant="secondary" size="sm" loading={toggleActive.isPending && toggleActive.variables?.id === user.id} onClick={() => toggleActive.mutate(user)}>
                            {user.isActive ? t('users.deactivate') : t('users.activate')}
                          </Button>
                        ) : null}
                        {canUpdate ? <Button variant="ghost" size="icon" aria-label={t('users.edit', { name: user.userName })} onClick={() => setEditing(user.id)}><Pencil /></Button> : null}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={DefaultPageSize} total={users.data.totalCount} onPage={setPage} />
          </>
        )}
      </Panel>
      <UserDialog userId={editing === 'new' ? null : editing} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
    </>
  );
}
