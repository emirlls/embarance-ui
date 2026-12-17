import { cn } from '@/shared/lib/cn';

/** The word mark: a highlighted stroke under the name, the product's one visual idea. */
export function Brand({ inverted, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight', inverted ? 'text-white' : 'text-ink', className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="7" y="9.5" width="10" height="3.5" rx="1" className="fill-marker" />
        <path d="M7 7h7M7 16h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      Embarance
    </span>
  );
}
