import { AlertCircle, FileWarning, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { usePermission } from '@/features/auth/appConfig';
import { useUserName, useUsers, displayUserName } from '@/features/users/userLookup';
import { DefaultPageSize } from '@/shared/api/paging';
import { ClaimStatusBadge, PriorityBadge, SlaIndicator } from '@/shared/domain/badges';
import { ClaimPriority, ClaimStatus, enumKey, enumValues } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { useDebounced } from '@/shared/lib/useDebounced';
import { formatDate } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input, NativeSelect } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { ClaimFormDialog } from '../components/ClaimFormDialog';
import { useClaims } from '../queries';

const numberParam = (value: string | null) => (value === null || value === '' ? undefined : Number(value));

export function ClaimListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [creating, setCreating] = useState(false);
  const canCreate = usePermission(Permissions.Claims.Create);
  const canViewAll = usePermission(Permissions.Claims.ViewAll);
  const users = useUsers();
  const userName = useUserName();

  const filter = {
    filter: useDebounced(search.trim()) || undefined,
    status: numberParam(params.get('status')),
    priority: numberParam(params.get('priority')),
    assignedUserId: params.get('assignee') ?? undefined,
    page: Number(params.get('page') ?? 1),
  };
  const claims = useClaims(filter);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };
  const filtered = Boolean(filter.filter || filter.status !== undefined || filter.priority !== undefined || filter.assignedUserId);

  return (
    <>
      <PageHeader
        title={t('claims.title')}
        description={canViewAll ? t('claims.descriptionAll') : t('claims.descriptionAssigned')}
        actions={canCreate ? <Button onClick={() => setCreating(true)}><Plus />{t('claims.new')}</Button> : null}
      />
      <Panel>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <label className="relative min-w-[16rem] flex-1">
            <span className="sr-only">{t('claims.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setParam('q', e.target.value); }}
              placeholder={t('claims.searchPlaceholder')}
              className="pl-9"
            />
          </label>
          <NativeSelect aria-label={t('claims.fields.status')} className="w-auto" value={params.get('status') ?? ''} onChange={(e) => setParam('status', e.target.value)}>
            <option value="">{t('claims.allStatuses')}</option>
            {enumValues(ClaimStatus).map((s) => <option key={s} value={s}>{t(enumKey(ClaimStatus, 'ClaimStatus', s))}</option>)}
          </NativeSelect>
          <NativeSelect aria-label={t('claims.fields.priority')} className="w-auto" value={params.get('priority') ?? ''} onChange={(e) => setParam('priority', e.target.value)}>
            <option value="">{t('claims.allPriorities')}</option>
            {enumValues(ClaimPriority).map((p) => <option key={p} value={p}>{t(enumKey(ClaimPriority, 'ClaimPriority', p))}</option>)}
          </NativeSelect>
          {canViewAll ? (
            <NativeSelect aria-label={t('claims.fields.assignee')} className="w-auto" value={params.get('assignee') ?? ''} onChange={(e) => setParam('assignee', e.target.value)}>
              <option value="">{t('claims.allAssignees')}</option>
              {users.data?.map((u) => <option key={u.id} value={u.id}>{displayUserName(u)}</option>)}
            </NativeSelect>
          ) : null}
        </div>

        {claims.isPending ? <LoadingRows /> : claims.isError ? (
          <ErrorState error={claims.error} onRetry={() => void claims.refetch()} />
        ) : claims.data.items.length === 0 ? (
          filtered
            ? <EmptyState title={t('claims.emptyFiltered')} description={t('claims.emptyFilteredDetail')} />
            : <EmptyState
                title={t('claims.empty')}
                description={canCreate ? t('claims.emptyDetail') : t('claims.emptyAssignedDetail')}
                action={canCreate ? <Button onClick={() => setCreating(true)}><Plus />{t('claims.new')}</Button> : null}
              />
        ) : (
          <>
            <Table aria-busy={claims.isFetching}>
              <thead>
                <tr>
                  <Th>{t('claims.fields.claimNumber')}</Th>
                  <Th>{t('claims.fields.insuredName')}</Th>
                  <Th className="hidden xl:table-cell">{t('claims.fields.plateNumber')}</Th>
                  <Th>{t('claims.fields.status')}</Th>
                  <Th>{t('claims.fields.priority')}</Th>
                  <Th>{t('claims.fields.sla')}</Th>
                  <Th>{t('claims.fields.attention')}</Th>
                  <Th>{t('claims.fields.assignee')}</Th>
                </tr>
              </thead>
              <tbody>
                {claims.data.items.map((claim) => (
                  <Tr key={claim.id} className="cursor-pointer" onClick={() => navigate(`/claims/${claim.id}`)}>
                    <Td className="whitespace-nowrap">
                      <Link to={`/claims/${claim.id}`} className="font-medium text-petrol hover:underline" onClick={(e) => e.stopPropagation()}>
                        {claim.claimNumber}
                      </Link>
                      <div className="text-[13px] text-ink-faint">{claim.policyNumber ?? formatDate(claim.creationTime)}</div>
                    </Td>
                    <Td className="min-w-32">
                      {claim.insuredName ?? <span className="text-ink-faint">—</span>}
                      {/* On narrower screens the plate sits under the name instead of in its own column. */}
                      {claim.plateNumber ? <div className="whitespace-nowrap text-[13px] text-ink-soft xl:hidden">{claim.plateNumber}</div> : null}
                    </Td>
                    <Td className="hidden whitespace-nowrap xl:table-cell">{claim.plateNumber ?? <span className="text-ink-faint">—</span>}</Td>
                    <Td><ClaimStatusBadge status={claim.status} /></Td>
                    <Td><PriorityBadge priority={claim.priority} /></Td>
                    <Td className="whitespace-nowrap"><SlaIndicator slaDueAt={claim.slaDueAt} status={claim.status} /></Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {claim.missingDocumentCount > 0 ? (
                          <Badge tone="caution"><FileWarning className="size-3" aria-hidden />{t('claims.missingDocuments', { count: claim.missingDocumentCount })}</Badge>
                        ) : null}
                        {claim.needsReview ? <Badge tone="marker"><AlertCircle className="size-3" aria-hidden />{t('claims.needsReview')}</Badge> : null}
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap">{userName(claim.assignedUserId) ?? <span className="text-ink-faint">{t('claims.unassigned')}</span>}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={filter.page} pageSize={DefaultPageSize} total={claims.data.totalCount} onPage={(p) => setParam('page', String(p))} />
          </>
        )}
      </Panel>
      <ClaimFormDialog open={creating} onOpenChange={setCreating} onSaved={(claim) => navigate(`/claims/${claim.id}`)} />
    </>
  );
}
