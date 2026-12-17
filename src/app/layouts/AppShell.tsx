import {
  BarChart3, Building2, ClipboardCheck, FileStack, LayoutDashboard, ListChecks, LogOut, Menu, ScrollText, ShieldCheck, Users, X,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { useAppConfig, useIsPlatformAdmin } from '@/features/auth/appConfig';
import { useSignOut } from '@/features/auth/session';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Permissions } from '@/shared/domain/permissions';
import { cn } from '@/shared/lib/cn';
import { LanguageSwitch } from './LanguageSwitch';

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
  { to: '/admin/tenants', label: 'nav.tenants', icon: Building2, permission: Permissions.Tenants, platformOnly: true },
  { to: '/admin/users', label: 'nav.users', icon: Users, permission: Permissions.Users },
  { to: '/admin/requirements', label: 'nav.requirements', icon: ShieldCheck, permission: Permissions.Claims.ManageRequirements },
  { to: '/admin/pilot-report', label: 'nav.pilotReport', icon: BarChart3, permission: Permissions.Reports },
  { to: '/admin/audit-log', label: 'nav.auditLog', icon: ScrollText, permission: Permissions.AuditLogs },
];

export function AppShell() {
  const { t } = useTranslation();
  const { data } = useAppConfig();
  const isPlatformAdmin = useIsPlatformAdmin();
  const tenant = useSessionStore((s) => s.session?.tenant);
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);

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
        onClick={() => setOpen(false)}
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
      <header className="flex items-center justify-between border-b border-line bg-petrol-dark px-4 py-3 text-white lg:hidden">
        <span className="font-semibold">Embarance</span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="sidebar" aria-label={t('nav.menu')}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </header>
      <aside
        id="sidebar"
        className={cn(
          'flex-col bg-petrol-dark px-3 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh',
          open ? 'flex' : 'hidden',
        )}
      >
        <div className="hidden px-3 pb-5 lg:block">
          <span className="text-[17px] font-semibold tracking-tight text-white">Embarance</span>
          {tenant ? <p className="truncate text-[13px] text-white/60">{tenant}</p> : null}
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
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 px-3 pt-4">
          <div className="min-w-0">
            <p className="truncate font-medium text-white">{displayName}</p>
            <p className="truncate text-[13px] text-white/60">{isPlatformAdmin ? t('nav.platformAdmin') : user?.roles.join(', ')}</p>
          </div>
          <div className="flex items-center justify-between">
            <LanguageSwitch className="border-white/20 bg-transparent" />
            <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 text-[13px] text-white/75 hover:text-white">
              <LogOut className="size-4" />
              {t('nav.signOut')}
            </button>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
