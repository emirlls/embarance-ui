import { useQuery } from '@tanstack/react-query';
import { Check, EyeOff, History, Server, UserCheck } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { getSignUpStatus, signUpStatusKey } from '@/features/auth/signUpApi';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { cn } from '@/shared/lib/cn';
import { useThemePreference } from '@/shared/theme/theme';
import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { Preferences } from '@/shared/ui/preferences';
import {
  guideSteps, journeySteps, screenshotOf, showcaseScreens, trustPoints, welcomeSections, type ShowcaseScreen,
} from './content';
import { EvidenceSpecimen } from './EvidenceSpecimen';

const trustIcons: Record<(typeof trustPoints)[number], ComponentType<{ className?: string }>> = {
  local: Server, masked: EyeOff, human: UserCheck, audit: History,
};

/** Whether the page is drawn dark right now, following "system" too. */
const useIsDark = () => {
  const preference = useThemePreference();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const update = () => setDark(document.documentElement.classList.contains('dark'));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [preference]);
  return dark;
};

/** The ways in: open an organization or sign in, or back to the console when signed in. */
function Actions({ className, size = 'lg' }: { className?: string; size?: 'lg' | 'md' }) {
  const { t } = useTranslation();
  const signedIn = useSessionStore((s) => s.session !== null);
  const signUpOpen = useQuery({ queryKey: signUpStatusKey, queryFn: getSignUpStatus, enabled: !signedIn }).data?.isEnabled === true;
  const big = size === 'lg' ? 'h-11 px-5 text-[15px]' : '';

  if (signedIn) {
    return <div className={className}><Button asChild className={big}><Link to="/">{t('welcome.openConsole')}</Link></Button></div>;
  }
  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      {signUpOpen ? <Button asChild className={big}><Link to="/register">{t('login.openOrganization')}</Link></Button> : null}
      <Button asChild variant={signUpOpen ? 'secondary' : 'primary'} className={big}><Link to="/login">{t('login.title')}</Link></Button>
    </div>
  );
}

