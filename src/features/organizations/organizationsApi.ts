import { http } from '@/shared/api/http';
import type { RoleName } from '@/shared/domain/roles';

export interface MyOrganization {
  id: string;
  code: string;
  role: RoleName;
}

const base = '/api/app/my-organizations';

export const myOrganizationsKey = ['my-organizations'] as const;

export const getMyOrganizations = async () => (await http.get<MyOrganization[]>(base)).data;

export const openOrganization = async (organizationCode: string) =>
  (await http.post<MyOrganization>(base, { organizationCode })).data;
