import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useMediaQuery, useNow } from '@/lib/hooks';
import { dueReminders } from '@/lib/notifications';
import { create } from 'zustand';
import { setSystemBarsTheme } from '@/lib/native';

/** Applies theme, motion preference and language to <html>. */
export function useDocumentPreferences() {
  const theme = useStore((s) => s.settings.theme);
  const motionPref = useStore((s) => s.settings.motion);
  const lang = useStore((s) => s.settings.language);
  const systemLight = useMediaQuery('(prefers-color-scheme: light)');
  const resolved = theme === 'system' ? (systemLight ? 'light' : 'dark') : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    try {
      localStorage.setItem('daylen.theme', theme);
    } catch {
      /* ignore */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'light' ? '#F3F6FA' : '#06080D');
    void setSystemBarsTheme(resolved);
  }, [resolved, theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = motionPref;
  }, [motionPref]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
}

/**
 * While the app is open, fires system notifications for events, time-blocked
 * tasks and habit reminders. (Background push needs a server — not in v1.)
 */
export function useReminderScheduler() {
  const enabled = useStore((s) => s.settings.notifications.enabled);
  const { date, minutes } = useNow(20_000);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const st = useStore.getState();
    const due = dueReminders(st, date, minutes);
    for (const r of due) {
      const key = `${date}:${r.id}`;
      if (fired.current.has(key)) continue;
      fired.current.add(key);
      void showSystemNotification(r.title, r.body, key);
    }
  }, [enabled, date, minutes]);
}

async function showSystemNotification(title: string, body: string, tag: string) {
  const options: NotificationOptions = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return reg.showNotification(title, options);
  } catch {
    /* fall through */
  }
  try {
    new Notification(title, options);
  } catch {
    /* ignore */
  }
}

interface InstallState {
  prompt: (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null;
}
export const useInstall = create<InstallState>(() => ({ prompt: null }));

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    useInstall.setState({ prompt: e as InstallState['prompt'] });
  });
  window.addEventListener('appinstalled', () => useInstall.setState({ prompt: null }));
}
