import { useTranslation } from 'react-i18next';
import { Languages } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';

export function LanguageSwitch({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();
  return (
    <div role="group" aria-label={t('common.language')} className={cn('inline-flex rounded-control border border-line bg-surface p-0.5', className)}>
      {Languages.map((language) => (
        <button
          key={language}
          type="button"
          aria-pressed={i18n.language === language}
          onClick={() => void i18n.changeLanguage(language)}
          className="rounded-[4px] px-2 py-0.5 text-xs font-medium uppercase text-ink-soft aria-pressed:bg-petrol aria-pressed:text-white"
        >
          {language}
        </button>
      ))}
    </div>
  );
}
