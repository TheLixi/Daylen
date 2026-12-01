import type { CalendarEvent, Habit, ISODate, Settings, Task } from '@/data/types';
import type { TFunction } from '@/i18n';
import { eventOccursOn, habitDone, habitsForDay, isOverdue } from './stats';
import { timeToMinutes } from './date';

export interface AppNotification {
  id: string;
  kind: 'overdue' | 'due' | 'event' | 'habits' | 'backup';
  title: string;
  body?: string;
  href: string;
}

/**
 * Notification center items are derived from local data (nothing is fetched).
 * Ids are stable per day so dismissals stick until the situation changes.
 */
export function deriveNotifications(
  input: { tasks: Task[]; events: CalendarEvent[]; habits: Habit[]; settings: Settings },
  date: ISODate,
  nowMin: number,
  t: TFunction,
): AppNotification[] {
  const { tasks, events, habits, settings } = input;
  const out: AppNotification[] = [];

  const overdue = tasks.filter((x) => isOverdue(x, date)).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  if (overdue.length) {
    out.push({
      id: `overdue:${date}:${overdue.length}`,
      kind: 'overdue',
      title: t('notif.overdue', { n: overdue.length }),
      body: t('notif.overdueBody', { t: overdue[0].title }),
      href: '/tasks',
    });
  }
  for (const task of tasks) {
    if (task.archived || task.status === 'done' || task.dueDate !== date) continue;
    out.push({ id: `due:${task.id}:${date}`, kind: 'due', title: t('notif.dueToday', { t: task.title }), href: '/tasks' });
  }
  for (const ev of events) {
    if (!eventOccursOn(ev, date)) continue;
    const start = timeToMinutes(ev.start);
    if (start >= nowMin && start - nowMin <= 120) {
      out.push({
        id: `event:${ev.id}:${date}:${ev.start}`,
        kind: 'event',
        title: t('notif.eventSoonTitle'),
        body: t('notif.eventSoon', { t: ev.title, time: ev.start }),
        href: '/planner',
      });
    }
  }
  const pending = habitsForDay(habits, date).filter((h) => !habitDone(h, date));
  if (pending.length && nowMin >= 12 * 60) {
    out.push({ id: `habits:${date}:${pending.length}`, kind: 'habits', title: t('notif.habitsPending', { n: pending.length }), href: '/habits' });
  }
  const hasData = tasks.length + habits.length > 10;
  const last = settings.lastBackupAt ? Date.parse(settings.lastBackupAt) : 0;
  if (hasData && Date.now() - last > 14 * 86_400_000) {
    out.push({ id: `backup:${date.slice(0, 7)}`, kind: 'backup', title: t('notif.backup'), body: t('notif.backupBody'), href: '/profile' });
  }
  const dismissed = new Set(settings.dismissedNotifications);
  return out.filter((n) => !dismissed.has(n.id));
}

/** Items that should fire a system notification at this minute (only while the app is open). */
export function dueReminders(
  input: { tasks: Task[]; events: CalendarEvent[]; habits: Habit[]; settings: Settings },
  date: ISODate,
  nowMin: number,
): Array<{ id: string; title: string; body: string }> {
  const { tasks, events, habits, settings } = input;
  const n = settings.notifications;
  const out: Array<{ id: string; title: string; body: string }> = [];
  if (n.events) {
    for (const ev of events) {
      if (!eventOccursOn(ev, date)) continue;
      const start = timeToMinutes(ev.start);
      if (start - nowMin === 10 || start === nowMin) out.push({ id: `ev:${ev.id}:${start - nowMin}`, title: ev.title, body: `${ev.start} – ${ev.end}` });
    }
  }
  if (n.tasks) {
    for (const task of tasks) {
      if (task.archived || task.status === 'done' || task.dueDate !== date || !task.startTime) continue;
      if (timeToMinutes(task.startTime) === nowMin) out.push({ id: `task:${task.id}`, title: task.title, body: task.startTime });
    }
  }
  if (n.habits) {
    for (const h of habitsForDay(habits, date)) {
      if (h.reminderTime && timeToMinutes(h.reminderTime) === nowMin && !habitDone(h, date)) {
        out.push({ id: `habit:${h.id}`, title: h.name, body: h.reminderTime });
      }
    }
  }
  return out;
}
