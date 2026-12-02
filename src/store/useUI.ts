import { create } from 'zustand';
import type { CalendarEvent, Goal, Habit, Task } from '@/data/types';

export type SheetState =
  | { type: 'task'; id?: string; defaults?: Partial<Task> }
  | { type: 'event'; id?: string; defaults?: Partial<CalendarEvent>; /** date of the clicked occurrence of a repeating event */ occurrence?: string }
  | { type: 'habit'; id?: string; defaults?: Partial<Habit> }
  | { type: 'goal'; id?: string; defaults?: Partial<Goal> }
  | null;

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
  action?: { label: string; onClick: () => void };
  /** Stays until the user acts on it or closes it (e.g. "new version ready"). */
  persistent?: boolean;
}

export interface ConfirmRequest {
  title: string;
  body?: string;
  confirmLabel: string;
  danger?: boolean;
  /** user must type this word to enable the confirm button */
  requireText?: string;
  resolve: (ok: boolean) => void;
}

interface UIState {
  sheet: SheetState;
  quickAddOpen: boolean;
  paletteOpen: boolean;
  notificationsOpen: boolean;
  sidebarCollapsed: boolean;
  toasts: Toast[];
  confirmRequest: ConfirmRequest | null;
  openSheet(s: Exclude<SheetState, null>): void;
  closeSheet(): void;
  setQuickAdd(open: boolean): void;
  setPalette(open: boolean): void;
  setNotifications(open: boolean): void;
  toggleSidebar(): void;
  toast(message: string, opts?: Partial<Omit<Toast, 'id' | 'message'>>): void;
  dismissToast(id: number): void;
  confirm(req: Omit<ConfirmRequest, 'resolve'>): Promise<boolean>;
  settleConfirm(ok: boolean): void;
}

let toastSeq = 1;

const readCollapsed = () => {
  try {
    return localStorage.getItem('daylen.sidebar') === 'collapsed';
  } catch {
    return false;
  }
};

export const useUI = create<UIState>()((set, get) => ({
  sheet: null,
  quickAddOpen: false,
  paletteOpen: false,
  notificationsOpen: false,
  sidebarCollapsed: readCollapsed(),
  toasts: [],
  confirmRequest: null,
  openSheet: (sheet) => set({ sheet, quickAddOpen: false, paletteOpen: false }),
  closeSheet: () => set({ sheet: null }),
  setQuickAdd: (quickAddOpen) => set({ quickAddOpen }),
  setPalette: (paletteOpen) => set({ paletteOpen, quickAddOpen: false }),
  setNotifications: (notificationsOpen) => set({ notificationsOpen }),
  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    try {
      localStorage.setItem('daylen.sidebar', next ? 'collapsed' : 'expanded');
    } catch {
      /* ignore */
    }
    set({ sidebarCollapsed: next });
  },
  toast: (message, opts = {}) => {
    const id = toastSeq++;
    const next: Toast = { id, message, kind: opts.kind ?? 'success', action: opts.action, persistent: opts.persistent };
    set((s) => {
      // Persistent toasts are never pushed out by a burst of short-lived ones.
      const sticky = s.toasts.filter((t) => t.persistent);
      return { toasts: [...sticky, ...s.toasts.filter((t) => !t.persistent).slice(-2), next] };
    });
    if (!opts.persistent) window.setTimeout(() => get().dismissToast(id), opts.action ? 5200 : 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  confirm: (req) =>
    new Promise<boolean>((resolve) => {
      get().confirmRequest?.resolve(false);
      set({ confirmRequest: { ...req, resolve } });
    }),
  settleConfirm: (ok) => {
    get().confirmRequest?.resolve(ok);
    set({ confirmRequest: null });
  },
}));

export const toast = (message: string, opts?: Partial<Omit<Toast, 'id' | 'message'>>) => useUI.getState().toast(message, opts);
export const confirmAction = (req: Omit<ConfirmRequest, 'resolve'>) => useUI.getState().confirm(req);
