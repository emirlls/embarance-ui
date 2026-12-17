import { http } from '@/shared/api/http';
import { pageOf, type ListResult, type PagedResult } from '@/shared/api/paging';

export interface AuditLogRow {
  id: string;
  executionTime: string;
  executionDuration: number;
  userName: string | null;
  httpMethod: string | null;
  url: string | null;
  httpStatusCode: number | null;
  clientIpAddress: string | null;
  hasException: boolean;
}

export interface EntityChange {
  id: string;
  changeTime: string;
  changeType: 'Created' | 'Updated' | 'Deleted' | string;
  entityType: string;
  entityId: string | null;
  userName: string | null;
  propertyChanges: { propertyName: string; originalValue: string | null; newValue: string | null }[];
}

export interface AuditLogFilter {
  userName?: string;
  httpMethod?: string;
  url?: string;
  httpStatusCode?: number;
  hasException?: boolean;
  startTime?: string;
  endTime?: string;
  page: number;
}

export const auditApi = {
  list: async ({ page, ...filter }: AuditLogFilter) =>
    (await http.get<PagedResult<AuditLogRow>>('/api/app/audit-logs', { params: { ...filter, ...pageOf(page, 50) } })).data,
  claimChanges: async (claimId: string) =>
    (await http.get<ListResult<EntityChange>>(`/api/app/claims/${claimId}/audit`)).data.items,
};
