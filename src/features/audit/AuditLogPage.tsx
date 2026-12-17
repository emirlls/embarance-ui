import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebounced } from '@/shared/lib/useDebounced';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Input, NativeSelect } from '@/shared/ui/field';
import { Pagination } from '@/shared/ui/pagination';
import { PageHeader, Panel } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { Table, Td, Th, Tr } from '@/shared/ui/table';
import { auditApi } from './api';

const Methods = ['GET', 'POST', 'PUT', 'DELETE'];

export function AuditLogPage() {
  const { t } = useTranslation();
  const [userName, setUserName] = useState('');
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('');
  const [outcome, setOutcome] = useState('');
  const [page, setPage] = useState(1);
  const filter = {
    userName: useDebounced(userName.trim()) || undefined,
    url: useDebounced(url.trim()) || undefined,
    httpMethod: method || undefined,
    hasException: outcome === 'failed' ? true : outcome === 'ok' ? false : undefined,
    page,
  };
  const logs = useQuery({ queryKey: ['audit', 'logs', filter], queryFn: () => auditApi.list(filter), placeholderData: keepPreviousData });

  const reset = <T,>(setter: (v: T) => void) => (value: T) => { setter(value); setPage(1); };

  return (
    <>
      <PageHeader title={t('audit.title')} description={t('audit.description')} />
      <Panel>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <Input aria-label={t('audit.user')} placeholder={t('audit.user')} className="w-48" value={userName} onChange={(e) => reset(setUserName)(e.target.value)} />
          <Input aria-label={t('audit.url')} placeholder={t('audit.urlPlaceholder')} className="min-w-[14rem] flex-1" value={url} onChange={(e) => reset(setUrl)(e.target.value)} />
          <NativeSelect aria-label={t('audit.method')} className="w-auto" value={method} onChange={(e) => reset(setMethod)(e.target.value)}>
            <option value="">{t('audit.allMethods')}</option>
            {Methods.map((m) => <option key={m} value={m}>{m}</option>)}
          </NativeSelect>
          <NativeSelect aria-label={t('audit.outcome')} className="w-auto" value={outcome} onChange={(e) => reset(setOutcome)(e.target.value)}>
            <option value="">{t('audit.allOutcomes')}</option>
            <option value="ok">{t('audit.succeeded')}</option>
            <option value="failed">{t('audit.failed')}</option>
          </NativeSelect>
        </div>
        {logs.isPending ? <LoadingRows /> : logs.isError ? <ErrorState error={logs.error} onRetry={() => void logs.refetch()} /> : logs.data.items.length === 0 ? (
          <EmptyState title={t('audit.empty')} />
        ) : (
          <>
            <Table className="text-[13px]">
              <thead>
                <tr><Th>{t('audit.time')}</Th><Th>{t('audit.user')}</Th><Th>{t('audit.request')}</Th><Th>{t('audit.status')}</Th><Th className="text-right">{t('audit.duration')}</Th><Th>{t('audit.ip')}</Th></tr>
              </thead>
              <tbody>
                {logs.data.items.map((log) => (
                  <Tr key={log.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(log.executionTime)}</Td>
                    <Td>{log.userName ?? <span className="text-ink-faint">{t('audit.anonymous')}</span>}</Td>
                    <Td className="max-w-[36rem] break-all"><span className="mr-2 font-medium">{log.httpMethod}</span>{log.url}</Td>
                    <Td>
                      <Badge tone={log.hasException || (log.httpStatusCode ?? 0) >= 500 ? 'risk' : (log.httpStatusCode ?? 0) >= 400 ? 'caution' : 'neutral'}>
                        {log.httpStatusCode ?? '—'}
                      </Badge>
                    </Td>
                    <Td className="text-right">{formatNumber(log.executionDuration)} ms</Td>
                    <Td className="whitespace-nowrap text-ink-soft">{log.clientIpAddress}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={50} total={logs.data.totalCount} onPage={setPage} />
          </>
        )}
      </Panel>
    </>
  );
}
