/**
 * Small date helpers shared by several pages.
 *
 * Two kinds of dates live in this app:
 * - Calendar days (date of joining, birthday, leave start/end). The backend stores
 *   them as a moment on that day in UTC, so they are read and shown in UTC.
 * - Moments (check-in, check-out). They are shown in the browser's local time.
 */

import { LOCALE, t } from './i18n';

// Short month names in the chosen language (Latin digits everywhere, even in Arabic).
const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat(LOCALE === 'ar' ? 'ar-u-nu-latn' : LOCALE, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, i, 1)))
);

/** A date as YYYY-MM-DD in local time; matches how the backend names attendance days. */
export function localDay(date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

/** Number of calendar days a leave covers, counting both the first and the last day. */
export function daysInclusive(start: string, end: string): number {
  const ms = new Date(end.slice(0, 10)).getTime() - new Date(start.slice(0, 10)).getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

/** "1 day" / "3 days" for a leave request. */
export function dayCount(start: string, end: string): string {
  const n = daysInclusive(start, end);
  return t(n === 1 ? '1 day' : '{n} days', { n });
}

/**
 * A leave's dates as one short phrase: "12–14 Dec 2026", "30 Dec 2026 – 2 Jan 2027",
 * or "12 Dec 2026" for a single day.
 */
export function dateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const day = (d: Date) => d.getUTCDate();
  const month = (d: Date) => MONTHS[d.getUTCMonth()];
  const year = (d: Date) => d.getUTCFullYear();
  if (year(s) !== year(e)) return `${day(s)} ${month(s)} ${year(s)} – ${day(e)} ${month(e)} ${year(e)}`;
  if (month(s) !== month(e)) return `${day(s)} ${month(s)} – ${day(e)} ${month(e)} ${year(e)}`;
  if (day(s) !== day(e)) return `${day(s)}–${day(e)} ${month(e)} ${year(e)}`;
  return `${day(s)} ${month(s)} ${year(s)}`;
}

/** "2 yrs 3 mos" since a date (time at the company). */
export function since(dateIso: string): string {
  const from = new Date(dateIso);
  const now = new Date();
  let months = (now.getFullYear() - from.getUTCFullYear()) * 12 + (now.getMonth() - from.getUTCMonth());
  if (now.getDate() < from.getUTCDate()) months -= 1;
  if (months < 1) return t('Less than a month');
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(t(years === 1 ? '{n} yr' : '{n} yrs', { n: years }));
  if (rest) parts.push(t(rest === 1 ? '{n} mo' : '{n} mos', { n: rest }));
  return parts.join(' ');
}

/** "09:05": the time part of a moment, 24-hour clock, local time. */
export function clockTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Hours between check-in and check-out, e.g. "7.5 h"; empty while still checked in. */
export function hoursWorked(checkIn: string, checkOut?: string): string {
  if (!checkOut) return '';
  const h = (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 3600000;
  return t('{n} h', { n: h.toFixed(1) });
}
