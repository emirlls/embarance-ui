import { http } from '@/shared/api/http';
import { pageOf, type ListResult, type PagedResult } from '@/shared/api/paging';
import type { ClaimAnalysis, ClaimFinding, RequirementSet, ReviewQueueItem } from './types';

export const analysisApi = {
  get: async (claimId: string) => (await http.get<ClaimAnalysis>(`/api/app/claims/${claimId}/analysis`)).data,
  analyze: async (claimId: string) => (await http.post<ClaimAnalysis>(`/api/app/claims/${claimId}/analyze`)).data,
  findings: async (claimId: string, includeRetired: boolean) =>
    (await http.get<ListResult<ClaimFinding>>(`/api/app/claims/${claimId}/findings`, { params: { includeRetired } })).data.items,
  reviewFinding: async (id: string, status: number, note: string | null) =>
    (await http.post<ClaimFinding>(`/api/app/findings/${id}/review`, { status, note })).data,
  reviewQueue: async (page: number) =>
    (await http.get<PagedResult<ReviewQueueItem>>('/api/app/review-queue', { params: pageOf(page) })).data,
  requirements: async () => (await http.get<RequirementSet>('/api/app/claim-requirements')).data,
  updateRequirements: async (documents: RequirementSet['documents']) =>
    (await http.put<RequirementSet>('/api/app/claim-requirements', { documents })).data,
};
