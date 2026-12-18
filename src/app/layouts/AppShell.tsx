import {
  ArrowLeftRight, BarChart3, Building2, ChevronsUpDown, ClipboardCheck, FileStack, Gauge, LayoutDashboard, LineChart, ListChecks, LogOut,
  Menu as MenuIcon, ScrollText, ShieldCheck, UserRound, Users, UsersRound, X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAppConfig, useIsPlatformAdmin } from '@/features/auth/appConfig';
import { VisitBanner } from '@/features/platform/VisitBanner';
import { useSignOut } from '@/features/auth/session';
import { getMyOrganizations, myOrganizationsKey } from '@/features/organizations/organizationsApi';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Permissions } from '@/shared/domain/permissions';
import { RoleKeys } from '@/shared/domain/roles';
import { cn } from '@/shared/lib/cn';
import { Brand } from '@/shared/ui/brand';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu';
import { LanguageSwitch, ThemeSwitch } from '@/shared/ui/preferences';
import { Tooltip } from '@/shared/ui/tooltip';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  permission?: string;
  platformOnly?: boolean;
}

const workItems: NavItem[] = [
  { to: '/', label: 'nav.dashboard', icon: LayoutDashboard, permission: Permissions.Claims.Default },
  { to: '/claims', label: 'nav.claims', icon: FileStack, permission: Permissions.Claims.Default },
  { to: '/review-queue', label: 'nav.reviewQueue', icon: ClipboardCheck, permission: Permissions.Claims.Default },
  { to: '/my-tasks', label: 'nav.myTasks', icon: ListChecks, permission: Permissions.Claims.Default },
];

const adminItems: NavItem[] = [
  { to: '/admin/overview', label: 'nav.overview', icon: Gauge, permission: Permissions.PlatformOverview, platformOnly: true },
  { to: '/admin/tenants', label: 'nav.tenants', icon: Building2, permission: Permissions.Tenants, platformOnly: true },
  { to: '/admin/users', label: 'nav.users', icon: UsersRound, permission: Permissions.PlatformUsers, platformOnly: true },
  { to: '/admin/analytics', label: 'nav.analytics', icon: LineChart, permission: Permissions.PlatformAnalytics, platformOnly: true },
  { to: '/admin/members', label: 'nav.members', icon: Users, permission: Permissions.Members },
  { to: '/admin/requirements', label: 'nav.requirements', icon: ShieldCheck, permission: Permissions.Claims.ManageRequirements },
  { to: '/admin/pilot-report', label: 'nav.pilotReport', icon: BarChart3, permission: Permissions.Reports },
  { to: '/admin/audit-log', label: 'nav.auditLog', icon: ScrollText, permission: Permissions.AuditLogs },
];

export function AppShell() {
  const { t } = useTranslation();
  const { data } = useAppConfig();
  const isPlatformAdmin = useIsPlatformAdmin();
  const organization = useSessionStore((s) => s.organization);
  // The account's organizations, for its role here and whether there is another one to switch to.
  const organizations = useQuery({ queryKey: myOrganizationsKey, queryFn: getMyOrganizations, enabled: organization !== null, staleTime: 5 * 60_000 });
  const role = organizations.data?.find((o) => o.id === organization?.id)?.role;
  const signOut = useSignOut();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  // The mobile menu closes whenever the page changes, also through the back button.
  useEffect(() => setOpen(false), [pathname]);

  const visible = (items: NavItem[]) =>
    items.filter((item) => (!item.permission || data?.auth.grantedPolicies[item.permission]) && (!item.platformOnly || isPlatformAdmin));
  const work = visible(workItems);
  const admin = visible(adminItems);
  const user = data?.currentUser;
  const displayName = [user?.name, user?.surName].filter(Boolean).join(' ') || user?.userName;

  const renderItems = (items: NavItem[]) => items.map(({ to, label, icon: Icon }) => (
    <li key={to}>
      <NavLink
        to={to}
        end={to === '/'}
        className={({ isActive }) => cn(
          'flex items-center gap-2.5 rounded-control px-3 py-2 text-white/75 hover:bg-white/10 hover:text-white',
          isActive && 'bg-white/12 font-medium text-white',
        )}
      >
        <Icon className="size-4" />
        {t(label)}
      </NavLink>
    </li>
  ));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        {t('nav.skipToContent')}
      </a>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-rail px-4 text-white lg:hidden">
        <Link to="/"><Brand inverted /></Link>
        <Tooltip content={open ? t('nav.closeMenu') : t('nav.menu')} side="left">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="sidebar"
            aria-label={open ? t('nav.closeMenu') : t('nav.menu')}
            className="grid size-9 place-items-center rounded-control hover:bg-white/10"
          >
            {open ? <X className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </Tooltip>
      </header>
      <aside
        id="sidebar"
        className={cn(
          'flex-col bg-rail px-3 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh',
          open ? 'fixed inset-x-0 bottom-0 top-14 z-30 flex overflow-y-auto lg:static' : 'hidden',
        )}
      >
        <div className="hidden px-3 pb-5 lg:block">
          <Link to="/"><Brand inverted /></Link>
          {organization ? <p className="mt-1 truncate pl-8 text-[13px] text-white/60">{organization.code}</p> : null}
        </div>
        <nav aria-label={t('nav.main')} className="flex flex-1 flex-col gap-5 overflow-y-auto">
          {work.length > 0 ? <ul className="flex flex-col gap-0.5">{renderItems(work)}</ul> : null}
          {admin.length > 0 ? (
            <div>
              <p className="px-3 pb-1 text-[12px] text-white/50">{t('nav.administration')}</p>
              <ul className="flex flex-col gap-0.5">{renderItems(admin)}</ul>
            </div>
          ) : null}
        </nav>
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4">
          <Menu>
            <MenuTrigger asChild>
              <button type="button" className="flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left hover:bg-white/10">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-semibold text-white" aria-hidden>
                  {(displayName ?? '?').slice(0, 1).toLocaleUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-white">{displayName}</span>
                  <span className="block truncate text-[13px] text-white/60">{isPlatformAdmin || organization?.visiting ? t('nav.platformAdmin') : role !== undefined ? t(`roles.${RoleKeys[role]}.name`) : organization?.code}</span>
                </span>
                <ChevronsUpDown className="size-4 text-white/60" aria-hidden />
              </button>
            </MenuTrigger>
            <MenuContent side="top" align="start" className="min-w-52">
              {organization && !organization.visiting ? (
                <MenuItem onSelect={() => navigate('/organizations', { state: { switching: true } })}>
                  <ArrowLeftRight />{t('nav.switchOrganization')}
                </MenuItem>
              ) : null}
              <MenuItem onSelect={() => navigate('/account')}><UserRound />{t('nav.account')}</MenuItem>
              <MenuItem danger onSelect={signOut}><LogOut />{t('nav.signOut')}</MenuItem>
            </MenuContent>
          </Menu>
          <div className="flex items-center justify-between gap-2 px-3">
            <ThemeSwitch tone="rail" />
            <LanguageSwitch tone="rail" />
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <VisitBanner />
        <Outlet />
      </main>
    </div>
  );
}
