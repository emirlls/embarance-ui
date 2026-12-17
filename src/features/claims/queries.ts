import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claimsApi } from './api';
import type { ClaimDetail, ClaimInput, ClaimListFilter } from './types';

export const claimKeys = {
  all: ['claims'] as const,
  list: (filter: ClaimListFilter) => ['claims', 'list', filter] as const,
  detail: (id: string) => ['claims', 'detail', id] as const,
  timeline: (id: string) => ['claims', 'timeline', id] as const,
};

export const useClaims = (filter: ClaimListFilter) =>
  useQuery({ queryKey: claimKeys.list(filter), queryFn: () => claimsApi.list(filter), placeholderData: keepPreviousData });

export const useClaim = (id: string) => useQuery({ queryKey: claimKeys.detail(id), queryFn: () => claimsApi.get(id) });

export const useClaimTimeline = (id: string) =>
  useQuery({ queryKey: claimKeys.timeline(id), queryFn: () => claimsApi.timeline(id) });

/** After any change to a claim: its detail is replaced and every list and the dashboard are refetched. */
const useClaimChanged = () => {
  const queryClient = useQueryClient();
  return (claim: ClaimDetail) => {
    queryClient.setQueryData(claimKeys.detail(claim.id), claim);
    void queryClient.invalidateQueries({ queryKey: claimKeys.all });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['review-queue'] });
  };
};

export const useCreateClaim = () => {
  const changed = useClaimChanged();
  return useMutation({ mutationFn: claimsApi.create, onSuccess: changed });
};

export const useUpdateClaim = (id: string) => {
  const changed = useClaimChanged();
  return useMutation({ mutationFn: (input: ClaimInput) => claimsApi.update(id, input), onSuccess: changed });
};

export const useAssignClaim = (id: string) => {
  const changed = useClaimChanged();
  return useMutation({ mutationFn: (userId: string | null) => claimsApi.assign(id, userId), onSuccess: changed });
};

export const useChangeClaimStatus = (id: string) => {
  const changed = useClaimChanged();
  return useMutation({
    mutationFn: ({ status, note }: { status: number; note: string | null }) => claimsApi.changeStatus(id, status, note),
    onSuccess: changed,
  });
};
