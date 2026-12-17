/** `<input type="date">` value from an API date, and back (midnight UTC, the API stores dates as UTC). */
export const toDateInput = (value: string | null | undefined) => (value ? value.slice(0, 10) : '');
export const fromDateInput = (value: string) => (value ? `${value}T00:00:00Z` : null);

/** `<input type="datetime-local">` value in the browser's time zone, and back to an ISO instant. */
export const toDateTimeInput = (value: string | null | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};
export const fromDateTimeInput = (value: string) => (value ? new Date(value).toISOString() : null);
