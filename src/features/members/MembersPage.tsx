import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAppConfig, usePermission } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { DefaultPageSize } from '@/shared/api/paging';
import { Permissions } from '@/shared/domain/permissions';
import { RoleKeys, RoleOrder, Roles, type RoleName } from '@/shared/domain/roles';
import { useDebounced } from '@/shared/lib/useDebounced';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm';
import { Dialog } from '@/shared/ui/dialog';
import { Field, Input, NativeSelect } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import {
  activateMember, addMember, changeMemberRole, createAccountMember, deactivateMember, getMembers, membersKey, type Member,
} from './membersApi';

function RoleSelect({ id, value, onChange, label, disabled }: {
  id?: string; value: RoleName; onChange: (role: RoleName) => void; label?: string; disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <NativeSelect id={id} aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value) as RoleName)}>
      {RoleOrder.map((role) => <option key={role} value={role}>{t(`roles.${RoleKeys[role]}.name`)}</option>)}
    </NativeSelect>
  );
}

const showError = (error: unknown, fallback: string) => {
  const apiError = toApiError(error);
  toast.error(apiError.message ?? fallback, { description: apiError.validation.join(' ') || undefined });
};

/** Someone new joins with an account opened here, or with the account they already have. */
function AddMemberDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'new' | 'existing'>('new');
  const [account, setAccount] = useState({ userName: '', email: '', name: '', surname: '', password: '' });
  const [userNameOrEmail, setUserNameOrEmail] = useState('');
  const [role, setRole] = useState<RoleName>(Roles.ClaimsAdjuster);

  const save = useMutation({
    mutationFn: () => tab === 'new'
      ? createAccountMember({
        userName: account.userName.trim(), email: account.email.trim(), name: account.name.trim() || null,
        surname: account.surname.trim() || null, password: account.password, role,
      })
      : addMember(userNameOrEmail.trim(), role),
    onSuccess: (member) => {
      toast.success(t('members.added', { name: member.userName }));
      void queryClient.invalidateQueries({ queryKey: membersKey });
      void queryClient.invalidateQueries({ queryKey: ['users', 'lookup'] });
      setAccount({ userName: '', email: '', name: '', surname: '', password: '' });
      setUserNameOrEmail('');
      onOpenChange(false);
    },
    onError: (error) => showError(error, t('errors.saveFailed')),
  });

  const valid = tab === 'new'
    ? account.userName.trim() && account.email.trim() && account.password
    : userNameOrEmail.trim();
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (valid) save.mutate();
  };
  const set = (key: keyof typeof account, value: string) => setAccount((a) => ({ ...a, [key]: value }));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={t('members.addTitle')}
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
        <Button loading={save.isPending} disabled={!valid} onClick={() => submit()}>{tab === 'new' ? t('members.createAccount') : t('members.add')}</Button>
      </>}
    >
      <Tabs value={tab} onValueChange={(value) => setTab(value as 'new' | 'existing')}>
        <TabsList>
          <TabsTrigger value="new">{t('members.newAccount')}</TabsTrigger>
          <TabsTrigger value="existing">{t('members.existingAccount')}</TabsTrigger>
        </TabsList>
        <TabsContent value="new">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <Field label={t('users.userName')} htmlFor="m-username">
              <Input id="m-username" autoComplete="off" autoCapitalize="none" spellCheck={false} value={account.userName} onChange={(e) => set('userName', e.target.value)} />
            </Field>
            <Field label={t('users.email')} htmlFor="m-email">
              <Input id="m-email" type="email" autoComplete="off" value={account.email} onChange={(e) => set('email', e.target.value)} />
            </Field>
            <Field label={t('users.name')} htmlFor="m-name"><Input id="m-name" value={account.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label={t('users.surname')} htmlFor="m-surname"><Input id="m-surname" value={account.surname} onChange={(e) => set('surname', e.target.value)} /></Field>
            <Field label={t('users.password')} htmlFor="m-password" hint={t('users.passwordHint')}>
              <Input id="m-password" type="password" autoComplete="new-password" value={account.password} onChange={(e) => set('password', e.target.value)} />
            </Field>
            <Field label={t('members.role')} htmlFor="m-role-new"><RoleSelect id="m-role-new" value={role} onChange={setRole} /></Field>
            <button type="submit" className="hidden" />
          </form>
        </TabsContent>
        <TabsContent value="existing">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <Field label={t('login.userName')} htmlFor="m-existing" hint={t('members.existingHint')}>
              <Input id="m-existing" autoComplete="off" autoCapitalize="none" spellCheck={false} value={userNameOrEmail} onChange={(e) => setUserNameOrEmail(e.target.value)} />
            </Field>
            <Field label={t('members.role')} htmlFor="m-role-existing"><RoleSelect id="m-role-existing" value={role} onChange={setRole} /></Field>
            <button type="submit" className="hidden" />
          </form>
        </TabsContent>
      </Tabs>
    </Dialog>
  );
}

