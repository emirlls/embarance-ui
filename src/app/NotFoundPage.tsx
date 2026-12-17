import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/states';

/** An address that leads nowhere: say so, and offer the way back. */
export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={Compass}
      className="py-24"
      title={t('notFound.title')}
      description={t('notFound.detail')}
      action={<Button asChild><Link to="/">{t('notFound.home')}</Link></Button>}
    />
  );
}
