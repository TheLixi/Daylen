import type { HHMM, ISODate } from '@/data/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date → YYYY-MM-DD (never UTC-shifted). */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function today(): ISODate {
  return toISODate(new Date());
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = parseISODate(date);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addMonths(date: ISODate, months: number): ISODate {
  const d = parseISODate(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISODate(d);
}

export function diffDays(a: ISODate, b: ISODate): number {
  const ms = parseISODate(a).getTime() - parseISODate(b).getTime();
  return Math.round(ms / 86_400_000);
}

export function weekday(date: ISODate): number {
  return parseISODate(date).getDay();
}

export function startOfWeek(date: ISODate, weekStart: 0 | 1): ISODate {
  const wd = weekday(date);
  const delta = (wd - weekStart + 7) % 7;
  return addDays(date, -delta);
}

export function weekDates(date: ISODate, weekStart: 0 | 1): ISODate[] {
  const start = startOfWeek(date, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function startOfMonth(date: ISODate): ISODate {
  return date.slice(0, 8) + '01';
}

export function daysInMonth(date: ISODate): number {
  const d = parseISODate(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** 6x7 grid of dates covering the month, starting on weekStart. */
export function monthGrid(date: ISODate, weekStart: 0 | 1): ISODate[] {
  const first = startOfWeek(startOfMonth(date), weekStart);
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export function isSameMonth(a: ISODate, b: ISODate): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

export function rangeDates(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  let cur = from;
  while (cur <= to) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

export function timeToMinutes(t: HHMM): number {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function minutesToTime(min: number): HHMM {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, Math.round(min)));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export function nowHHMM(): HHMM {
  return minutesToTime(nowMinutes());
}

export function formatDate(
  date: ISODate,
  locale: string,
  opts: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, opts).format(parseISODate(date));
}

export function formatDuration(seconds: number, locale: string): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  const hu = locale.startsWith('tr') ? 'sa' : 'h';
  const mu = locale.startsWith('tr') ? 'dk' : 'm';
  if (h > 0) return m > 0 ? `${h}${hu} ${m}${mu}` : `${h}${hu}`;
  return `${m}${mu}`;
}

export function isoToLocalDate(iso: string): ISODate {
  return toISODate(new Date(iso));
}
