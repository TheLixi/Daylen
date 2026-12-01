import { create } from 'zustand';
import type { FocusKind } from '@/data/types';
import { useStore } from '@/store/useStore';
import { playChime } from '@/lib/sound';
import { translate } from '@/i18n';
import { toast } from '@/store/useUI';

/**
 * Timer state lives outside React so it keeps running while you navigate.
 * It is timestamp-based (not tick-counting), so backgrounded tabs stay accurate.
 */
interface TimerState {
  kind: FocusKind;
  /** planned length in seconds */
  planned: number;
  /** epoch ms when the current run ends (running) */
  endsAt: number | null;
  /** seconds left when paused / idle */
  remaining: number;
  startedAt: string | null;
  completedFocus: number;
  taskId: string | null;
  start(): void;
  pause(): void;
  reset(): void;
  skip(): void;
  setKind(kind: FocusKind): void;
  setTask(id: string | null): void;
  tick(): void;
}

const lengthOf = (kind: FocusKind) => {
  const f = useStore.getState().settings.focus;
  const min = kind === 'focus' ? f.focusMinutes : kind === 'short_break' ? f.shortBreakMinutes : f.longBreakMinutes;
  return Math.max(1, min) * 60;
};

let interval: number | undefined;
const ensureTicking = () => {
  if (interval === undefined) interval = window.setInterval(() => useFocusTimer.getState().tick(), 250);
};
const stopTicking = () => {
  window.clearInterval(interval);
  interval = undefined;
};

export const useFocusTimer = create<TimerState>()((set, get) => ({
  kind: 'focus',
  planned: 25 * 60,
  endsAt: null,
  remaining: 25 * 60,
  startedAt: null,
  completedFocus: 0,
  taskId: null,

  start() {
    const s = get();
    if (s.endsAt) return;
    set({ endsAt: Date.now() + s.remaining * 1000, startedAt: s.startedAt ?? new Date().toISOString() });
    ensureTicking();
  },
  pause() {
    const s = get();
    if (!s.endsAt) return;
    set({ remaining: Math.max(0, Math.round((s.endsAt - Date.now()) / 1000)), endsAt: null });
    stopTicking();
  },
  reset() {
    const s = get();
    logPartial(s);
    stopTicking();
    const planned = lengthOf(s.kind);
    set({ endsAt: null, remaining: planned, planned, startedAt: null });
  },
  skip() {
    const s = get();
    logPartial(s);
    stopTicking();
    advance(false);
  },
  setKind(kind) {
    const s = get();
    logPartial(s);
    stopTicking();
    const planned = lengthOf(kind);
    set({ kind, planned, remaining: planned, endsAt: null, startedAt: null });
  },
  setTask(taskId) {
    set({ taskId });
  },
  tick() {
    const s = get();
    if (!s.endsAt) return;
    const left = Math.max(0, Math.round((s.endsAt - Date.now()) / 1000));
    if (left !== s.remaining) set({ remaining: left });
    if (left <= 0) {
      stopTicking();
      complete();
    }
  },
}));

function logPartial(s: TimerState) {
  // Only meaningful (>= 1 min) unfinished focus is recorded, flagged as partial.
  if (!s.startedAt || s.kind !== 'focus') return;
  const left = s.endsAt ? Math.max(0, (s.endsAt - Date.now()) / 1000) : s.remaining;
  const spent = Math.round(s.planned - left);
  if (spent < 60) return;
  useStore.getState().addSession({
    kind: 'focus',
    startedAt: s.startedAt,
    endedAt: new Date().toISOString(),
    seconds: spent,
    plannedSeconds: s.planned,
    completed: false,
    taskId: s.taskId,
  });
}

function complete() {
  const s = useFocusTimer.getState();
  const st = useStore.getState();
  st.addSession({
    kind: s.kind,
    startedAt: s.startedAt ?? new Date(Date.now() - s.planned * 1000).toISOString(),
    endedAt: new Date().toISOString(),
    seconds: s.planned,
    plannedSeconds: s.planned,
    completed: true,
    taskId: s.kind === 'focus' ? s.taskId : null,
  });
  const lang = st.settings.language;
  if (st.settings.focus.sound) playChime(s.kind === 'focus' ? 'focus' : 'break');
  toast(translate(lang, s.kind === 'focus' ? 'focus.sessionDone' : 'focus.breakDone'), { kind: 'info' });
  if (st.settings.notifications.enabled && typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState === 'hidden') {
    try {
      new Notification('Daylen', { body: translate(lang, s.kind === 'focus' ? 'focus.sessionDone' : 'focus.breakDone'), icon: '/icons/icon-192.png' });
    } catch {
      /* ignore */
    }
  }
  advance(s.kind === 'focus');
}

function advance(countFocus: boolean) {
  const s = useFocusTimer.getState();
  const f = useStore.getState().settings.focus;
  let completedFocus = s.completedFocus;
  let next: FocusKind;
  if (s.kind === 'focus') {
    if (countFocus) completedFocus += 1;
    next = completedFocus > 0 && completedFocus % Math.max(1, f.longBreakEvery) === 0 ? 'long_break' : 'short_break';
  } else {
    next = 'focus';
  }
  const planned = lengthOf(next);
  useFocusTimer.setState({ kind: next, planned, remaining: planned, endsAt: null, startedAt: null, completedFocus });
  if (next !== 'focus' && f.autoStartBreaks && countFocus) useFocusTimer.getState().start();
}

/** Keep idle timer in sync when the user changes durations in settings. */
useStore.subscribe((next, prev) => {
  if (next.settings.focus === prev.settings.focus) return;
  const s = useFocusTimer.getState();
  if (s.endsAt || s.startedAt) return;
  const planned = lengthOf(s.kind);
  useFocusTimer.setState({ planned, remaining: planned });
});
