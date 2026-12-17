import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/http';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Permissions } from '@/shared/domain/permissions';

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

/** Manages the platform's organizations; never works inside one. */
export const isPlatformAdmin = (config: AppConfiguration | undefined) =>
  config != null && config.currentUser.isAuthenticated && config.currentUser.tenantId == null
  && config.auth.grantedPolicies[Permissions.Tenants] === true;

export const useIsPlatformAdmin = () => isPlatformAdmin(useAppConfig().data);
