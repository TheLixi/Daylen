/** ISO local date, e.g. 2026-12-01 */
export type ISODate = string;
/** 24h clock time, e.g. 09:30 */
export type HHMM = string;

export type Priority = 'none' | 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export type RecurrenceFreq = 'daily' | 'weekly' | 'monthly';

export interface Recurrence {
  freq: RecurrenceFreq;
  /** every N units (>=1) */
  interval: number;
  /** for weekly: 0=Sunday..6=Saturday; empty = same weekday as due date */
  weekdays?: number[];
  /** last date (inclusive) a series may occur on; null = forever (events only) */
  until?: ISODate | null;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  status: TaskStatus;
  categoryId: string | null;
  tags: string[];
  subtasks: Subtask[];
  dueDate: ISODate | null;
  /** optional time block on the planner */
  startTime: HHMM | null;
  endTime: HHMM | null;
  recurrence: Recurrence | null;
  projectId: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  archived: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  notes: string;
  date: ISODate;
  start: HHMM;
  end: HHMM;
  categoryId: string | null;
  location: string;
  /** repeating series anchored at `date` */
  recurrence: Recurrence | null;
  /** occurrence dates removed from the series (deleted or detached) */
  exceptions: ISODate[];
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** days of week the habit is planned for, 0=Sunday..6=Saturday */
  days: number[];
  /** times per planned day (usually 1) */
  target: number;
  reminderTime: HHMM | null;
  /** date -> count */
  log: Record<ISODate, number>;
  createdAt: string;
  archived: boolean;
  order: number;
}

export type GoalKind = 'goal' | 'project';
export type GoalHorizon = 'short' | 'long';
export type GoalStatus = 'active' | 'completed';

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
  dueDate: ISODate | null;
}

export interface Goal {
  id: string;
  kind: GoalKind;
  title: string;
  description: string;
  horizon: GoalHorizon;
  color: string;
  targetDate: ISODate | null;
  milestones: Milestone[];
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  categoryId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type FocusKind = 'focus' | 'short_break' | 'long_break';

export interface FocusSession {
  id: string;
  kind: FocusKind;
  startedAt: string;
  endedAt: string;
  /** actual seconds spent */
  seconds: number;
  /** planned seconds */
  plannedSeconds: number;
  completed: boolean;
  taskId: string | null;
}

export type ThemePref = 'dark' | 'light' | 'system';
export type MotionPref = 'full' | 'reduced' | 'system';
export type Language = 'tr' | 'en';
export type Purpose = 'work' | 'study' | 'personal' | 'balance';

export type DashboardCardId =
  | 'focus'
  | 'stats'
  | 'next'
  | 'orbit'
  | 'habits'
  | 'goals'
  | 'weekly'
  | 'quick';

export interface Settings {
  name: string;
  avatarColor: string;
  avatarEmoji: string;
  purpose: Purpose;
  language: Language;
  theme: ThemePref;
  motion: MotionPref;
  weekStart: 0 | 1;
  onboarded: boolean;
  notifications: {
    enabled: boolean;
    tasks: boolean;
    events: boolean;
    habits: boolean;
  };
  focus: {
    focusMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    longBreakEvery: number;
    autoStartBreaks: boolean;
    sound: boolean;
  };
  dashboard: {
    order: DashboardCardId[];
    hidden: DashboardCardId[];
  };
  /** ids of notification items the user dismissed */
  dismissedNotifications: string[];
  lastBackupAt: string | null;
}

export interface DataSnapshot {
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: Goal[];
  notes: Note[];
  sessions: FocusSession[];
  categories: Category[];
}

export type CollectionName = keyof DataSnapshot;

export const COLLECTIONS: CollectionName[] = [
  'tasks',
  'events',
  'habits',
  'goals',
  'notes',
  'sessions',
  'categories',
];
