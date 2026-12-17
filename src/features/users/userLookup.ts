import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { http } from '@/shared/api/http';
import type { ListResult } from '@/shared/api/paging';
import { Permissions } from '@/shared/domain/permissions';
import { usePermission } from '@/features/auth/appConfig';

export interface UserLookup {
  id: string;
  userName: string;
  name: string | null;
  surname: string | null;
}

export const displayUserName = (user: Pick<UserLookup, 'userName' | 'name' | 'surname'>) =>
  [user.name, user.surname].filter(Boolean).join(' ') || user.userName;

/** Colleagues of the tenant, for names next to ids and for assignment. */
export const useUsers = () => {
  const allowed = usePermission(Permissions.Claims.Default);
  return useQuery({
    queryKey: ['users', 'lookup'],
    queryFn: async () => (await http.get<ListResult<UserLookup>>('/api/app/users/lookup')).data.items,
    enabled: allowed,
    staleTime: 5 * 60_000,
  });
};

/** Name of a user by id; a short id while names load or when the user is gone. */
export const useUserName = () => {
  const { data } = useUsers();
  return useCallback((id: string | null | undefined) => {
    if (!id) return null;
    const user = data?.find((u) => u.id === id);
    return user ? displayUserName(user) : `#${id.slice(0, 8)}`;
  }, [data]);
};
