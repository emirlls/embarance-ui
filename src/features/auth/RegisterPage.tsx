import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { toApiError } from '@/shared/api/errors';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { useSelectOrganization } from '@/features/organizations/useSelectOrganization';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { EmptyState, Skeleton } from '@/shared/ui/states';
import { AuthLayout } from './AuthLayout';
import { isOrganizationCode, toOrganizationCode } from './organizationCode';
import { useSignIn } from './session';
import { getSignUpStatus, signUp, signUpStatusKey } from './signUpApi';

/** The rules the API enforces for user names. */
const UserNamePattern = /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;

const schema = z
  .object({
    organizationCode: z.string().refine(isOrganizationCode, 'register.errors.codeRules'),
    userName: z.string().trim().regex(UserNamePattern, 'register.errors.userNameRules').min(3, 'register.errors.userNameRules').max(64, 'validation.tooLong'),
    emailAddress: z.string().trim().min(1, 'validation.required').email('register.errors.email').max(256, 'validation.tooLong'),
    password: z.string().min(1, 'validation.required').max(128, 'validation.tooLong'),
    repeatPassword: z.string().min(1, 'validation.required'),
  })
  .refine((v) => v.password === v.repeatPassword, { path: ['repeatPassword'], message: 'register.errors.passwordsDiffer' });

type FormValues = z.infer<typeof schema>;

/** Which field a conflict belongs to: the code, the user name or the e-mail address another account has. */
const ConflictFields: Record<string, keyof FormValues> = {
  'Embarance:SignUp:OrganizationCodeTaken': 'organizationCode',
  'Embarance:Account:UserNameTaken': 'userName',
  'Embarance:Account:EmailTaken': 'emailAddress',
};

/** A visitor opens their account and their organization, and lands in it as its administrator. */
export function RegisterPage() {
  const { t } = useTranslation();
  const signIn = useSignIn();
  const select = useSelectOrganization();
  const navigate = useNavigate();
  const signedIn = useSessionStore((s) => s.session !== null);
  const status = useQuery({ queryKey: signUpStatusKey, queryFn: getSignUpStatus });
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError, setValue } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { organizationCode: '', userName: '', emailAddress: '', password: '', repeatPassword: '' },
  });

  if (signedIn) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async ({ organizationCode, userName, emailAddress, password }) => {
    setFormError(null);
    let organization;
    try {
      organization = await signUp({ organizationCode, userName: userName.trim(), emailAddress: emailAddress.trim(), password });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 409) {
        setError(ConflictFields[apiError.code ?? ''] ?? 'organizationCode', { message: apiError.message ?? t('register.errors.codeTaken') });
      } else if (apiError.status === 429) {
        setFormError(t('register.errors.tooMany'));
      } else if (apiError.status === 403) {
        setFormError(t('register.closedDetail'));
      } else {
        setFormError(apiError.message ?? t('register.errors.unexpected'));
      }
      return;
    }
    try {
      await signIn({ userName: organization.userName, password });
      select({ id: organization.organizationId, code: organization.organizationCode });
      navigate('/', { replace: true });
    } catch {
      // The organization exists; only the automatic sign-in failed.
      navigate('/login', { replace: true });
    }
  });

  const error = (message?: string) => (message ? t(message, { defaultValue: message }) : undefined);
  const codeField = register('organizationCode');

  return (
    <AuthLayout>
      {status.isPending ? (
        <Skeleton className="h-64" />
      ) : status.data?.isEnabled === false ? (
        <EmptyState
          icon={Building2}
          title={t('register.closed')}
          description={t('register.closedDetail')}
          action={<Button asChild variant="secondary"><Link to="/login">{t('login.title')}</Link></Button>}
        />
      ) : (
        <>
          <h1 className="text-[22px]">{t('register.title')}</h1>
          <p className="mt-1 text-ink-soft">{t('register.subtitle')}</p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <Field label={t('register.organizationCode')} htmlFor="organizationCode" hint={t('register.organizationCodeHint')}
              error={error(formState.errors.organizationCode?.message)}>
              <Input
                id="organizationCode"
                autoComplete="organization"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={!!formState.errors.organizationCode}
                {...codeField}
                onChange={(e) => {
                  setValue('organizationCode', toOrganizationCode(e.target.value), { shouldValidate: formState.isSubmitted });
                }}
              />
            </Field>
            <Field label={t('register.userName')} htmlFor="userName" hint={t('register.userNameHint')} error={error(formState.errors.userName?.message)}>
              <Input id="userName" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-invalid={!!formState.errors.userName} {...register('userName')} />
            </Field>
            <Field label={t('register.email')} htmlFor="emailAddress" error={error(formState.errors.emailAddress?.message)}>
              <Input id="emailAddress" type="email" autoComplete="email" aria-invalid={!!formState.errors.emailAddress} {...register('emailAddress')} />
            </Field>
            <Field label={t('login.password')} htmlFor="password" hint={t('register.passwordHint')} error={error(formState.errors.password?.message)}>
              <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.password} {...register('password')} />
            </Field>
            <Field label={t('register.repeatPassword')} htmlFor="repeatPassword" error={error(formState.errors.repeatPassword?.message)}>
              <Input id="repeatPassword" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.repeatPassword} {...register('repeatPassword')} />
            </Field>
            {formError ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{formError}</p> : null}
            <Button type="submit" loading={formState.isSubmitting} className="mt-2">{t('register.submit')}</Button>
          </form>
          <p className="mt-6 text-ink-soft">
            {t('register.haveAccount')} <Link to="/login" className="font-medium text-petrol hover:underline">{t('login.title')}</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
