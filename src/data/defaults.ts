import type { Category, DashboardCardId, Settings } from './types';

export const DASHBOARD_CARDS: DashboardCardId[] = ['focus', 'stats', 'next', 'orbit', 'habits', 'goals', 'weekly', 'quick'];

export const PALETTE = ['#00C8FF', '#2563EB', '#67E8F9', '#8B9CFF', '#34D399', '#FBBF24', '#F472B6', '#FB7185'];

export function defaultSettings(language: 'tr' | 'en' = 'tr'): Settings {
  return {
    name: '',
    avatarColor: '#00C8FF',
    avatarEmoji: '',
    purpose: 'balance',
    language,
    theme: 'dark',
    motion: 'system',
    weekStart: language === 'tr' ? 1 : 0,
    onboarded: false,
    notifications: { enabled: false, tasks: true, events: true, habits: true },
    focus: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakEvery: 4,
      autoStartBreaks: false,
      sound: true,
    },
    dashboard: { order: [...DASHBOARD_CARDS], hidden: [] },
    dismissedNotifications: [],
    lastBackupAt: null,
  };
}

export function defaultCategories(language: 'tr' | 'en'): Category[] {
  const tr = language === 'tr';
  return [
    { id: 'cat_work', name: tr ? 'İş' : 'Work', color: '#2563EB' },
    { id: 'cat_personal', name: tr ? 'Kişisel' : 'Personal', color: '#00C8FF' },
    { id: 'cat_health', name: tr ? 'Sağlık' : 'Health', color: '#34D399' },
    { id: 'cat_home', name: tr ? 'Ev' : 'Home', color: '#FBBF24' },
    { id: 'cat_learning', name: tr ? 'Öğrenme' : 'Learning', color: '#8B9CFF' },
  ];
}