function Header() {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link to="/welcome" aria-label="Embarance"><Brand /></Link>
        <nav aria-label={t('welcome.nav.label')} className="hidden flex-1 md:block">
          <ul className="flex gap-5 text-[13px] text-ink-soft">
            {welcomeSections.map((id) => (
              <li key={id}><a href={`#${id}`} className="hover:text-ink">{t(`welcome.nav.${id}`)}</a></li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <Preferences className="hidden sm:flex" />
          <Actions size="md" className="hidden lg:flex" />
          <Link to="/login" className="text-[13px] font-medium text-petrol hover:underline lg:hidden">{t('login.title')}</Link>
        </div>
      </div>
    </header>
  );
}

function Section({ id, title, intro, children, className }: { id: string; title: string; intro?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('scroll-mt-20 py-20 sm:py-24', className)}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id={`${id}-title`} className="max-w-[24ch] text-[28px] sm:text-[32px]">{title}</h2>
        {intro ? <p className="mt-3 max-w-[62ch] text-[15px] text-ink-soft">{intro}</p> : null}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function Journey() {
  const { t } = useTranslation();
  return (
    <Section id="journey" title={t('welcome.journey.title')} intro={t('welcome.journey.intro')}>
      <ol className="grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
        {journeySteps.map((step, index) => (
          <li key={step} className="flex flex-col gap-2 bg-surface p-5">
            <span className="grid size-7 place-items-center rounded-full border border-line-strong text-[13px] font-semibold text-petrol" aria-hidden>
              {index + 1}
            </span>
            <h3 className="text-[15px]">{t(`welcome.journey.${step}.title`)}</h3>
            <p className="text-[13px] text-ink-soft">{t(`welcome.journey.${step}.text`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Screens() {
  const { t } = useTranslation();
  const dark = useIsDark();
  const [active, setActive] = useState<ShowcaseScreen>('review');

  return (
    <Section id="screens" title={t('welcome.screens.title')} intro={t('welcome.screens.intro')} className="border-y border-line bg-surface">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
        <div role="group" aria-label={t('welcome.screens.title')} className="flex gap-2 overflow-x-auto lg:flex-col">
          {showcaseScreens.map((screen) => (
            <button
              key={screen}
              type="button"
              aria-pressed={active === screen}
              aria-controls="screen-panel"
              onClick={() => setActive(screen)}
              className={cn(
                'min-w-56 rounded-panel border px-4 py-3 text-left transition-colors lg:min-w-0',
                active === screen ? 'border-petrol bg-petrol-soft' : 'border-line hover:border-line-strong',
              )}
            >
              <span className="block font-medium">{t(`welcome.screens.${screen}.title`)}</span>
              <span className="mt-1 block text-[13px] text-ink-soft">{t(`welcome.screens.${screen}.text`)}</span>
            </button>
          ))}
        </div>
        <figure id="screen-panel" aria-live="polite" className="min-w-0">
          <div className="overflow-hidden rounded-panel border border-line-strong bg-paper">
            <div className="flex items-center gap-1.5 border-b border-line px-3 py-2" aria-hidden>
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
            </div>
            <img
              key={`${active}-${dark}`}
              src={screenshotOf(active, dark)}
              alt={t(`welcome.screens.${active}.alt`)}
              className="block aspect-[16/10] w-full object-cover object-top"
              loading="lazy"
            />
          </div>
          <figcaption className="mt-3 text-[13px] text-ink-faint">{t('welcome.screens.caption')}</figcaption>
        </figure>
      </div>
    </Section>
  );
}

function Trust() {
  const { t } = useTranslation();
  return (
    <Section id="trust" title={t('welcome.trust.title')} intro={t('welcome.trust.intro')}>
      <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {trustPoints.map((point) => {
          const Icon = trustIcons[point];
          return (
            <li key={point} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-petrol" aria-hidden />
              <div>
                <h3 className="text-[15px]">{t(`welcome.trust.${point}.title`)}</h3>
                <p className="mt-1 max-w-[52ch] text-ink-soft">{t(`welcome.trust.${point}.text`)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Guide() {
  const { t } = useTranslation();
  return (
    <Section id="guide" title={t('welcome.guide.title')} intro={t('welcome.guide.intro')} className="border-t border-line bg-surface">
      <ol className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        {guideSteps.map((step, index) => (
          <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-t border-line pt-4">
            <span className="text-[22px] font-semibold leading-none text-petrol" aria-hidden>{index + 1}</span>
            <div>
              <h3 className="text-[15px]">{t(`welcome.guide.${step}.title`)}</h3>
              <p className="mt-1 text-ink-soft">{t(`welcome.guide.${step}.text`)}</p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-faint">
                <Check className="size-3.5 text-ok" aria-hidden />{t(`welcome.guide.${step}.where`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Public introduction to Embarance: what it does, its screens, what to rely on and a short guide. */
export function WelcomePage() {
  const { t } = useTranslation();
  const { hash } = useLocation();
  // The page loads after the address, so a link to a section scrolls once the section exists.
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  useEffect(() => {
    document.title = `Embarance | ${t('welcome.pageTitle')}`;
    return () => { document.title = 'Embarance'; };
  }, [t]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        {t('nav.skipToContent')}
      </a>
      <Header />
      <main id="main">
        <section className="relative isolate">
          <div className="welcome-ruled absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
            <div>
              <h1 className="max-w-[18ch] text-[36px] leading-[1.08] tracking-[-0.02em] sm:text-[48px]">{t('welcome.hero.title')}</h1>
              <p className="mt-6 max-w-[48ch] text-[16px] text-ink-soft">{t('welcome.hero.text')}</p>
              <Actions className="mt-8" />
              <p className="mt-6 max-w-[48ch] text-[13px] text-ink-faint">{t('welcome.hero.note')}</p>
            </div>
            <EvidenceSpecimen />
          </div>
        </section>
        <Journey />
        <Screens />
        <Trust />
        <Guide />
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="text-[28px] sm:text-[32px]">{t('welcome.cta.title')}</h2>
            <p className="mt-3 text-ink-soft">{t('welcome.cta.text')}</p>
            <Actions className="mt-8 justify-center" />
          </div>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-[13px] text-ink-faint sm:px-6">
          <span>© {new Date().getFullYear()} Embarance</span>
          <Preferences className="sm:hidden" />
        </div>
      </footer>
    </div>
  );
}
