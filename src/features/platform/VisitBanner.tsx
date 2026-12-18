import { Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { Button } from '@/shared/ui/button';
import { useVisitOrganization } from './useVisitOrganization';

/** Stays above every screen while the platform admin looks into an organization, with the way back. */
export function VisitBanner() {
  const { t } = useTranslation();
  const organization = useSessionStore((s) => s.organization);
  const { leave } = useVisitOrganization();
  if (!organization?.visiting) return null;

  return (
    <div role="status" className="mb-5 flex flex-wrap items-center gap-3 rounded-panel border border-marker bg-marker-soft px-4 py-2.5 text-ink">
      <Eye className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        {t('platform.visit.banner', { name: organization.code })} <span className="text-ink-soft">{t('platform.visit.readOnly')}</span>
      </p>
      <Button size="sm" variant="secondary" onClick={leave}>{t('platform.visit.leave')}</Button>
    </div>
  );
}
