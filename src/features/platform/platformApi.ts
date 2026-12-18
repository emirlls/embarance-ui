import type { PilotMetrics } from '@/features/admin/PilotMetricsPanels';
import { http } from '@/shared/api/http';
import { pageOf, type PagedResult } from '@/shared/api/paging';
import type { RoleName } from '@/shared/domain/roles';
import type { Period } from './period';

/** The platform admin's view across organizations. These calls never carry an organization. */
const base = '/api/app/platform';

/** The API's largest page; more organizations than this would need a search box instead of a picker. */
const AllOrganizations = 100;


export interface PlatformOverview {
  organizations: number;
  newOrganizations: number;
  accounts: number;
  newAccounts: number;
  claims: number;
  documents: number;
  documentsUploaded: number;
  uploadsByDay: { date: string; count: number }[];
  claimsByOrganization: { organizationId: string; name: string; count: number }[];
  recentOrganizations: { id: string; name: string; createdAt: string }[];
  recentAccounts: { id: string; userName: string; name: string | null; email: string; createdAt: string }[];
}

export interface PlatformOrganization {
  id: string;
  name: string;
  createdAt: string;
  adminName: string | null;
  adminEmail: string | null;
  members: number;
  claims: number;
  documents: number;
  lastActivityAt: string | null;
}

export interface PlatformMember {
  userId: string;
  userName: string;
  name: string | null;
  email: string;
  role: RoleName;
  isActive: boolean;
  joinedAt: string;
}

export interface PlatformOrganizationDetail extends PlatformOrganization {
  memberList: PlatformMember[];
}

export interface PlatformUser {
  id: string;
  userName: string;
  name: string | null;
  surname: string | null;
  email: string;
  isActive: boolean;
  isPlatformAdmin: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  organizations: { organizationId: string; organizationName: string | null; role: RoleName; isActive: boolean }[];
}

export interface OrganizationMetrics {
  organizationId: string;
  name: string;
  documentsUploaded: number;
  documentsCompleted: number;
  textExtractionSuccessRate: number | null;
  fieldCorrectionRate: number | null;
  findingFalsePositiveRate: number | null;
  averageCompletionSeconds: number | null;
}

export interface PlatformAnalytics {
  overall: PilotMetrics;
  byOrganization: OrganizationMetrics[];
}

export const getOverview = async (days: Period) =>
  (await http.get<PlatformOverview>(`${base}/overview`, { params: { days } })).data;

/** A page of organizations, or with `all` every one of them (for pickers; the platform has a handful). */
export const getOrganizations = async ({ filter, page, all }: { filter?: string; page: number; all?: boolean }) =>
  (await http.get<PagedResult<PlatformOrganization>>(`${base}/organizations`, {
    params: { filter: filter || undefined, ...pageOf(page, all ? AllOrganizations : undefined) },
  })).data;

export const getOrganization = async (id: string) =>
  (await http.get<PlatformOrganizationDetail>(`${base}/organizations/${id}`)).data;

export const getUsers = async ({ filter, organizationId, page }: { filter?: string; organizationId?: string; page: number }) =>
  (await http.get<PagedResult<PlatformUser>>(`${base}/users`, {
    params: { filter: filter || undefined, organizationId: organizationId || undefined, ...pageOf(page) },
  })).data;

export const disableUser = async (id: string) => {
  await http.post(`${base}/users/${id}/disable`);
};

export const enableUser = async (id: string) => {
  await http.post(`${base}/users/${id}/enable`);
};

export const getAnalytics = async (days: Period) =>
  (await http.get<PlatformAnalytics>(`${base}/analytics`, { params: { days } })).data;
