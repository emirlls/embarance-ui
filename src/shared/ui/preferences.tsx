import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages, type Language } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { setThemePreference, useThemePreference, watchSystemTheme, type ThemePreference } from '@/shared/theme/theme';
import { Tooltip } from './tooltip';

/** "rail" sits on the dark navigation rail, which stays dark in both themes. */
type Tone = 'default' | 'rail';
const group: Record<Tone, string> = {
  default: 'inline-flex items-center rounded-control border border-line bg-surface p-0.5',
  rail: 'inline-flex items-center rounded-control border border-white/15 bg-white/5 p-0.5',
};
const option: Record<Tone, string> = {
  default: 'inline-flex h-7 items-center justify-center rounded-[4px] text-ink-soft transition-colors hover:text-ink aria-pressed:bg-petrol aria-pressed:text-on-petrol',
  rail: 'inline-flex h-7 items-center justify-center rounded-[4px] text-white/70 transition-colors hover:text-white aria-pressed:bg-white/15 aria-pressed:text-white',
};

const themeOptions: { value: ThemePreference; icon: typeof Sun; label: string }[] = [
  { value: 'light', icon: Sun, label: 'preferences.themeLight' },
  { value: 'dark', icon: Moon, label: 'preferences.themeDark' },
  { value: 'system', icon: Monitor, label: 'preferences.themeSystem' },
];

export function ThemeSwitch({ className, tone = 'default' }: { className?: string; tone?: Tone }) {
  const { t } = useTranslation();
  const theme = useThemePreference();
  useEffect(() => watchSystemTheme(), []);

  return (
    <div role="group" aria-label={t('preferences.theme')} className={cn(group[tone], className)}>
      {themeOptions.map(({ value, icon: Icon, label }) => (
        <Tooltip key={value} content={t(label)}>
          <button
            type="button"
            aria-label={t(label)}
            aria-pressed={theme === value}
            onClick={() => setThemePreference(value)}
            className={cn(option[tone], 'w-7')}
          >
            <Icon className="size-3.5" aria-hidden />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

const languageNames: Record<Language, string> = { tr: 'Türkçe', en: 'English' };

export function LanguageSwitch({ className, tone = 'default' }: { className?: string; tone?: Tone }) {
  const { i18n, t } = useTranslation();
  return (
    <div role="group" aria-label={t('common.language')} className={cn(group[tone], className)}>
      {Languages.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-label={languageNames[language]}
          aria-pressed={i18n.language === language}
          onClick={() => void i18n.changeLanguage(language)}
          className={cn(option[tone], 'px-2 text-xs font-medium')}
        >
          {language.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** Theme and language together, for headers outside the console. */
export function Preferences({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <ThemeSwitch />
      <LanguageSwitch />
    </div>
  );
}
