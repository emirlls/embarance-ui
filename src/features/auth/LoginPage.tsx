import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { LanguageSwitch } from '@/app/layouts/LanguageSwitch';
import { useSignIn } from './session';

const schema = z.object({
  tenant: z.string().max(64),
  userName: z.string().trim().min(1),
  password: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

/** Why sign-in failed, in words the person can act on. */
const signInErrorKey = (error: unknown) => {
  if (!axios.isAxiosError(error) || !error.response) return 'login.errors.network';
  const status = error.response.status;
  if (status === 404) return 'login.errors.tenantNotFound';
  if (status === 429) return 'login.errors.tooManyAttempts';
  if (status === 400) return 'login.errors.invalidCredentials';
  return 'login.errors.unexpected';
};

export function LoginPage() {
  const { t } = useTranslation();
  const signIn = useSignIn();
  const navigate = useNavigate();
  const location = useLocation();
  const signedIn = useSessionStore((s) => s.session !== null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { tenant: localStorage.getItem('embarance.lastTenant') ?? '', userName: '', password: '' },
  });

  if (signedIn) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async (values) => {
    setErrorKey(null);
    try {
      await signIn(values);
      localStorage.setItem('embarance.lastTenant', values.tenant.trim());
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (error) {
      setErrorKey(signInErrorKey(error));
    }
  });

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-petrol-dark p-10 text-white lg:flex">
        <span className="text-lg font-semibold tracking-tight">Embarance</span>
        <div className="max-w-[40ch]">
          <p className="text-[26px] font-semibold leading-snug">{t('login.pitch')}</p>
          <p className="mt-4 text-white/70">{t('login.pitchDetail')}</p>
        </div>
        <span className="text-white/50 text-[13px]">{t('login.footer')}</span>
      </aside>
      <main className="flex flex-col p-6">
        <div className="flex justify-end"><LanguageSwitch /></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <h1 className="text-[22px]">{t('login.title')}</h1>
          <p className="mt-1 text-ink-soft">{t('login.subtitle')}</p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <Field label={t('login.tenant')} htmlFor="tenant" hint={t('login.tenantHint')}>
              <Input id="tenant" autoComplete="organization" {...register('tenant')} />
            </Field>
            <Field label={t('login.userName')} htmlFor="userName" error={formState.errors.userName && t('validation.required')}>
              <Input id="userName" autoComplete="username" aria-invalid={!!formState.errors.userName} {...register('userName')} />
            </Field>
            <Field label={t('login.password')} htmlFor="password" error={formState.errors.password && t('validation.required')}>
              <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!formState.errors.password} {...register('password')} />
            </Field>
            {errorKey ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{t(errorKey)}</p> : null}
            <Button type="submit" loading={formState.isSubmitting} className="mt-2">{t('login.submit')}</Button>
          </form>
        </div>
      </main>
    </div>
  );
}
