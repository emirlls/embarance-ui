import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { AuthLayout } from './AuthLayout';
import { useSignIn } from './session';
import { getSignUpStatus, signUpStatusKey } from './signUpApi';

const schema = z.object({
  userName: z.string().trim().min(1),
  password: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

/** Why sign-in failed, in words the person can act on. */
const signInErrorKey = (error: unknown) => {
  if (!axios.isAxiosError(error) || !error.response) return 'login.errors.network';
  const status = error.response.status;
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
  const signUpOpen = useQuery({ queryKey: signUpStatusKey, queryFn: getSignUpStatus }).data?.isEnabled === true;
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { userName: '', password: '' },
  });

  // A page that sent the person here (a changed password) leaves a line to show above the form.
  const notice = (location.state as { notice?: string } | null)?.notice;

  if (signedIn) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async (values) => {
    setErrorKey(null);
    try {
      await signIn(values);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (error) {
      setErrorKey(signInErrorKey(error));
    }
  });

  return (
    <AuthLayout>
      <h1 className="text-[22px]">{t('login.title')}</h1>
      <p className="mt-1 text-ink-soft">{t('login.subtitle')}</p>
      {notice ? <p role="status" className="mt-4 rounded-control bg-petrol-soft px-3 py-2 text-ink">{t(notice)}</p> : null}
      <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Field label={t('login.userName')} htmlFor="userName" error={formState.errors.userName && t('validation.required')}>
          <Input id="userName" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-invalid={!!formState.errors.userName} {...register('userName')} />
        </Field>
        <Field label={t('login.password')} htmlFor="password" error={formState.errors.password && t('validation.required')}>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!formState.errors.password} {...register('password')} />
        </Field>
        <Link to="/forgot-password" className="-mt-2 w-fit text-[13px] font-medium text-petrol hover:underline">{t('login.forgotPassword')}</Link>
        {errorKey ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{t(errorKey)}</p> : null}
        <Button type="submit" loading={formState.isSubmitting} className="mt-2">{t('login.submit')}</Button>
      </form>
      {signUpOpen ? (
        <p className="mt-6 text-ink-soft">
          {t('login.noAccount')} <Link to="/register" className="font-medium text-petrol hover:underline">{t('login.openOrganization')}</Link>
        </p>
      ) : null}
    </AuthLayout>
  );
}
