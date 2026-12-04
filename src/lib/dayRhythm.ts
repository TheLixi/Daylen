/** UI-only time helpers. No settings, persistence or schema changes. */
export type DayPhase = 'morning' | 'day' | 'evening' | 'night';
export function dayPhase(minutes: number): DayPhase {
  if (minutes >= 300 && minutes < 720) return 'morning';
  if (minutes >= 720 && minutes < 1080) return 'day';
  if (minutes >= 1080 && minutes < 1320) return 'evening';
  return 'night';
}

export type TimeWindow = { start: number; end: number };
/** Unoccupied calendar windows within an explicit range; overlapping reservations are merged.
 * Start rounds UP to the next 15-minute boundary, end rounds DOWN. No mutations. */
export function availableWindows(items: readonly TimeWindow[], from: number, to: number, minLength = 30): TimeWindow[] {
  if (![from, to, minLength].every(Number.isFinite) || minLength <= 0) return [];
  const start = Math.max(0, Math.ceil(from / 15) * 15);
  const end = Math.min(1440, Math.floor(to / 15) * 15);
  if (end <= start) return [];
  const blocks = items.filter(i => Number.isFinite(i.start) && Number.isFinite(i.end) && i.end > i.start && i.end > start && i.start < end)
    .map(i => ({ start: Math.max(start, Math.floor(i.start / 15) * 15), end: Math.min(end, Math.ceil(i.end / 15) * 15) }))
    .sort((a,b) => a.start - b.start);
  const result: TimeWindow[] = [];
  let cursor = start;
  for (const block of blocks) {
    if (block.start - cursor >= minLength) result.push({ start: cursor, end: block.start });
    cursor = Math.max(cursor, block.end);
  }
  if (end - cursor >= minLength) result.push({ start: cursor, end });
  return result;
}

/** Same three suggestions are used in the overview and the day timeline. */
export function calendarWindows(items: readonly TimeWindow[], date: string, now: { date: string; minutes: number }): TimeWindow[] {
  if (date < now.date) return [];
  return availableWindows(items, date === now.date ? Math.max(480, now.minutes) : 480, 1320).slice(0, 3);
}
