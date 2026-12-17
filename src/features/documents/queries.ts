import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DocumentStatus } from '@/shared/domain/enums';
import { documentsApi } from './api';
import type { ClaimDocument, DocumentReview } from './types';

export const documentKeys = {
  list: (claimId: string) => ['documents', 'list', claimId] as const,
  detail: (id: string) => ['documents', 'detail', id] as const,
  pages: (id: string, version: number) => ['documents', 'pages', id, version] as const,
  preview: (id: string, version: number) => ['documents', 'preview', id, version] as const,
  review: (id: string) => ['documents', 'review', id] as const,
  fields: (claimId: string) => ['documents', 'fields', claimId] as const,
};

const InProgress = [DocumentStatus.Uploaded, DocumentStatus.Queued, DocumentStatus.Processing];

export const isProcessing = (document: Pick<ClaimDocument, 'status'>) => InProgress.includes(document.status);

/** The claim's documents; polled every few seconds while any of them is still being processed. */
export const useClaimDocuments = (claimId: string) =>
  useQuery({
    queryKey: documentKeys.list(claimId),
    queryFn: () => documentsApi.list(claimId),
    refetchInterval: (query) => (query.state.data?.some(isProcessing) ? 4000 : false),
  });

export const useDocument = (id: string) =>
  useQuery({
    queryKey: documentKeys.detail(id),
    queryFn: () => documentsApi.get(id),
    refetchInterval: (query) => (query.state.data && isProcessing(query.state.data) ? 4000 : false),
  });

export const useDocumentPages = (id: string, version: number, enabled = true) =>
  useQuery({ queryKey: documentKeys.pages(id, version), queryFn: () => documentsApi.pages(id, version), enabled });

/** The file of a version as an object URL; the caller's component revokes nothing, the cache keeps one per version. */
export const useDocumentPreview = (id: string, version: number, enabled = true) =>
  useQuery({
    queryKey: documentKeys.preview(id, version),
    queryFn: async () => URL.createObjectURL(await documentsApi.preview(id, version)),
    enabled,
    staleTime: Infinity,
    gcTime: 5 * 60_000,
  });

export const useDocumentReview = (id: string, enabled = true) =>
  useQuery({ queryKey: documentKeys.review(id), queryFn: () => documentsApi.review(id), enabled });

export const useClaimExtractedFields = (claimId: string) =>
  useQuery({ queryKey: documentKeys.fields(claimId), queryFn: () => documentsApi.extractedFields(claimId) });

/** After a document changes, everything derived from the claim's documents may have changed too. */
export const useDocumentChanged = () => {
  const queryClient = useQueryClient();
  return (document: Pick<ClaimDocument, 'id' | 'claimFileId'>) => {
    void queryClient.invalidateQueries({ queryKey: documentKeys.list(document.claimFileId) });
    void queryClient.invalidateQueries({ queryKey: documentKeys.detail(document.id) });
    void queryClient.invalidateQueries({ queryKey: documentKeys.review(document.id) });
    void queryClient.invalidateQueries({ queryKey: documentKeys.fields(document.claimFileId) });
    void queryClient.invalidateQueries({ queryKey: ['analysis', document.claimFileId] });
    void queryClient.invalidateQueries({ queryKey: ['claims'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };
};

export const useUploadDocument = (claimId: string) => {
  const changed = useDocumentChanged();
  return useMutation({
    mutationFn: ({ file, category }: { file: File; category: number | null }) => documentsApi.upload(claimId, file, category),
    onSuccess: changed,
  });
};

export const useDocumentAction = <TArgs,>(action: (args: TArgs) => Promise<ClaimDocument>) => {
  const changed = useDocumentChanged();
  return useMutation({ mutationFn: action, onSuccess: changed });
};

export const useReviewMutation = <TArgs,>(documentId: string, claimId: string, action: (args: TArgs) => Promise<DocumentReview>) => {
  const queryClient = useQueryClient();
  const changed = useDocumentChanged();
  return useMutation({
    mutationFn: action,
    onSuccess: (review) => {
      queryClient.setQueryData(documentKeys.review(documentId), review);
      changed({ id: documentId, claimFileId: claimId });
    },
  });
};
