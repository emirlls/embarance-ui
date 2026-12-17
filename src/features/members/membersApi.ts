import { http } from '@/shared/api/http';
import { pageOf, type PagedResult } from '@/shared/api/paging';
import type { RoleName } from '@/shared/domain/roles';

export interface Member {
  id: string;
  userId: string;
  userName: string;
  name: string | null;
  surname: string | null;
  email: string;
  role: RoleName;
  isActive: boolean;
  joinedAt: string;
}

export interface NewAccountMember {
  userName: string;
  email: string;
  name: string | null;
  surname: string | null;
  password: string;
  role: RoleName;
}

const base = '/api/app/members';

export const membersKey = ['members'] as const;

export const getMembers = async (filter: string, page: number) =>
  (await http.get<PagedResult<Member>>(base, { params: { filter: filter || undefined, ...pageOf(page) } })).data;

export const createAccountMember = async (input: NewAccountMember) => (await http.post<Member>(`${base}/accounts`, input)).data;

export const addMember = async (userNameOrEmail: string, role: RoleName) =>
  (await http.post<Member>(base, { userNameOrEmail, role })).data;

export const changeMemberRole = async (id: string, role: RoleName) => (await http.put<Member>(`${base}/${id}/role`, { role })).data;

export const deactivateMember = async (id: string) => (await http.post<Member>(`${base}/${id}/deactivate`)).data;

export const activateMember = async (id: string, role: RoleName) => (await http.post<Member>(`${base}/${id}/activate`, { role })).data;
