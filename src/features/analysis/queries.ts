import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClaimAnalysisStatus } from '@/shared/domain/enums';
import { analysisApi } from './api';

export const analysisKeys = {
  analysis: (claimId: string) => ['analysis', claimId, 'summary'] as const,
  findings: (claimId: string, includeRetired: boolean) => ['analysis', claimId, 'findings', includeRetired] as const,
  queue: (page: number) => ['review-queue', page] as const,
  requirements: ['claim-requirements'] as const,
};

const running = [ClaimAnalysisStatus.Pending, ClaimAnalysisStatus.Running];

/** The claim analysis; polled while it is queued or running. */
export const useClaimAnalysis = (claimId: string) =>
  useQuery({
    queryKey: analysisKeys.analysis(claimId),
    queryFn: () => analysisApi.get(claimId),
    refetchInterval: (query) => (query.state.data && running.includes(query.state.data.status) ? 4000 : false),
  });

export const useFindings = (claimId: string, includeRetired = false) =>
  useQuery({ queryKey: analysisKeys.findings(claimId, includeRetired), queryFn: () => analysisApi.findings(claimId, includeRetired) });

export const useAnalyzeClaim = (claimId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => analysisApi.analyze(claimId),
    onSuccess: (analysis) => queryClient.setQueryData(analysisKeys.analysis(claimId), analysis),
  });
};

export const useReviewFinding = (claimId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: number; note: string | null }) => analysisApi.reviewFinding(id, status, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analysis', claimId] });
      void queryClient.invalidateQueries({ queryKey: ['claims'] });
      void queryClient.invalidateQueries({ queryKey: ['review-queue'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
};

export const useReviewQueue = (page: number) =>
  useQuery({ queryKey: analysisKeys.queue(page), queryFn: () => analysisApi.reviewQueue(page), placeholderData: keepPreviousData });

export const useRequirements = () => useQuery({ queryKey: analysisKeys.requirements, queryFn: analysisApi.requirements });

export const useUpdateRequirements = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: analysisApi.updateRequirements,
    onSuccess: (set) => queryClient.setQueryData(analysisKeys.requirements, set),
  });
};
