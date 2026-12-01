import type { CalendarEvent, FocusSession, Goal, Habit, ISODate, Task } from '@/data/types';
import { addDays, diffDays, isoToLocalDate, rangeDates, timeToMinutes, weekday } from './date';
import { occursOn } from './recurrence';

/* ---------------- tasks ---------------- */

export const isOpen = (t: Task) => t.status !== 'done' && !t.archived;

/** Tasks relevant to a given day: due that day, overdue & open, or in progress. */
export function tasksForDay(tasks: Task[], date: ISODate): Task[] {
  return tasks.filter((t) => {
    if (t.archived) return false;
    if (t.dueDate === date) return true;
    if (t.status === 'done') return false;
    if (t.status === 'in_progress') return true;
    return t.dueDate !== null && t.dueDate < date;
  });
}

export function isOverdue(t: Task, date: ISODate): boolean {
  return isOpen(t) && t.dueDate !== null && t.dueDate < date;
}

export function completedOn(tasks: Task[], date: ISODate): number {
  return tasks.filter((t) => t.completedAt && isoToLocalDate(t.completedAt) === date).length;
}

export function completedBetween(tasks: Task[], from: ISODate, to: ISODate): Task[] {
  return tasks.filter((t) => {
    if (!t.completedAt || t.status !== 'done') return false;
    const d = isoToLocalDate(t.completedAt);
    return d >= from && d <= to;
  });
}

export function createdOn(tasks: Task[], date: ISODate): number {
  return tasks.filter((t) => isoToLocalDate(t.createdAt) === date).length;
}

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1, none: 0 } as const;

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.order - b.order);
}

export function byPriority(a: Task, b: Task): number {
  return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
}

/* ---------------- planner ---------------- */

export interface TimelineItem {
  id: string;
  kind: 'event' | 'task';
  title: string;
  start: number; // minutes
  end: number; // minutes
  categoryId: string | null;
  done: boolean;
  label: string | null;
  /** occurrence of a repeating event */
  recurring: boolean;
}

/** Does this (possibly repeating) event happen on `date`? */
export function eventOccursOn(e: CalendarEvent, date: ISODate): boolean {
  if (!e.recurrence) return e.date === date;
  return occursOn(e.date, e.recurrence, date, e.exceptions ?? []);
}

export function eventsOn(events: CalendarEvent[], date: ISODate): CalendarEvent[] {
  return events.filter((e) => eventOccursOn(e, date));
}

export function timelineForDay(tasks: Task[], events: CalendarEvent[], date: ISODate): TimelineItem[] {
  const items: TimelineItem[] = [];
  for (const e of events) {
    if (!eventOccursOn(e, date)) continue;
    const start = timeToMinutes(e.start);
    items.push({
      id: e.id,
      kind: 'event',
      title: e.title,
      start,
      end: Math.max(start + 15, timeToMinutes(e.end)),
      categoryId: e.categoryId,
      done: false,
      label: e.location || null,
      recurring: !!e.recurrence,
    });
  }
  for (const t of tasks) {
    if (t.archived || t.dueDate !== date || !t.startTime) continue;
    const start = timeToMinutes(t.startTime);
    const end = t.endTime ? timeToMinutes(t.endTime) : start + 30;
    items.push({ id: t.id, kind: 'task', title: t.title, start, end: Math.max(start + 15, end), categoryId: t.categoryId, done: t.status === 'done', label: null, recurring: false });
  }
  return items.sort((a, b) => a.start - b.start || b.end - a.end);
}

export interface LaidOutItem extends TimelineItem {
  column: number;
  columns: number;
  conflict: boolean;
}

/** Classic interval-graph column layout so overlapping items sit side by side. */
export function layoutTimeline(items: TimelineItem[]): LaidOutItem[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const result: LaidOutItem[] = [];
  let cluster: LaidOutItem[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...cluster.map((c) => c.column + 1));
    for (const c of cluster) {
      c.columns = cols;
      c.conflict = cols > 1;
    }
    result.push(...cluster);
    cluster = [];
  };
  for (const item of sorted) {
    if (item.start >= clusterEnd && cluster.length) flush();
    const used = new Set(cluster.filter((c) => c.end > item.start).map((c) => c.column));
    let col = 0;
    while (used.has(col)) col++;
    cluster.push({ ...item, column: col, columns: 1, conflict: false });
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  if (cluster.length) flush();
  return result;
}

