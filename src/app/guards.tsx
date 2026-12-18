import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { isPlatformAdmin, useAppConfig, useIsPlatformAdmin } from '@/features/auth/appConfig';
import { useSelectOrganization } from '@/features/organizations/useSelectOrganization';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Permissions } from '@/shared/domain/permissions';
import { EmptyState, ErrorState, Skeleton } from '@/shared/ui/states';

/** Lets signed-in users through once their permissions are known; others go to sign-in. */
export function RequireAuth() {
  const signedIn = useSessionStore((s) => s.session !== null);
  const signedOut = useSessionStore((s) => s.signedOut);
  const location = useLocation();
  const config = useAppConfig();

  if (!signedIn) {
    // A visitor at the start address meets the product first.
    if (location.pathname === '/' && !location.search) return <Navigate to="/welcome" replace />;
    // An expired session returns to the same page after signing in again; a sign-out starts afresh.
    return <Navigate to="/login" replace state={signedOut ? null : { from: location.pathname + location.search }} />;
  }
  if (config.isPending) return <div className="p-8"><Skeleton className="h-8 w-48" /></div>;
  if (config.isError) return <ErrorState error={config.error} onRetry={() => void config.refetch()} />;
  return <Outlet />;
}

/**
 * Lets an account in once it works in an organization; the platform administrator works in none. An organization the
 * account no longer belongs to is dropped: the API answered for the platform side instead.
 */
export function RequireOrganization() {
  const organization = useSessionStore((s) => s.organization);
  const { data } = useAppConfig();
  const location = useLocation();
  const select = useSelectOrganization();
  const stale = organization !== null && data !== undefined && data.currentTenant.id !== organization.id;
  useEffect(() => {
    if (stale) select(null);
  }, [stale, select]);

  if (organization === null && isPlatformAdmin(data)) return <Outlet />;
  if (organization === null || stale) {
    return <Navigate to="/organizations" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { data } = useAppConfig();
  if (!data?.auth.grantedPolicies[permission]) {
    return <EmptyState title={t('errors.forbidden')} description={t('errors.forbiddenDetail')} />;
  }
  return children;
}

/** The start page: the dashboard for claim users, the platform overview for the platform administrator. */
export function HomeRedirect({ children }: { children: ReactNode }) {
  const isPlatformAdmin = useIsPlatformAdmin();
  const { data } = useAppConfig();
  if (isPlatformAdmin) return <Navigate to="/admin/overview" replace />;
  if (!data?.auth.grantedPolicies[Permissions.Claims.Default]) {
    if (data?.auth.grantedPolicies[Permissions.Members]) return <Navigate to="/admin/members" replace />;
  }
  return children;
}
