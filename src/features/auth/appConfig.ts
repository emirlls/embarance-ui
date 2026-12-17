import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/http';
import { useSessionStore } from '@/shared/auth/sessionStore';

export interface AppConfiguration {
  auth: { grantedPolicies: Record<string, boolean> };
  currentUser: {
    isAuthenticated: boolean;
    id: string | null;
    userName: string | null;
    name: string | null;
    surName: string | null;
    tenantId: string | null;
    roles: string[];
  };
  currentTenant: { id: string | null; name: string | null; isAvailable: boolean };
}

export const appConfigKey = ['app-configuration'] as const;

const fetchAppConfig = async () =>
  (await http.get<AppConfiguration>('/api/abp/application-configuration', {
    params: { IncludeLocalizationResources: false },
  })).data;

/** Who is signed in and what they may do. Cached for the session; refetched after sign-in. */
export const useAppConfig = () => {
  const signedIn = useSessionStore((s) => s.session !== null);
  return useQuery({ queryKey: appConfigKey, queryFn: fetchAppConfig, enabled: signedIn, staleTime: 5 * 60_000 });
};

/** Whether every given permission is granted; `false` while the configuration loads. */
export const usePermission = (...permissions: string[]) => {
  const { data } = useAppConfig();
  return permissions.every((p) => data?.auth.grantedPolicies[p] === true);
};

export const useIsPlatformAdmin = () => {
  const { data } = useAppConfig();
  return data != null && data.currentUser.isAuthenticated && data.currentUser.tenantId == null;
};
