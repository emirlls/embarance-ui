import { downloadBlob, http } from '@/shared/api/http';
import type { ListResult } from '@/shared/api/paging';
import type { ClaimDocument, ClaimExtractedField, DocumentPage, DocumentReview } from './types';

export const documentsApi = {
  list: async (claimId: string) =>
    (await http.get<ListResult<ClaimDocument>>(`/api/app/claims/${claimId}/documents`)).data.items,
  get: async (id: string) => (await http.get<ClaimDocument>(`/api/app/documents/${id}`)).data,
  upload: async (claimId: string, file: File, category: number | null) => {
    const form = new FormData();
    form.append('file', file);
    if (category !== null) form.append('category', String(category));
    return (await http.post<ClaimDocument>(`/api/app/claims/${claimId}/documents`, form)).data;
  },
  uploadVersion: async (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return (await http.post<ClaimDocument>(`/api/app/documents/${id}/versions`, form)).data;
  },
  preview: (id: string, versionNumber: number) =>
    downloadBlob(`/api/app/documents/${id}/preview?versionNumber=${versionNumber}`),
  pages: async (id: string, versionNumber: number) =>
    (await http.get<ListResult<DocumentPage>>(`/api/app/documents/${id}/pages`, { params: { versionNumber } })).data.items,
  classify: async (id: string, category: number) =>
    (await http.post<ClaimDocument>(`/api/app/documents/${id}/classify`, { category })).data,
  reject: async (id: string, reason: string) => (await http.post<ClaimDocument>(`/api/app/documents/${id}/reject`, { reason })).data,
  reprocess: async (id: string) => (await http.post<ClaimDocument>(`/api/app/documents/${id}/reprocess`)).data,
  archive: async (id: string) => (await http.post<ClaimDocument>(`/api/app/documents/${id}/archive`)).data,
  extractedFields: async (claimId: string) =>
    (await http.get<ListResult<ClaimExtractedField>>(`/api/app/claims/${claimId}/extracted-fields`)).data.items,
  review: async (id: string) => (await http.get<DocumentReview>(`/api/app/documents/${id}/review`)).data,
  decideField: async (id: string, input: { fieldKey: string; kind: number; value: string | null; note: string | null }) =>
    (await http.post<DocumentReview>(`/api/app/documents/${id}/review/fields`, input)).data,
  completeReview: async (id: string) => (await http.post<DocumentReview>(`/api/app/documents/${id}/review/complete`)).data,
};
