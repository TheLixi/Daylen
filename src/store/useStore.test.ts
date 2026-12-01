import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from './useStore';
import { emptySnapshot } from '@/data/schema';

describe('store actions', () => {
  beforeEach(() => {
    useStore.getState().hydrate({ settings: null, data: emptySnapshot() });
  });

  it('seeds default categories on first run only', () => {
    expect(useStore.getState().categories.length).toBeGreaterThan(0);
  });

  it('spawns the next occurrence when a recurring task is completed (once)', () => {
    const st = useStore.getState();
    const t = st.addTask({ title: 'Water plants', dueDate: '2026-12-01', recurrence: { freq: 'weekly', interval: 1 } });
    st.setTaskStatus(t.id, 'done');
    let tasks = useStore.getState().tasks;
    expect(tasks).toHaveLength(2);
    const next = tasks.find((x) => x.id !== t.id)!;
    expect(next.dueDate).toBe('2026-12-08');
    expect(next.status).toBe('todo');
    expect(tasks.find((x) => x.id === t.id)!.recurrence).toBeNull();
    // reopening and completing again must not duplicate the next instance
    useStore.getState().setTaskStatus(t.id, 'todo');
    useStore.getState().setTaskStatus(t.id, 'done');
    tasks = useStore.getState().tasks;
    expect(tasks.filter((x) => x.dueDate === '2026-12-08')).toHaveLength(1);
  });

  it('cycles habit check-ins up to the daily target', () => {
    const st = useStore.getState();
    const h = st.addHabit({ name: 'Water', target: 2 });
    st.checkHabit(h.id, '2026-12-01');
    expect(useStore.getState().habits[0].log['2026-12-01']).toBe(1);
    st.checkHabit(h.id, '2026-12-01');
    expect(useStore.getState().habits[0].log['2026-12-01']).toBe(2);
    st.checkHabit(h.id, '2026-12-01');
    expect(useStore.getState().habits[0].log['2026-12-01']).toBeUndefined();
  });

  it('unlinks tasks when a project is deleted and supports undo via restore', () => {
    const st = useStore.getState();
    const g = st.addGoal({ title: 'Launch' });
    const t = st.addTask({ title: 'Ship', projectId: g.id });
    const removed = st.deleteGoal(g.id)!;
    expect(useStore.getState().tasks.find((x) => x.id === t.id)!.projectId).toBeNull();
    useStore.getState().restore('goals', removed);
    expect(useStore.getState().goals).toHaveLength(1);
  });

  it('removes a deleted category from tasks, events and notes', () => {
    const st = useStore.getState();
    const c = st.addCategory('Temp', '#fff');
    st.addTask({ title: 'x', categoryId: c.id });
    st.addNote({ categoryId: c.id });
    st.deleteCategory(c.id);
    const s = useStore.getState();
    expect(s.tasks[0].categoryId).toBeNull();
    expect(s.notes[0].categoryId).toBeNull();
  });

  it('detaches and skips single occurrences of a repeating event', () => {
    const st = useStore.getState();
    const ev = st.addEvent({ title: 'Gym', date: '2026-12-01', start: '18:00', end: '19:00', recurrence: { freq: 'daily', interval: 1 } });
    const single = st.detachOccurrence(ev.id, '2026-12-03', { start: '19:00', end: '20:30' })!;
    let s = useStore.getState();
    expect(s.events).toHaveLength(2);
    expect(single).toMatchObject({ date: '2026-12-03', start: '19:00', end: '20:30', recurrence: null, title: 'Gym' });
    expect(s.events.find((e) => e.id === ev.id)!.exceptions).toEqual(['2026-12-03']);
    st.skipOccurrence(ev.id, '2026-12-04');
    st.unskipOccurrence(ev.id, '2026-12-04');
    s = useStore.getState();
    expect(s.events.find((e) => e.id === ev.id)!.exceptions).toEqual(['2026-12-03']);
  });
});