/** The organization's members: who works here and with which role. Accounts stay with their owners. */
export function MembersPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { data: config } = useAppConfig();
  const canManage = usePermission(Permissions.MembersManage);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const filter = useDebounced(search.trim());

  const members = useQuery({
    queryKey: [...membersKey, filter, page],
    queryFn: () => getMembers(filter, page),
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: membersKey });
    void queryClient.invalidateQueries({ queryKey: ['users', 'lookup'] });
  };

  const changeRole = useMutation({
    mutationFn: ({ member, role }: { member: Member; role: RoleName }) => changeMemberRole(member.id, role),
    onSuccess: (member) => {
      toast.success(t('members.roleChanged', { name: member.userName, role: t(`roles.${RoleKeys[member.role]}.name`) }));
      refresh();
    },
    onError: (error) => showError(error, t('errors.saveFailed')),
  });

  const deactivate = useMutation({
    mutationFn: (member: Member) => deactivateMember(member.id),
    onSuccess: (member) => {
      toast.success(t('members.removed', { name: member.userName }));
      setRemoving(null);
      refresh();
    },
    onError: (error) => showError(error, t('errors.saveFailed')),
  });

  const activate = useMutation({
    mutationFn: (member: Member) => activateMember(member.id, member.role),
    onSuccess: (member) => {
      toast.success(t('members.restored', { name: member.userName }));
      refresh();
    },
    onError: (error) => showError(error, t('errors.saveFailed')),
  });

  const joined = (value: string) => new Date(value).toLocaleDateString(i18n.language, { dateStyle: 'medium' });

  return (
    <>
      <PageHeader
        title={t('members.title')}
        description={t('members.description')}
        actions={canManage ? <Button onClick={() => setAdding(true)}><Plus />{t('members.addTitle')}</Button> : null}
      />
      <Panel>
        <div className="border-b border-line p-3">
          <label className="relative block max-w-sm">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input className="pl-9" placeholder={t('users.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </label>
        </div>
        {members.isPending ? <LoadingRows /> : members.isError ? <ErrorState error={members.error} onRetry={() => void members.refetch()} /> : members.data.items.length === 0 ? (
          <EmptyState title={t('users.empty')} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>{t('users.userName')}</Th><Th>{t('users.email')}</Th><Th>{t('members.role')}</Th>
                  <Th>{t('members.joinedAt')}</Th><Th>{t('users.state')}</Th><Th><span className="sr-only">{t('common.actions')}</span></Th>
                </tr>
              </thead>
              <tbody>
                {members.data.items.map((member) => {
                  // One's own membership is changed by another administrator, so nobody locks themself out.
                  const own = member.userId === config?.currentUser.id;
                  const editable = canManage && !own && member.isActive;
                  const fullName = [member.name, member.surname].filter(Boolean).join(' ');
                  return (
                    <Tr key={member.id}>
                      <Td>
                        <span className="block font-medium">{member.userName}</span>
                        {fullName ? <span className="block text-[13px] text-ink-soft">{fullName}</span> : null}
                      </Td>
                      <Td>{member.email}</Td>
                      <Td>
                        {editable ? (
                          <RoleSelect
                            value={member.role}
                            label={t('members.roleOf', { name: member.userName })}
                            disabled={changeRole.isPending && changeRole.variables?.member.id === member.id}
                            onChange={(role) => changeRole.mutate({ member, role })}
                          />
                        ) : t(`roles.${RoleKeys[member.role]}.name`)}
                      </Td>
                      <Td className="whitespace-nowrap">{joined(member.joinedAt)}</Td>
                      <Td>{member.isActive ? <Badge tone="ok">{t('users.activeBadge')}</Badge> : <Badge>{t('members.removedBadge')}</Badge>}</Td>
                      <Td className="whitespace-nowrap text-right">
                        {canManage && !own ? (
                          member.isActive ? (
                            <Button variant="secondary" size="sm" onClick={() => setRemoving(member)}>{t('members.remove')}</Button>
                          ) : (
                            <Button variant="secondary" size="sm" loading={activate.isPending && activate.variables?.id === member.id} onClick={() => activate.mutate(member)}>
                              {t('members.restore')}
                            </Button>
                          )
                        ) : null}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={DefaultPageSize} total={members.data.totalCount} onPage={setPage} />
          </>
        )}
      </Panel>
      <AddMemberDialog open={adding} onOpenChange={setAdding} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t('members.removeTitle', { name: removing?.userName ?? '' })}
        description={t('members.removeDetail')}
        confirmLabel={t('members.removeConfirm')}
        danger
        busy={deactivate.isPending}
        onConfirm={() => removing && deactivate.mutate(removing)}
      />
    </>
  );
}
