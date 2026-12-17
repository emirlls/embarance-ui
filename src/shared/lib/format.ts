import i18n from '@/shared/i18n';

const locale = () => (i18n.language === 'en' ? 'en-GB' : 'tr-TR');

export const formatDate = (value: string | null | undefined) =>
  value ? new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(new Date(value)) : '—';

export const formatDateTime = (value: string | null | undefined) =>
  value ? new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';

export const formatNumber = (value: number | null | undefined, digits = 0) =>
  value == null ? '—' : new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(value);

export const formatPercent = (rate: number | null | undefined) =>
  rate == null ? '—' : new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 1 }).format(rate);

export const formatBytes = (bytes: number) => {
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${formatNumber(value, unit === 0 ? 0 : 1)} ${units[unit]}`;
};

/** "2 sa sonra" / "3 gün önce", for SLA and activity. */
export const formatRelative = (value: string, now = Date.now()) => {
  const diff = new Date(value).getTime() - now;
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  const minutes = Math.round(diff / 60_000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 48) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
};
