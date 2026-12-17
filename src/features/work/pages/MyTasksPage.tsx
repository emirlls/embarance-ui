import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { DefaultPageSize } from '@/shared/api/paging';
import { ClaimTaskStatus, enumKey, enumValues } from '@/shared/domain/enums';
import { NativeSelect } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { TaskList } from '../components/TaskList';
import { useMyTasks } from '../queries';

export function MyTasksPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status');
  const status = statusParam === 'all' ? undefined : Number(statusParam ?? ClaimTaskStatus.Open);
  const page = Number(params.get('page') ?? 1);
  const tasks = useMyTasks(status, page);

  return (
    <>
      <PageHeader
        title={t('tasks.mine')}
        description={t('tasks.mineDescription')}
        actions={
          <NativeSelect aria-label={t('tasks.status')} className="w-auto" value={statusParam ?? String(ClaimTaskStatus.Open)} onChange={(e) => setParams({ status: e.target.value })}>
            {enumValues(ClaimTaskStatus).map((s) => <option key={s} value={s}>{t(enumKey(ClaimTaskStatus, 'ClaimTaskStatus', s))}</option>)}
            <option value="all">{t('tasks.allStatuses')}</option>
          </NativeSelect>
        }
      />
      <Panel>
        {tasks.isPending ? <LoadingRows /> : tasks.isError ? <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} /> : tasks.data.items.length === 0 ? (
          <EmptyState title={status === ClaimTaskStatus.Open ? t('tasks.noneOpen') : t('tasks.empty')} />
        ) : (
          <>
            <TaskList tasks={tasks.data.items} showClaim />
            <Pagination page={page} pageSize={DefaultPageSize} total={tasks.data.totalCount} onPage={(p) => setParams({ ...(statusParam ? { status: statusParam } : {}), page: String(p) })} />
          </>
        )}
      </Panel>
    </>
  );
}
