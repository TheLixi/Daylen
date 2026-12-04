import type { ISODate, Recurrence } from '@/data/types';
import { addDays, addMonths, daysInMonth, diffDays, parseISODate, weekday } from './date';

/**
 * Returns the next occurrence strictly after `from` for a recurring item
 * anchored at `anchor` (its current due date).
 */
export function nextOccurrence(anchor: ISODate, rule: Recurrence, from: ISODate = anchor): ISODate {
  const interval = Math.max(1, Math.floor(rule.interval || 1));
  if (rule.freq === 'daily') {
    let next = addDays(anchor, interval);
    while (next <= from) next = addDays(next, interval);
    return next;
  }
  if (rule.freq === 'monthly') {
    let n = 1;
    let next = addMonths(anchor, interval);
    while (next <= from) {
      n += 1;
      next = addMonths(anchor, interval * n);
    }
    return next;
  }
  // weekly
  const days = rule.weekdays && rule.weekdays.length > 0 ? [...rule.weekdays].sort() : [weekday(anchor)];
  let cursor = addDays(from < anchor ? anchor : from, 1);
  // search up to interval weeks + 1 week for a matching weekday
  for (let i = 0; i < 7 * (interval + 1); i++) {
    const weeksFromAnchor = Math.floor(diffDays(cursor, startOfWeekSunday(anchor)) / 7);
    if (days.includes(weekday(cursor)) && weeksFromAnchor % interval === 0) return cursor;
    cursor = addDays(cursor, 1);
  }
  return addDays(anchor, 7 * interval);
}

/**
 * Whether a series anchored at `anchor` has an occurrence on `date`.
 * Monthly series on the 29th–31st fall on the last day of shorter months,
 * matching how `nextOccurrence` advances.
 */
export function occursOn(anchor: ISODate, rule: Recurrence, date: ISODate, exceptions: ISODate[] = []): boolean {
  if (date < anchor) return false;
  if (rule.until && date > rule.until) return false;
  if (exceptions.includes(date)) return false;
  const interval = Math.max(1, Math.floor(rule.interval || 1));
  if (rule.freq === 'daily') return diffDays(date, anchor) % interval === 0;
  if (rule.freq === 'weekly') {
    const days = rule.weekdays && rule.weekdays.length > 0 ? rule.weekdays : [weekday(anchor)];
    if (!days.includes(weekday(date))) return false;
    return Math.floor(diffDays(date, startOfWeekSunday(anchor)) / 7) % interval === 0;
  }
  const a = parseISODate(anchor);
  const d = parseISODate(date);
  const months = (d.getFullYear() - a.getFullYear()) * 12 + (d.getMonth() - a.getMonth());
  if (months % interval !== 0) return false;
  return d.getDate() === Math.min(a.getDate(), daysInMonth(date));
}

function startOfWeekSunday(date: ISODate): ISODate {
  return addDays(date, -weekday(date));
}

export function describeRecurrence(rule: Recurrence | null, lang: 'tr' | 'en'): string {
  if (!rule) return '';
  const n = Math.max(1, rule.interval);
  if (lang === 'tr') {
    const unit = rule.freq === 'daily' ? 'gün' : rule.freq === 'weekly' ? 'hafta' : 'ay';
    return n === 1 ? (rule.freq === 'daily' ? 'Her gün' : rule.freq === 'weekly' ? 'Her hafta' : 'Her ay') : `Her ${n} ${unit}`;
  }
  const unit = rule.freq === 'daily' ? 'day' : rule.freq === 'weekly' ? 'week' : 'month';
  return n === 1 ? (rule.freq === 'daily' ? 'Daily' : rule.freq === 'weekly' ? 'Weekly' : 'Monthly') : `Every ${n} ${unit}s`;
}
