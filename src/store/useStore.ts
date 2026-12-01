import { create } from 'zustand';
import type {
  CalendarEvent,
  Category,
  CollectionName,
  DataSnapshot,
  FocusSession,
  Goal,
  Habit,
  ISODate,
  Milestone,
  Note,
  Settings,
  Subtask,
  Task,
  TaskStatus,
} from '@/data/types';
import { defaultCategories, defaultSettings } from '@/data/defaults';
import { emptySnapshot, type BackupFile } from '@/data/schema';
import { nowISO, uid } from '@/lib/id';
import { nextOccurrence } from '@/lib/recurrence';

export type LoadStatus = 'loading' | 'ready' | 'error';

type Draft<T> = Partial<Omit<T, 'id'>>;

interface State extends DataSnapshot {
  status: LoadStatus;
  /** true when IndexedDB could not be opened and data lives only in memory */
  memoryOnly: boolean;
  error: string | null;
  settings: Settings;
}

interface Actions {
  hydrate(payload: { settings: Settings | null; data: DataSnapshot }): void;
  fail(message: string): void;
  updateSettings(patch: Partial<Settings>): void;

  addTask(draft: Draft<Task> & { title: string }): Task;
  updateTask(id: string, patch: Draft<Task>): void;
  deleteTask(id: string): Task | undefined;
  toggleTask(id: string): void;
  setTaskStatus(id: string, status: TaskStatus): void;
  reorderTasks(orderedIds: string[]): void;
  toggleSubtask(taskId: string, subId: string): void;
  clearCompleted(): number;

  addEvent(draft: Draft<CalendarEvent> & { title: string; date: ISODate; start: string; end: string }): CalendarEvent;
  updateEvent(id: string, patch: Draft<CalendarEvent>): void;
  deleteEvent(id: string): CalendarEvent | undefined;
  /** Turn one occurrence of a repeating event into its own event (series keeps an exception). */
  detachOccurrence(id: string, date: ISODate, patch: Draft<CalendarEvent>): CalendarEvent | undefined;
  /** Remove a single occurrence from a repeating series. */
  skipOccurrence(id: string, date: ISODate): void;
  unskipOccurrence(id: string, date: ISODate): void;

  addHabit(draft: Draft<Habit> & { name: string }): Habit;
  updateHabit(id: string, patch: Draft<Habit>): void;
  deleteHabit(id: string): Habit | undefined;
  checkHabit(id: string, date: ISODate): void;
  reorderHabits(orderedIds: string[]): void;

  addGoal(draft: Draft<Goal> & { title: string }): Goal;
  updateGoal(id: string, patch: Draft<Goal>): void;
  deleteGoal(id: string): Goal | undefined;
  toggleMilestone(goalId: string, milestoneId: string): void;
  setGoalStatus(id: string, status: Goal['status']): void;

  addNote(draft?: Draft<Note>): Note;
  updateNote(id: string, patch: Draft<Note>): void;
  deleteNote(id: string): Note | undefined;

  addSession(session: Omit<FocusSession, 'id'>): FocusSession;
  deleteSession(id: string): void;

  addCategory(name: string, color: string): Category;
  updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>): void;
  deleteCategory(id: string): void;

  /** re-insert an item removed earlier (undo) */
  restore<K extends CollectionName>(collection: K, item: DataSnapshot[K][number]): void;
  replaceAll(backup: BackupFile): void;
  resetAll(): void;
}

export type Store = State & Actions;

const blankTask = (): Omit<Task, 'id' | 'title'> => {
  const t = nowISO();
  return {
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
    order: Date.now(),
    createdAt: t,
    updatedAt: t,
    completedAt: null,
    archived: false,
  };
};

