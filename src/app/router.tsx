import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router';
import { ReviewQueuePage } from '@/features/analysis/pages/ReviewQueuePage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ClaimDetailPage } from '@/features/claims/pages/ClaimDetailPage';
import { ClaimListPage } from '@/features/claims/pages/ClaimListPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { MyTasksPage } from '@/features/work/pages/MyTasksPage';
import { Permissions } from '@/shared/domain/permissions';
import { Skeleton } from '@/shared/ui/states';
import { AccountPage } from '@/features/account/AccountPage';
import { HomeRedirect, RequireAuth, RequireOrganization, RequirePermission } from './guards';
import { AppShell } from './layouts/AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

// Public pages load on their own, so the console does not carry the introduction and the other way round.
const WelcomePage = lazy(() => import('@/features/welcome/WelcomePage').then((m) => ({ default: m.WelcomePage })));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));

const publicPage = (element: ReactNode) => <Suspense fallback={<div className="min-h-dvh bg-paper" />}>{element}</Suspense>;

// Screens most people open rarely, and the document viewer with its PDF engine, load on first use.
const DocumentReviewPage = lazy(() => import('@/features/documents/pages/DocumentReviewPage').then((m) => ({ default: m.DocumentReviewPage })));
const TenantsPage = lazy(() => import('@/features/admin/TenantsPage').then((m) => ({ default: m.TenantsPage })));
const MembersPage = lazy(() => import('@/features/members/MembersPage').then((m) => ({ default: m.MembersPage })));
const OrganizationsPage = lazy(() => import('@/features/organizations/OrganizationsPage').then((m) => ({ default: m.OrganizationsPage })));
const RequirementsPage = lazy(() => import('@/features/admin/RequirementsPage').then((m) => ({ default: m.RequirementsPage })));
const PilotReportPage = lazy(() => import('@/features/admin/PilotReportPage').then((m) => ({ default: m.PilotReportPage })));
const PlatformOverviewPage = lazy(() => import('@/features/platform/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const PlatformUsersPage = lazy(() => import('@/features/platform/UsersPage').then((m) => ({ default: m.UsersPage })));
const PlatformAnalyticsPage = lazy(() => import('@/features/platform/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const AuditLogPage = lazy(() => import('@/features/audit/AuditLogPage').then((m) => ({ default: m.AuditLogPage })));

const guarded = (permission: string, element: ReactNode) => (
  <RequirePermission permission={permission}>
    <Suspense fallback={<Skeleton className="h-40" />}>{element}</Suspense>
  </RequirePermission>
);

export const routes = [
  { path: '/welcome', element: publicPage(<WelcomePage />), errorElement: <RouteError /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: publicPage(<RegisterPage />), errorElement: <RouteError /> },
  { path: '/forgot-password', element: publicPage(<ForgotPasswordPage />), errorElement: <RouteError /> },
  { path: '/reset-password', element: publicPage(<ResetPasswordPage />), errorElement: <RouteError /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/organizations', element: publicPage(<OrganizationsPage />), errorElement: <RouteError /> },
      {
        element: <RequireOrganization />,
        children: [
      {
        element: <AppShell />,
        children: [
          {
            // A screen that crashes shows an error inside the shell, so the menu stays usable.
            errorElement: <RouteError />,
            children: [
            { path: '/', element: <HomeRedirect>{guarded(Permissions.Claims.Default, <DashboardPage />)}</HomeRedirect> },
            { path: '/claims', element: guarded(Permissions.Claims.Default, <ClaimListPage />) },
            { path: '/claims/:claimId', element: guarded(Permissions.Claims.Default, <ClaimDetailPage />) },
            { path: '/documents/:documentId', element: guarded(Permissions.Documents.Default, <DocumentReviewPage />) },
            { path: '/review-queue', element: guarded(Permissions.Claims.Default, <ReviewQueuePage />) },
            { path: '/my-tasks', element: guarded(Permissions.Claims.Default, <MyTasksPage />) },
            { path: '/admin/overview', element: guarded(Permissions.PlatformOverview, <PlatformOverviewPage />) },
            { path: '/admin/tenants', element: guarded(Permissions.Tenants, <TenantsPage />) },
            { path: '/admin/users', element: guarded(Permissions.PlatformUsers, <PlatformUsersPage />) },
            { path: '/admin/analytics', element: guarded(Permissions.PlatformAnalytics, <PlatformAnalyticsPage />) },
            { path: '/admin/members', element: guarded(Permissions.Members, <MembersPage />) },
            { path: '/admin/requirements', element: guarded(Permissions.Claims.ManageRequirements, <RequirementsPage />) },
            { path: '/admin/pilot-report', element: guarded(Permissions.Reports, <PilotReportPage />) },
            { path: '/admin/audit-log', element: guarded(Permissions.AuditLogs, <AuditLogPage />) },
            { path: '/account', element: <AccountPage /> },
            { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
