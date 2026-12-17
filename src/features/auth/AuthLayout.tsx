import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Brand } from '@/shared/ui/brand';
import { Preferences } from '@/shared/ui/preferences';

/** Sign-in and sign-up: the product's promise on the left, the form on the right. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-rail p-10 text-white lg:flex">
        <Link to="/welcome" className="relative w-fit"><Brand inverted /></Link>
        <div className="relative max-w-[40ch]">
          <p className="text-[26px] font-semibold leading-snug">{t('login.pitch')}</p>
          <p className="mt-4 text-white/70">{t('login.pitchDetail')}</p>
          <figure className="mt-8 rounded-panel border border-white/15 bg-white/5 p-4 text-[13px]">
            <figcaption className="text-white/60">{t('welcome.specimen.caption')}</figcaption>
            <p className="mt-2 leading-relaxed text-white/85">
              {t('welcome.specimen.before')} <mark className="rounded-[3px] bg-marker px-1 text-on-marker">34 ABC 123</mark> {t('welcome.specimen.after')}
            </p>
          </figure>
        </div>
        <span className="relative text-[13px] text-white/50">{t('login.footer')}</span>
      </aside>
      <main className="flex flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/welcome" className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden />
            {t('auth.backToWelcome')}
          </Link>
          <Preferences />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">{children}</div>
      </main>
    </div>
  );
}