/** Minutes of scheduled time remaining today from `nowMin`. */
export function remainingScheduledMinutes(items: TimelineItem[], nowMin: number): number {
  return items.filter((i) => !i.done).reduce((sum, i) => sum + Math.max(0, i.end - Math.max(i.start, nowMin)), 0);
}

/* ---------------- habits ---------------- */

export function isPlanned(h: Habit, date: ISODate): boolean {
  return h.days.includes(weekday(date));
}

export function habitDone(h: Habit, date: ISODate): boolean {
  return (h.log[date] ?? 0) >= Math.max(1, h.target);
}

export function habitProgress(h: Habit, date: ISODate): number {
  return Math.min(1, (h.log[date] ?? 0) / Math.max(1, h.target));
}

/** Share of planned days completed in [from, to], ignoring days before the habit existed. */
export function habitRate(h: Habit, from: ISODate, to: ISODate, todayDate: ISODate): number | null {
  const created = isoToLocalDate(h.createdAt);
  const start = created > from ? created : from;
  const end = to > todayDate ? todayDate : to;
  if (start > end) return null;
  let planned = 0;
  let done = 0;
  for (const d of rangeDates(start, end)) {
    if (!isPlanned(h, d)) continue;
    // today only counts once it's done, so an unfinished morning never lowers the rate
    if (d === todayDate && !habitDone(h, d)) continue;
    planned++;
    if (habitDone(h, d)) done++;
  }
  return planned === 0 ? null : done / planned;
}

/** Consecutive planned days completed, ending today (today is skipped if not done yet). */
export function habitRun(h: Habit, todayDate: ISODate): number {
  let run = 0;
  let d = todayDate;
  if (!habitDone(h, d)) d = addDays(d, -1);
  const created = isoToLocalDate(h.createdAt);
  for (let i = 0; i < 400 && d >= created; i++) {
    if (isPlanned(h, d)) {
      if (habitDone(h, d)) run++;
      else break;
    }
    d = addDays(d, -1);
  }
  return run;
}

export function habitsForDay(habits: Habit[], date: ISODate): Habit[] {
  return habits.filter((h) => !h.archived && isPlanned(h, date)).sort((a, b) => a.order - b.order);
}

/* ---------------- goals ---------------- */

export function goalProgress(goal: Goal, tasks: Task[]): { done: number; total: number; pct: number } {
  const linked = tasks.filter((t) => t.projectId === goal.id && !t.recurrence);
  const linkedRecurring = tasks.filter((t) => t.projectId === goal.id && t.recurrence && t.status !== 'done');
  const total = goal.milestones.length + linked.length + linkedRecurring.length;
  const done = goal.milestones.filter((m) => m.done).length + linked.filter((t) => t.status === 'done').length;
  if (goal.status === 'completed') return { done: total, total, pct: 1 };
  return { done, total, pct: total === 0 ? 0 : done / total };
}

/* ---------------- focus ---------------- */

export function focusSecondsBetween(sessions: FocusSession[], from: ISODate, to: ISODate): number {
  return sessions
    .filter((s) => s.kind === 'focus')
    .filter((s) => {
      const d = isoToLocalDate(s.startedAt);
      return d >= from && d <= to;
    })
    .reduce((sum, s) => sum + s.seconds, 0);
}

/* ---------------- series ---------------- */

export interface DayPoint {
  date: ISODate;
  tasks: number;
  focus: number; // minutes
}

export function dailySeries(tasks: Task[], sessions: FocusSession[], from: ISODate, to: ISODate): DayPoint[] {
  const map = new Map<ISODate, DayPoint>(rangeDates(from, to).map((d) => [d, { date: d, tasks: 0, focus: 0 }]));
  for (const t of tasks) {
    if (t.status !== 'done' || !t.completedAt) continue;
    const p = map.get(isoToLocalDate(t.completedAt));
    if (p) p.tasks++;
  }
  for (const s of sessions) {
    if (s.kind !== 'focus') continue;
    const p = map.get(isoToLocalDate(s.startedAt));
    if (p) p.focus += Math.round(s.seconds / 60);
  }
  return [...map.values()];
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

export function periodLength(from: ISODate, to: ISODate): number {
  return diffDays(to, from) + 1;
}
