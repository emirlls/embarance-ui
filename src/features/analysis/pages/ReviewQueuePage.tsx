import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useUserName } from '@/features/users/userLookup';
import { DefaultPageSize } from '@/shared/api/paging';
import { ClaimStatusBadge, PriorityBadge, SeverityBadge, SlaIndicator } from '@/shared/domain/badges';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { useReviewQueue } from '../queries';

export function ReviewQueuePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  const queue = useReviewQueue(page);
  const userName = useUserName();

  return (
    <>
      <PageHeader title={t('queue.title')} description={t('queue.description')} />
      <Panel>
        {queue.isPending ? <LoadingRows /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} /> : queue.data.items.length === 0 ? (
          <EmptyState title={t('queue.empty')} description={t('queue.emptyDetail')} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>{t('claims.fields.claimNumber')}</Th>
                  <Th>{t('queue.severity')}</Th>
                  <Th>{t('queue.openFindings')}</Th>
                  <Th>{t('queue.documentsInReview')}</Th>
                  <Th>{t('claims.fields.status')}</Th>
                  <Th>{t('claims.fields.priority')}</Th>
                  <Th>{t('claims.fields.sla')}</Th>
                  <Th>{t('claims.fields.assignee')}</Th>
                </tr>
              </thead>
              <tbody>
                {queue.data.items.map((item) => {
                  const tab = item.openFindingCount > 0 ? 'inconsistencies' : 'documents';
                  return (
                    <Tr key={item.claimFileId} className="cursor-pointer" onClick={() => navigate(`/claims/${item.claimFileId}?tab=${tab}`)}>
                      <Td><Link to={`/claims/${item.claimFileId}?tab=${tab}`} onClick={(e) => e.stopPropagation()} className="font-medium text-petrol hover:underline">{item.claimNumber}</Link></Td>
                      <Td>{item.highestSeverity ? <SeverityBadge severity={item.highestSeverity} /> : <span className="text-ink-faint">—</span>}</Td>
                      <Td>{item.openFindingCount}</Td>
                      <Td>{item.documentsInReview}</Td>
                      <Td><ClaimStatusBadge status={item.status} /></Td>
                      <Td><PriorityBadge priority={item.priority} /></Td>
                      <Td className="whitespace-nowrap"><SlaIndicator slaDueAt={item.slaDueAt} status={item.status} /></Td>
                      <Td className="whitespace-nowrap">{userName(item.assignedUserId) ?? <span className="text-ink-faint">{t('claims.unassigned')}</span>}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={DefaultPageSize} total={queue.data.totalCount} onPage={(p) => setParams({ page: String(p) })} />
          </>
        )}
      </Panel>
    </>
  );
}
