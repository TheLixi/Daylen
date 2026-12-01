import { CalendarDays, ChartColumn, House, Layers, ListTodo, NotebookPen, Repeat, Timer, UserRound, type LucideIcon } from 'lucide-react';
import type { TranslationKey } from '@/i18n';

export interface NavItem {
  to: string;
  label: TranslationKey;
  icon: LucideIcon;
}

export const PRIMARY_TABS: NavItem[] = [
  { to: '/', label: 'nav.today', icon: House },
  { to: '/planner', label: 'nav.planner', icon: CalendarDays },
  { to: '/projects', label: 'nav.projects', icon: Layers },
  { to: '/profile', label: 'nav.profile', icon: UserRound },
];

export const ALL_NAV: NavItem[] = [
  { to: '/', label: 'nav.today', icon: House },
  { to: '/tasks', label: 'nav.tasks', icon: ListTodo },
  { to: '/planner', label: 'nav.planner', icon: CalendarDays },
  { to: '/habits', label: 'nav.habits', icon: Repeat },
  { to: '/projects', label: 'nav.projects', icon: Layers },
  { to: '/focus', label: 'nav.focus', icon: Timer },
  { to: '/notes', label: 'nav.notes', icon: NotebookPen },
  { to: '/insights', label: 'nav.insights', icon: ChartColumn },
];

/** Which bottom-nav tab owns a path (secondary modules live under "Today"). */
export function tabFor(pathname: string): string {
  if (pathname.startsWith('/planner')) return '/planner';
  if (pathname.startsWith('/projects')) return '/projects';
  if (pathname.startsWith('/profile')) return '/profile';
  return '/';
}

export function sectionFor(pathname: string): string {
  const seg = '/' + (pathname.split('/')[1] ?? '');
  return seg === '/' ? '/' : seg;
}
