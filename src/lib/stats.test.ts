import { describe, expect, it } from 'vitest';
import type { CalendarEvent, Goal, Habit, Task } from '@/data/types';
import { eventOccursOn, goalProgress, habitRate, habitRun, layoutTimeline, tasksForDay, timelineForDay, type TimelineItem } from './stats';
import { computeDailyFocus } from './focusEngine';

const task = (p: Partial<Task>): Task => ({
  id: Math.random().toString(36).slice(2),
  title: 't',
  notes: '',
  priority: 'none',
  status: 'todo',
  categoryId: null,
  tags: [],
  subtasks: [],
  dueDate: null,
  startTime: null,
  endTime: null,
  recurrence: null,
  projectId: null,
  order: 0,
  createdAt: '2026-11-01T08:00:00.000Z',
  updatedAt: '2026-11-01T08:00:00.000Z',
  completedAt: null,
  archived: false,
  ...p,
});

const habit = (p: Partial<Habit>): Habit => ({
  id: 'h1',
  name: 'Walk',
  icon: 'Footprints',
  color: '#00C8FF',
  days: [0, 1, 2, 3, 4, 5, 6],
  target: 1,
  reminderTime: null,
  log: {},
  createdAt: new Date(2026, 10, 20, 9).toISOString(),
  archived: false,
  order: 0,
  ...p,
});

describe('tasksForDay', () => {
  it('includes due, overdue-open and in-progress tasks but not old completed ones', () => {
    const list = [
      task({ id: 'due', dueDate: '2026-12-01' }),
      task({ id: 'overdue', dueDate: '2026-11-28' }),
      task({ id: 'oldDone', dueDate: '2026-11-28', status: 'done' }),
      task({ id: 'wip', status: 'in_progress' }),
      task({ id: 'future', dueDate: '2026-12-05' }),
      task({ id: 'archived', dueDate: '2026-12-01', archived: true }),
    ];
    expect(tasksForDay(list, '2026-12-01').map((t) => t.id).sort()).toEqual(['due', 'overdue', 'wip']);
  });
});

describe('timeline layout', () => {
  it('places overlapping items in separate columns and flags conflicts', () => {
    const items: TimelineItem[] = [
      { id: 'a', kind: 'event', title: 'A', start: 600, end: 660, categoryId: null, done: false, label: null, recurring: false },
      { id: 'b', kind: 'event', title: 'B', start: 630, end: 690, categoryId: null, done: false, label: null, recurring: false },
      { id: 'c', kind: 'event', title: 'C', start: 720, end: 780, categoryId: null, done: false, label: null, recurring: false },
    ];
    const out = layoutTimeline(items);
    const a = out.find((i) => i.id === 'a')!;
    const b = out.find((i) => i.id === 'b')!;
    const c = out.find((i) => i.id === 'c')!;
    expect(a.column).not.toBe(b.column);
    expect(a.columns).toBe(2);
    expect(a.conflict && b.conflict).toBe(true);
    expect(c.columns).toBe(1);
    expect(c.conflict).toBe(false);
  });
  it('merges events and time-blocked tasks for a day', () => {
    const events: CalendarEvent[] = [
      { id: 'e', title: 'Meet', notes: '', date: '2026-12-01', start: '11:00', end: '12:00', categoryId: null, location: '', recurrence: null, exceptions: [], createdAt: '', updatedAt: '' },
    ];
    const tasks = [task({ id: 't', dueDate: '2026-12-01', startTime: '09:00', endTime: '10:00' }), task({ dueDate: '2026-12-01' })];
    expect(timelineForDay(tasks, events, '2026-12-01').map((i) => i.id)).toEqual(['t', 'e']);
  });
});

