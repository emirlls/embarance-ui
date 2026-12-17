import { AlertTriangle, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * The product's idea in one picture: a page of an accident report with two values marked as read, and the panel
 * that shows each value with where it was read. The page stays paper-white in both themes, like a real document.
 */
export function EvidenceSpecimen() {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto w-full max-w-[520px]" aria-label={t('welcome.specimen.label')} role="img">
      <div className="welcome-paper relative rounded-[6px] border border-line bg-white p-6 text-[13px] leading-[1.9] text-[#2a3a42] sm:p-7">
        <div className="mb-3 flex items-center justify-between text-[12px] text-[#6c7c84]">
          <span>{t('welcome.specimen.documentTitle')}</span>
          <span>{t('welcome.specimen.pageLabel')}</span>
        </div>
        <p>
          {t('welcome.specimen.line1')}{' '}
          <mark className="welcome-marker" style={{ animationDelay: '350ms' }}>34 ABC 123</mark>{' '}
          {t('welcome.specimen.line2')}
        </p>
        <p className="mt-1">
          {t('welcome.specimen.line3')}{' '}
          <mark className="welcome-marker" style={{ animationDelay: '900ms' }}>12.03.2026</mark>
        </p>
        <div className="mt-3 space-y-2" aria-hidden>
          <div className="h-2 w-11/12 rounded-full bg-[#e7ebea]" />
          <div className="h-2 w-9/12 rounded-full bg-[#e7ebea]" />
          <div className="h-2 w-10/12 rounded-full bg-[#e7ebea]" />
        </div>
      </div>

      <div className="welcome-panel relative -mt-10 ml-auto w-[88%] rounded-panel border border-line bg-surface p-4 sm:-mt-14 sm:w-[78%]">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[13px]">
          <dt className="text-ink-soft">{t('fieldKeys.PlateNumber')}</dt>
          <dd>
            <span className="font-medium">34 ABC 123</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-faint">
              <FileText className="size-3" aria-hidden />{t('welcome.specimen.source1')}
            </span>
          </dd>
          <dt className="text-ink-soft">{t('fieldKeys.IncidentDate')}</dt>
          <dd>
            <span className="font-medium">{t('welcome.specimen.date')}</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-faint">
              <FileText className="size-3" aria-hidden />{t('welcome.specimen.source1')}
            </span>
          </dd>
        </dl>
        <p className="mt-3 flex items-start gap-2 rounded-control bg-caution-soft px-2.5 py-2 text-[12px] text-caution">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t('welcome.specimen.finding')}
        </p>
      </div>
    </div>
  );
}
