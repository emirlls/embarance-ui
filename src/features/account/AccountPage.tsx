import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { appConfigKey } from '@/features/auth/appConfig';
import { toApiError } from '@/shared/api/errors';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { PageHeader, Panel, PanelHeader } from '@/shared/ui/panel';
import { ErrorState, Skeleton } from '@/shared/ui/states';
import { changePassword, getProfile, profileKey, updateProfile, type Profile } from './accountApi';

const profileSchema = z.object({
  name: z.string().trim().max(64, 'validation.tooLong'),
  surname: z.string().trim().max(64, 'validation.tooLong'),
  email: z.string().trim().min(1, 'validation.required').email('register.errors.email').max(256, 'validation.tooLong'),
  phoneNumber: z.string().trim().max(16, 'validation.tooLong'),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.required'),
    newPassword: z.string().min(1, 'validation.required').max(128, 'validation.tooLong'),
    repeatPassword: z.string().min(1, 'validation.required'),
  })
  .refine((v) => v.newPassword === v.repeatPassword, { path: ['repeatPassword'], message: 'register.errors.passwordsDiffer' });
type PasswordValues = z.infer<typeof passwordSchema>;

function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const toValues = (p: Profile): ProfileValues => ({ name: p.name ?? '', surname: p.surname ?? '', email: p.email, phoneNumber: p.phoneNumber ?? '' });
  const { register, handleSubmit, formState, reset } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: toValues(profile) });
  useEffect(() => reset(toValues(profile)), [profile, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await updateProfile({
        userName: profile.userName,
        email: values.email,
        name: values.name || null,
        surname: values.surname || null,
        phoneNumber: values.phoneNumber || null,
        concurrencyStamp: profile.concurrencyStamp,
      });
      queryClient.setQueryData(profileKey, saved);
      void queryClient.invalidateQueries({ queryKey: appConfigKey });
      toast.success(t('account.profileSaved'));
    } catch (error) {
      setFormError(toApiError(error).message ?? t('errors.saveFailed'));
    }
  });
  const error = (message?: string) => (message ? t(message) : undefined);

  return (
    <Panel>
      <PanelHeader title={t('account.profile')} />
      <form className="grid gap-4 p-4 sm:grid-cols-2" onSubmit={onSubmit} noValidate>
        <Field label={t('account.userName')} htmlFor="userName" hint={t('account.userNameHint')}>
          <Input id="userName" value={profile.userName} disabled readOnly />
        </Field>
        <Field label={t('register.email')} htmlFor="email" error={error(formState.errors.email?.message)}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!formState.errors.email} {...register('email')} />
        </Field>
        <Field label={t('account.name')} htmlFor="name" error={error(formState.errors.name?.message)}>
          <Input id="name" autoComplete="given-name" {...register('name')} />
        </Field>
        <Field label={t('account.surname')} htmlFor="surname" error={error(formState.errors.surname?.message)}>
          <Input id="surname" autoComplete="family-name" {...register('surname')} />
        </Field>
        <Field label={t('account.phone')} htmlFor="phoneNumber" error={error(formState.errors.phoneNumber?.message)}>
          <Input id="phoneNumber" type="tel" autoComplete="tel" {...register('phoneNumber')} />
        </Field>
        {formError ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk sm:col-span-2">{formError}</p> : null}
        <div className="sm:col-span-2">
          <Button type="submit" loading={formState.isSubmitting}>{t('account.saveProfile')}</Button>
        </div>
      </form>
    </Panel>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', repeatPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    try {
      await changePassword(currentPassword, newPassword);
      reset();
      toast.success(t('account.passwordChanged'));
    } catch (error) {
      setFormError(toApiError(error).message ?? t('errors.saveFailed'));
    }
  });
  const error = (message?: string) => (message ? t(message) : undefined);

  return (
    <Panel>
      <PanelHeader title={t('account.password')} />
      <form className="flex flex-col gap-4 p-4" onSubmit={onSubmit} noValidate>
        <Field label={t('account.currentPassword')} htmlFor="currentPassword" error={error(formState.errors.currentPassword?.message)}>
          <Input id="currentPassword" type="password" autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field label={t('account.newPassword')} htmlFor="newPassword" hint={t('register.passwordHint')} error={error(formState.errors.newPassword?.message)}>
          <Input id="newPassword" type="password" autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <Field label={t('account.repeatNewPassword')} htmlFor="repeatPassword" error={error(formState.errors.repeatPassword?.message)}>
          <Input id="repeatPassword" type="password" autoComplete="new-password" {...register('repeatPassword')} />
        </Field>
        {formError ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{formError}</p> : null}
        <div>
          <Button type="submit" loading={formState.isSubmitting}>{t('account.changePassword')}</Button>
        </div>
      </form>
    </Panel>
  );
}

/** The signed-in person's own details and password. */
export function AccountPage() {
  const { t } = useTranslation();
  const profile = useQuery({ queryKey: profileKey, queryFn: getProfile });

  return (
    <>
      <PageHeader title={t('account.title')} description={t('account.description')} />
      {profile.isPending ? (
        <Skeleton className="h-64" />
      ) : profile.isError ? (
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ProfileForm profile={profile.data} />
          <PasswordForm />
        </div>
      )}
    </>
  );
}
