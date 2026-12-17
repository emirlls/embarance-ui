import { useQuery } from '@tanstack/react-query';
import { Building2, Check, LogOut, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { isOrganizationCode, toOrganizationCode } from '@/features/auth/organizationCode';
import { useSignOut } from '@/features/auth/session';
import { getSignUpStatus, signUpStatusKey } from '@/features/auth/signUpApi';
import { toApiError } from '@/shared/api/errors';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { RoleKeys } from '@/shared/domain/roles';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { EmptyState, ErrorState, Skeleton } from '@/shared/ui/states';
import { getMyOrganizations, myOrganizationsKey, openOrganization, type MyOrganization } from './organizationsApi';
import { useSelectOrganization } from './useSelectOrganization';

interface PageState {
  /** Where the account was headed before it had to pick an organization. */
  from?: string;
  /** Came from the switcher: show the list even when there is one organization. */
  switching?: boolean;
}

function OpenOrganizationForm({ onOpened }: { onOpened: (organization: MyOrganization) => void }) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isOrganizationCode(code)) {
      setError(t('register.errors.codeRules'));
      return;
    }
    setError(null);
    setPending(true);
    try {
      onOpened(await openOrganization(code));
    } catch (failure) {
      const apiError = toApiError(failure);
      setError(apiError.message ?? t('register.errors.unexpected'));
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)} noValidate>
      <Field label={t('register.organizationCode')} htmlFor="organizationCode" hint={t('organizations.codeHint')} error={error ?? undefined}>
        <Input
          id="organizationCode"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          value={code}
          onChange={(e) => setCode(toOrganizationCode(e.target.value))}
        />
      </Field>
      <Button type="submit" loading={pending}>{t('register.submit')}</Button>
    </form>
  );
}

/** After signing in: the organizations the account belongs to, to work in one of them, or to open one. */
export function OrganizationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as PageState;
  const select = useSelectOrganization();
  const signOut = useSignOut();
  const current = useSessionStore((s) => s.organization);
  const lastId = useSessionStore((s) => s.lastOrganizationId);
  const organizations = useQuery({ queryKey: myOrganizationsKey, queryFn: getMyOrganizations });
  const signUpOpen = useQuery({ queryKey: signUpStatusKey, queryFn: getSignUpStatus }).data?.isEnabled === true;
  const [opening, setOpening] = useState(false);

  const enter = (organization: MyOrganization) => {
    select({ id: organization.id, code: organization.code });
    navigate(state.from ?? '/', { replace: true });
  };

  const only = organizations.data?.length === 1 && !state.switching ? organizations.data[0] : undefined;
  useEffect(() => {
    if (only) enter(only);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the list arrives
  }, [only]);

  const signOutLink = (
    <button type="button" onClick={signOut} className="mt-6 inline-flex items-center gap-1.5 text-ink-soft hover:text-ink">
      <LogOut className="size-4" aria-hidden />{t('nav.signOut')}
    </button>
  );

  if (organizations.isPending || only) return <AuthLayout><Skeleton className="h-48" /></AuthLayout>;
  if (organizations.isError) return <AuthLayout><ErrorState error={organizations.error} onRetry={() => void organizations.refetch()} /></AuthLayout>;

  if (organizations.data.length === 0) {
    return (
      <AuthLayout>
        <EmptyState
          icon={Building2}
          title={t('organizations.none')}
          description={signUpOpen ? t('organizations.noneOpen') : t('organizations.noneAsk')}
          className="px-0"
        />
        {signUpOpen ? <OpenOrganizationForm onOpened={enter} /> : null}
        <div>{signOutLink}</div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1 className="text-[22px]">{t('organizations.title')}</h1>
      <p className="mt-1 text-ink-soft">{t('organizations.subtitle')}</p>
      <ul className="mt-6 flex flex-col gap-2">
        {organizations.data.map((organization) => {
          const isCurrent = organization.id === current?.id;
          return (
            <li key={organization.id}>
              <button
                type="button"
                onClick={() => enter(organization)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-panel border border-line bg-surface px-4 py-3 text-left hover:border-petrol focus-visible:border-petrol',
                  isCurrent && 'border-petrol',
                )}
              >
                <Building2 className="size-5 shrink-0 text-ink-soft" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{organization.code}</span>
                  <span className="block text-[13px] text-ink-soft">{t(`roles.${RoleKeys[organization.role]}.name`)}</span>
                </span>
                {isCurrent ? <Badge tone="ok"><Check className="size-3" aria-hidden />{t('organizations.current')}</Badge>
                  : organization.id === lastId ? <Badge>{t('organizations.last')}</Badge> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {signUpOpen ? (
        <div className="mt-6 border-t border-line pt-5">
          {opening ? <OpenOrganizationForm onOpened={enter} /> : (
            <Button variant="secondary" onClick={() => setOpening(true)}><Plus />{t('organizations.open')}</Button>
          )}
        </div>
      ) : null}
      <div>{signOutLink}</div>
    </AuthLayout>
  );
}
