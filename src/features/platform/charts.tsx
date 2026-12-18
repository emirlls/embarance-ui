import { useTranslation } from 'react-i18next';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { PeriodDays, type Period } from './period';

/** A count with what changed in the period under it. */
export function StatTile({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <div role="group" aria-label={label} className="rounded-panel border border-line bg-surface px-4 py-3">
      <p className="text-ink-soft">{label}</p>
      <p className="mt-0.5 text-[26px] font-semibold tabular-nums leading-tight">{formatNumber(value)}</p>
      {detail ? <p className="mt-0.5 text-[13px] text-ink-faint">{detail}</p> : null}
    </div>
  );
}

/** The period choice shared by the overview and analytics. */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t('platform.period')} className="inline-flex rounded-control border border-line bg-surface p-0.5">
      {PeriodDays.map((days) => (
        <button
          key={days}
          type="button"
          role="radio"
          aria-checked={value === days}
          onClick={() => onChange(days)}
          className={cn('rounded-[6px] px-3 py-1.5 text-[13px] text-ink-soft hover:text-ink', value === days && 'bg-petrol text-on-petrol hover:text-on-petrol')}
        >
          {t('platform.days', { count: days })}
        </button>
      ))}
    </div>
  );
}

/** One column per day; the height is the day's count against the busiest day. */
export function DailyColumns({ days, label }: { days: { date: string; count: number }[]; label: (count: number) => string }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  return (
    <figure>
      <div role="img" aria-label={t('platform.uploadsSummary', { count: total, days: days.length })} className="flex h-40 items-end gap-[2px]">
        {days.map((day) => (
          <div key={day.date} className="group relative flex h-full flex-1 items-end" title={`${formatDate(day.date)}: ${label(day.count)}`}>
            <div
              className={cn('w-full rounded-t-[3px]', day.count > 0 ? 'bg-petrol' : 'bg-line')}
              style={{ height: day.count > 0 ? `${Math.max(4, (day.count / max) * 100)}%` : '2px' }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-[12px] text-ink-faint">
        <span>{formatDate(days[0]?.date)}</span>
        <span>{formatDate(days.at(-1)?.date)}</span>
      </figcaption>
    </figure>
  );
}

/** Horizontal bars, longest first, each with its name and count. */
export function BarList({ items, label }: { items: { key: string; name: string; count: number }[]; label: (count: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item.key} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-3">
          <span className="truncate" title={item.name}>{item.name}</span>
          <span role="img" aria-label={`${item.name}: ${label(item.count)}`} className="h-2.5 rounded-full bg-paper">
            <span className="block h-full rounded-full bg-petrol" style={{ width: `${(item.count / max) * 100}%` }} />
          </span>
          <span className="tabular-nums text-ink-soft">{formatNumber(item.count)}</span>
        </li>
      ))}
    </ul>
  );
}
