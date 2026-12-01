import type { CalendarEvent, Habit, ISODate, Task } from '@/data/types';
import { byPriority, habitDone, habitsForDay, isOverdue, remainingScheduledMinutes, tasksForDay, timelineForDay } from './stats';

export type DayLoad = 'light' | 'moderate' | 'heavy';

export interface DailyFocus {
  load: DayLoad;
  /** the tasks the rules consider most impactful today, max 3 */
  highImpact: Task[];
  openCount: number;
  scheduledMinutes: number;
  remainingMinutes: number;
  overdue: number;
  pendingHabits: number;
  mood: 'empty' | 'free' | 'busy' | 'done';
}

/**
 * Transparent, rule-based "today's focus". No AI: it scores open tasks by
 * priority, overdue state, due-today state and in-progress status, and
 * derives the day's load from scheduled minutes and open task count.
 */
export function computeDailyFocus(
  tasks: Task[],
  events: CalendarEvent[],
  habits: Habit[],
  date: ISODate,
  nowMin: number,
): DailyFocus {
  const relevant = tasksForDay(tasks, date);
  const open = relevant.filter((t) => t.status !== 'done');
  const timeline = timelineForDay(tasks, events, date);
  const scheduledMinutes = timeline.reduce((s, i) => s + (i.end - i.start), 0);
  const remainingMinutes = remainingScheduledMinutes(timeline, nowMin);

  const score = (t: Task) => {
    let s = { high: 30, medium: 16, low: 6, none: 0 }[t.priority];
    if (isOverdue(t, date)) s += 18;
    if (t.dueDate === date) s += 10;
    if (t.status === 'in_progress') s += 12;
    if (t.projectId) s += 4;
    return s;
  };
  const highImpact = [...open]
    .filter((t) => t.priority === 'high' || t.priority === 'medium' || isOverdue(t, date))
    .sort((a, b) => score(b) - score(a) || byPriority(a, b))
    .slice(0, 3);

  const weight = scheduledMinutes / 60 + open.length * 0.6;
  const load: DayLoad = weight >= 8 ? 'heavy' : weight >= 4 ? 'moderate' : 'light';

  const todaysHabits = habitsForDay(habits, date);
  const pendingHabits = todaysHabits.filter((h) => !habitDone(h, date)).length;

  let mood: DailyFocus['mood'];
  if (relevant.length === 0 && timeline.length === 0) mood = 'empty';
  else if (open.length === 0) mood = 'done';
  else mood = load === 'heavy' ? 'busy' : 'free';

  return {
    load,
    highImpact,
    openCount: open.length,
    scheduledMinutes,
    remainingMinutes,
    overdue: open.filter((t) => isOverdue(t, date)).length,
    pendingHabits,
    mood,
  };
}
