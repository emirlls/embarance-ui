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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}(T00:00:00(\.0+)?(Z|[+-]00:00)?)?$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** A value read from a document: dates are shown in the user's language, everything else as read. */
export const formatValue = (value: string | null | undefined) => {
  if (value == null || value === '') return '—';
  if (DATE_ONLY.test(value)) {
    // A calendar date is stored as midnight UTC; show that day wherever the user is.
    return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value.slice(0, 10)));
  }
  if (INSTANT.test(value)) return formatDateTime(value);
  return value;
};
