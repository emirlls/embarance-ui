import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { toApiError } from '@/shared/api/errors';
import { Button } from '@/shared/ui/button';
import { Field, Input } from '@/shared/ui/field';
import { AuthLayout } from './AuthLayout';
import { sendPasswordResetLink } from './passwordResetApi';

const schema = z.object({
  email: z.string().trim().min(1, 'validation.required').email('register.errors.email').max(256, 'validation.tooLong'),
});

type FormValues = z.infer<typeof schema>;

/** Asks for the address of the account and sends a link to choose a new password, or says why it sent none. */
export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setErrorKey(null);
    try {
      await sendPasswordResetLink(email);
      setSentTo(email);
    } catch (error) {
      const { status, code } = toApiError(error);
      if (code === 'Embarance:Account:EmailNotRegistered') {
        setError('email', { message: 'forgotPassword.errors.notRegistered' }, { shouldFocus: true });
      } else if (code === 'Embarance:Account:ResetLinkRecentlySent') {
        setErrorKey('forgotPassword.errors.recentlySent');
      } else {
        setErrorKey(status === 429 ? 'forgotPassword.errors.tooManyAttempts' : 'login.errors.unexpected');
      }
    }
  });

  return (
    <AuthLayout>
      {sentTo ? (
        <div role="status">
          <MailCheck className="size-8 text-petrol" aria-hidden />
          <h1 className="mt-4 text-[22px]">{t('forgotPassword.sentTitle')}</h1>
          <p className="mt-2 text-ink-soft">{t('forgotPassword.sent', { email: sentTo })}</p>
          <p className="mt-2 text-[13px] text-ink-faint">{t('forgotPassword.sentHint')}</p>
        </div>
      ) : (
        <>
          <h1 className="text-[22px]">{t('forgotPassword.title')}</h1>
          <p className="mt-1 text-ink-soft">{t('forgotPassword.subtitle')}</p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <Field label={t('forgotPassword.email')} htmlFor="email" error={formState.errors.email?.message && t(formState.errors.email.message)}>
              <Input id="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} aria-invalid={!!formState.errors.email} {...register('email')} />
            </Field>
            {errorKey ? <p role="alert" className="rounded-control bg-risk-soft px-3 py-2 text-risk">{t(errorKey)}</p> : null}
            <Button type="submit" loading={formState.isSubmitting} className="mt-2">{t('forgotPassword.submit')}</Button>
          </form>
        </>
      )}
      <p className="mt-6 text-ink-soft">
        <Link to="/login" className="font-medium text-petrol hover:underline">{t('forgotPassword.backToLogin')}</Link>
      </p>
    </AuthLayout>
  );
}