export const useStore = create<Store>()((set, get) => ({
  ...emptySnapshot(),
  status: 'loading',
  memoryOnly: false,
  error: null,
  settings: defaultSettings(),

  hydrate({ settings, data }) {
    const lang: 'tr' | 'en' =
      settings?.language ?? (typeof navigator !== 'undefined' && !navigator.language.startsWith('tr') ? 'en' : 'tr');
    const s = settings ?? defaultSettings(lang);
    const categories = data.categories.length > 0 || settings ? data.categories : defaultCategories(lang);
    set({ ...data, categories, settings: s, status: 'ready', error: null });
  },
  fail(message) {
    set({ status: 'error', error: message });
  },
  updateSettings(patch) {
    set((st) => ({ settings: { ...st.settings, ...patch } }));
  },

  // ---------- tasks ----------
  addTask(draft) {
    const minOrder = get().tasks.reduce((m, t) => Math.min(m, t.order), Date.now());
    const task: Task = { ...blankTask(), order: minOrder - 1, ...draft, id: uid('t') };
    set((st) => ({ tasks: [...st.tasks, task] }));
    return task;
  },
  updateTask(id, patch) {
    set((st) => ({ tasks: st.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: nowISO() } : t)) }));
  },
  deleteTask(id) {
    const found = get().tasks.find((t) => t.id === id);
    set((st) => ({ tasks: st.tasks.filter((t) => t.id !== id) }));
    return found;
  },
  toggleTask(id) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    get().setTaskStatus(id, task.status === 'done' ? 'todo' : 'done');
  },
  setTaskStatus(id, status) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task || task.status === status) return;
    const t = nowISO();
    const updated: Task = { ...task, status, updatedAt: t, completedAt: status === 'done' ? t : null };
    let spawn: Task | null = null;
    // Completing a recurring task schedules its next occurrence once.
    if (status === 'done' && task.recurrence && task.dueDate) {
      const nextDue = nextOccurrence(task.dueDate, task.recurrence);
      const exists = get().tasks.some(
        (x) => x.id !== id && x.title === task.title && x.dueDate === nextDue && x.status !== 'done',
      );
      if (!exists) {
        spawn = {
          ...task,
          id: uid('t'),
          status: 'todo',
          dueDate: nextDue,
          subtasks: task.subtasks.map((s) => ({ ...s, id: uid('s'), done: false })),
          createdAt: t,
          updatedAt: t,
          completedAt: null,
        };
      }
      // the completed instance keeps history but no longer repeats
      updated.recurrence = null;
    }
    set((st) => ({
      tasks: [...st.tasks.map((x) => (x.id === id ? updated : x)), ...(spawn ? [spawn] : [])],
    }));
  },
  reorderTasks(orderedIds) {
    const pos = new Map(orderedIds.map((id, i) => [id, i]));
    const base = Math.min(...get().tasks.map((t) => t.order), 0);
    set((st) => ({
      tasks: st.tasks.map((t) => {
        const p = pos.get(t.id);
        return p === undefined || t.order === base + p ? t : { ...t, order: base + p };
      }),
    }));
  },
  toggleSubtask(taskId, subId) {
    set((st) => ({
      tasks: st.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updatedAt: nowISO(),
              subtasks: t.subtasks.map((s: Subtask) => (s.id === subId ? { ...s, done: !s.done } : s)),
            }
          : t,
      ),
    }));
  },
  clearCompleted() {
    const done = get().tasks.filter((t) => t.status === 'done' && !t.archived);
    set((st) => ({ tasks: st.tasks.map((t) => (t.status === 'done' && !t.archived ? { ...t, archived: true } : t)) }));
    return done.length;
  },

  // ---------- events ----------
  addEvent(draft) {
    const t = nowISO();
    const ev: CalendarEvent = {
      notes: '',
      categoryId: null,
      location: '',
      createdAt: t,
      updatedAt: t,
      ...draft,
      recurrence: draft.recurrence ?? null,
      exceptions: draft.exceptions ?? [],
      id: uid('e'),
    };
    set((st) => ({ events: [...st.events, ev] }));
    return ev;
  },
  updateEvent(id, patch) {
    set((st) => ({ events: st.events.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: nowISO() } : e)) }));
  },
  deleteEvent(id) {
    const found = get().events.find((e) => e.id === id);
    set((st) => ({ events: st.events.filter((e) => e.id !== id) }));
    return found;
  },

  detachOccurrence(id, date, patch) {
    const series = get().events.find((e) => e.id === id);
    if (!series) return undefined;
    if (!series.recurrence) {
      get().updateEvent(id, patch);
      return get().events.find((e) => e.id === id);
    }
    const t = nowISO();
    const single: CalendarEvent = {
      ...series,
      date,
      ...patch,
      recurrence: null,
      exceptions: [],
      createdAt: t,
      updatedAt: t,
      id: uid('e'),
    };
    set((st) => ({
      events: [
        ...st.events.map((e) =>
          e.id === id ? { ...e, exceptions: [...new Set([...(e.exceptions ?? []), date])], updatedAt: t } : e,
        ),
        single,
      ],
    }));
    return single;
  },
  skipOccurrence(id, date) {
    set((st) => ({
      events: st.events.map((e) =>
        e.id === id ? { ...e, exceptions: [...new Set([...(e.exceptions ?? []), date])], updatedAt: nowISO() } : e,
      ),
    }));
  },
  unskipOccurrence(id, date) {
    set((st) => ({
      events: st.events.map((e) => (e.id === id ? { ...e, exceptions: (e.exceptions ?? []).filter((d) => d !== date) } : e)),
    }));
  },

  // ---------- habits ----------
  addHabit(draft) {
    const habit: Habit = {
      icon: 'Sparkles',
      color: '#00C8FF',
      days: [0, 1, 2, 3, 4, 5, 6],
      target: 1,
      reminderTime: null,
      log: {},
      createdAt: nowISO(),
      archived: false,
      order: get().habits.length,
      ...draft,
      id: uid('h'),
    };
    set((st) => ({ habits: [...st.habits, habit] }));
    return habit;
  },
  updateHabit(id, patch) {
    set((st) => ({ habits: st.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  },
  deleteHabit(id) {
    const found = get().habits.find((h) => h.id === id);
    set((st) => ({ habits: st.habits.filter((h) => h.id !== id) }));
    return found;
  },
  checkHabit(id, date) {
    set((st) => ({
      habits: st.habits.map((h) => {
        if (h.id !== id) return h;
        const cur = h.log[date] ?? 0;
        const next = cur >= h.target ? 0 : cur + 1;
        const log = { ...h.log };
        if (next === 0) delete log[date];
        else log[date] = next;
        return { ...h, log };
      }),
    }));
  },
  reorderHabits(orderedIds) {
    const pos = new Map(orderedIds.map((id, i) => [id, i]));
    set((st) => ({ habits: st.habits.map((h) => ({ ...h, order: pos.get(h.id) ?? h.order })) }));
  },

  // ---------- goals & projects ----------
  addGoal(draft) {
    const t = nowISO();
    const goal: Goal = {
      kind: 'goal',
      description: '',
      horizon: 'short',
      color: '#00C8FF',
      targetDate: null,
      milestones: [],
      status: 'active',
      createdAt: t,
      updatedAt: t,
      completedAt: null,
      ...draft,
      id: uid('g'),
    };
    set((st) => ({ goals: [...st.goals, goal] }));
    return goal;
  },
  updateGoal(id, patch) {
    set((st) => ({ goals: st.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: nowISO() } : g)) }));
  },
  deleteGoal(id) {
    const found = get().goals.find((g) => g.id === id);
    set((st) => ({
      goals: st.goals.filter((g) => g.id !== id),
      tasks: st.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
    }));
    return found;
  },
  toggleMilestone(goalId, milestoneId) {
    set((st) => ({
      goals: st.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              updatedAt: nowISO(),
              milestones: g.milestones.map((m: Milestone) => (m.id === milestoneId ? { ...m, done: !m.done } : m)),
            }
          : g,
      ),
    }));
  },
  setGoalStatus(id, status) {
    get().updateGoal(id, { status, completedAt: status === 'completed' ? nowISO() : null });
  },

  // ---------- notes ----------
  addNote(draft = {}) {
    const t = nowISO();
    const note: Note = { title: '', content: '', pinned: false, categoryId: null, tags: [], createdAt: t, updatedAt: t, ...draft, id: uid('n') };
    set((st) => ({ notes: [note, ...st.notes] }));
    return note;
  },
  updateNote(id, patch) {
    set((st) => ({ notes: st.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: nowISO() } : n)) }));
  },
  deleteNote(id) {
    const found = get().notes.find((n) => n.id === id);
    set((st) => ({ notes: st.notes.filter((n) => n.id !== id) }));
    return found;
  },

  // ---------- focus ----------
  addSession(session) {
    const s: FocusSession = { ...session, id: uid('f') };
    set((st) => ({ sessions: [...st.sessions, s] }));
    return s;
  },
  deleteSession(id) {
    set((st) => ({ sessions: st.sessions.filter((s) => s.id !== id) }));
  },

  // ---------- categories ----------
  addCategory(name, color) {
    const c: Category = { id: uid('cat'), name, color };
    set((st) => ({ categories: [...st.categories, c] }));
    return c;
  },
  updateCategory(id, patch) {
    set((st) => ({ categories: st.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  },
  deleteCategory(id) {
    set((st) => ({
      categories: st.categories.filter((c) => c.id !== id),
      tasks: st.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)),
      events: st.events.map((e) => (e.categoryId === id ? { ...e, categoryId: null } : e)),
      notes: st.notes.map((n) => (n.categoryId === id ? { ...n, categoryId: null } : n)),
    }));
  },

  restore(collection, item) {
    set((st) => {
      const list = st[collection] as Array<{ id: string }>;
      if (list.some((x) => x.id === (item as { id: string }).id)) return {};
      return { [collection]: [...list, item] } as Partial<State>;
    });
  },
  replaceAll(backup) {
    set({ ...backup.data, settings: { ...backup.settings, onboarded: true } });
  },
  resetAll() {
    const lang = get().settings.language;
    set({ ...emptySnapshot(), categories: defaultCategories(lang), settings: defaultSettings(lang) });
  },
}));

export const getSnapshot = (): DataSnapshot => {
  const s = useStore.getState();
  return {
    tasks: s.tasks,
    events: s.events,
    habits: s.habits,
    goals: s.goals,
    notes: s.notes,
    sessions: s.sessions,
    categories: s.categories,
  };
};