describe('habits', () => {
  it('computes a guilt-free rate that ignores an unfinished today', () => {
    const h = habit({ log: { '2026-11-29': 1, '2026-11-30': 1 } });
    expect(habitRate(h, '2026-11-29', '2026-12-01', '2026-12-01')).toBe(1);
    expect(habitRate(habit({ log: { '2026-11-29': 1 } }), '2026-11-29', '2026-12-01', '2026-12-01')).toBe(0.5);
  });
  it('counts runs of consecutive planned days', () => {
    const h = habit({ log: { '2026-11-29': 1, '2026-11-30': 1 } });
    expect(habitRun(h, '2026-12-01')).toBe(2);
    expect(habitRun({ ...h, log: { ...h.log, '2026-12-01': 1 } }, '2026-12-01')).toBe(3);
  });
  it('skips rest days when counting runs', () => {
    // planned only Mon (1) and Wed (3); 2026-11-30 is Monday, 2026-11-25 is Wednesday
    const h = habit({ days: [1, 3], log: { '2026-11-25': 1, '2026-11-30': 1 } });
    expect(habitRun(h, '2026-12-01')).toBe(2);
  });
});

describe('goals', () => {
  it('combines milestones and linked tasks', () => {
    const goal: Goal = {
      id: 'g',
      kind: 'project',
      title: 'Launch',
      description: '',
      horizon: 'short',
      color: '#00C8FF',
      targetDate: null,
      milestones: [
        { id: 'm1', title: 'Beta', done: true, dueDate: null },
        { id: 'm2', title: 'Store', done: false, dueDate: null },
      ],
      status: 'active',
      createdAt: '',
      updatedAt: '',
      completedAt: null,
    };
    const tasks = [task({ projectId: 'g', status: 'done' }), task({ projectId: 'g' })];
    expect(goalProgress(goal, tasks)).toEqual({ done: 2, total: 4, pct: 0.5 });
    expect(goalProgress({ ...goal, status: 'completed' }, tasks).pct).toBe(1);
  });
});

describe('daily focus rules', () => {
  it('ranks high priority and overdue work first and reports an honest mood', () => {
    const tasks = [
      task({ id: 'low', priority: 'low', dueDate: '2026-12-01' }),
      task({ id: 'high', priority: 'high', dueDate: '2026-12-01' }),
      task({ id: 'late', priority: 'medium', dueDate: '2026-11-25' }),
    ];
    const f = computeDailyFocus(tasks, [], [], '2026-12-01', 9 * 60);
    expect(f.highImpact.map((t) => t.id)).toEqual(['high', 'late']);
    expect(f.overdue).toBe(1);
    expect(f.mood).toBe('free');
    expect(computeDailyFocus([], [], [], '2026-12-01', 600).mood).toBe('empty');
  });
});

describe('repeating events', () => {
  const base: CalendarEvent = {
    id: 'standup',
    title: 'Standup',
    notes: '',
    date: '2026-12-01', // Tuesday
    start: '09:00',
    end: '09:15',
    categoryId: null,
    location: '',
    recurrence: { freq: 'weekly', interval: 1, weekdays: [1, 2, 3, 4, 5] },
    exceptions: ['2026-12-03'],
    createdAt: '',
    updatedAt: '',
  };
  it('expands weekday series, honouring exceptions and the start date', () => {
    expect(eventOccursOn(base, '2026-11-30')).toBe(false); // before the series starts
    expect(eventOccursOn(base, '2026-12-02')).toBe(true);
    expect(eventOccursOn(base, '2026-12-03')).toBe(false); // exception
    expect(eventOccursOn(base, '2026-12-05')).toBe(false); // Saturday
    expect(eventOccursOn(base, '2026-12-07')).toBe(true);
  });
  it('stops after the until date', () => {
    const ev = { ...base, recurrence: { ...base.recurrence!, until: '2026-12-04' } };
    expect(eventOccursOn(ev, '2026-12-04')).toBe(true);
    expect(eventOccursOn(ev, '2026-12-07')).toBe(false);
  });
  it('marks timeline items as recurring', () => {
    const items = timelineForDay([], [base], '2026-12-08');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 'standup', recurring: true, start: 540, end: 555 });
  });
});
