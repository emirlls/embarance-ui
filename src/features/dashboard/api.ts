import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/http';

export interface Dashboard {
  openClaims: number;
  claimsByStatus: { status: number; count: number }[];
  claimsAwaitingReview: number;
  claimsMissingDocuments: number;
  documentsFailed: number;
  slaOverdue: number;
  slaDueSoon: number;
  slaDueSoonHours: number;
  recentClaims: {
    id: string;
    claimNumber: string;
    status: number;
    priority: number;
    slaDueAt: string | null;
    assignedUserId: string | null;
    changedAt: string;
  }[];
}

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await http.get<Dashboard>('/api/app/dashboard')).data,
    refetchInterval: 60_000,
  });
