import { http } from '@/shared/api/http';
import { DefaultPageSize, pageOf, type ListResult, type PagedResult } from '@/shared/api/paging';
import type { ClaimDetail, ClaimInput, ClaimListFilter, ClaimRow, TimelineEntry } from './types';

const base = '/api/app/claims';

export const claimsApi = {
  list: async ({ page, ...filter }: ClaimListFilter) =>
    (await http.get<PagedResult<ClaimRow>>(base, { params: { ...filter, ...pageOf(page, DefaultPageSize) } })).data,
  get: async (id: string) => (await http.get<ClaimDetail>(`${base}/${id}`)).data,
  create: async (input: ClaimInput) => (await http.post<ClaimDetail>(base, input)).data,
  update: async (id: string, input: ClaimInput) => (await http.put<ClaimDetail>(`${base}/${id}`, input)).data,
  assign: async (id: string, userId: string | null) => (await http.post<ClaimDetail>(`${base}/${id}/assign`, { userId })).data,
  changeStatus: async (id: string, status: number, note: string | null) =>
    (await http.post<ClaimDetail>(`${base}/${id}/change-status`, { status, note })).data,
  timeline: async (id: string) => (await http.get<ListResult<TimelineEntry>>(`${base}/${id}/timeline`)).data.items,
};
