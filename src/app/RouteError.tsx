import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';
import { Button } from '@/shared/ui/button';

/** Replaces a screen that failed to render; the details go to the console, not to the user. */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <AlertTriangle className="size-6 text-risk" aria-hidden />
      <p className="font-medium">{t('errors.screenFailed')}</p>
      <p className="max-w-[60ch] text-ink-soft">{t('errors.screenFailedDetail')}</p>
      <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
        {t('errors.reload')}
      </Button>
    </div>
  );
}
