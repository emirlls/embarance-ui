import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { toApiError } from '@/shared/api/errors';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { Skeleton } from '@/shared/ui/states';
import { AuthLayout } from './AuthLayout';
import { resetPassword, verifyPasswordResetLink } from './passwordResetApi';

const schema = z
  .object({
    password: z.string().min(1, 'validation.required').max(128, 'validation.tooLong'),
    repeatPassword: z.string().min(1, 'validation.required'),
  })
  .refine((v) => v.password === v.repeatPassword, { path: ['repeatPassword'], message: 'register.errors.passwordsDiffer' });

type FormValues = z.infer<typeof schema>;

/** Where the link in the reset mail leads: checks the link, then lets the person choose a new password. */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const userId = params.get('userId') ?? '';
  const resetToken = params.get('resetToken') ?? '';
  const complete = userId !== '' && resetToken !== '';
  const link = useQuery({
    queryKey: ['password-reset-link', userId, resetToken],
    queryFn: () => verifyPasswordResetLink(userId, resetToken),
    enabled: complete,
    staleTime: Infinity,
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', repeatPassword: '' },
  });
  const error = (key?: string) => (key ? t(key) : undefined);

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null);
    try {
      await resetPassword({ userId, resetToken, password });
      navigate('/login', { replace: true, state: { notice: 'resetPassword.done' } });
    } catch (failure) {
      setServerError(toApiError(failure).message ?? t('login.errors.unexpected'));
    }
  });

  const invalid = !complete || link.data === false || link.isError;

  return (
    <AuthLayout>
      {complete && link.isPending ? (
        <Skeleton className="h-40" />
      ) : invalid ? (
        <div role="alert">
          <h1 className="text-[22px]">{t('resetPassword.invalidTitle')}</h1>
          <p className="mt-2 text-ink-soft">{t('resetPassword.invalid')}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/forgot-password">{t('resetPassword.requestNew')}</Link>
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-[22px]">{t('resetPassword.title')}</h1>
          <p className="mt-1 text-ink-soft">{t('resetPassword.subtitle')}</p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <Field label={t('resetPassword.password')} htmlFor="password" hint={t('register.passwordHint')} error={error(formState.errors.password?.message)}>
              <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.password} {...register('password')} />
            </Field>
            <Field label={t('resetPassword.repeatPassword')} htmlFor="repeatPassword" error={error(formState.errors.repeatPassword?.message)}>
              <Input id="repeatPassword" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.repeatPassword} {...register('repeatPassword')} />
            </Field>
            {serverError ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{serverError}</p> : null}
            <Button type="submit" loading={formState.isSubmitting} className="mt-2">{t('resetPassword.submit')}</Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
