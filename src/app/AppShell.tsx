import { Suspense, lazy, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useNavigate, useRoutes, type RouteObject } from 'react-router-dom';
import { registerBackButton } from '@/lib/native';
import { useUI } from '@/store/useUI';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { QuickAdd } from '@/components/layout/QuickAdd';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { NotificationCenter } from '@/components/layout/NotificationCenter';
import { SheetHost } from '@/features/sheets/SheetHost';
import { PageSkeleton } from './PageSkeleton';
import { useReminderScheduler } from './effects';
import { LivingAmbient } from '@/components/layout/LivingAmbient';
import { sectionFor } from '@/components/layout/nav';

const TodayPage = lazy(() => import('@/features/today/TodayPage'));
const TasksPage = lazy(() => import('@/features/tasks/TasksPage'));
const PlannerPage = lazy(() => import('@/features/planner/PlannerPage'));
const HabitsPage = lazy(() => import('@/features/habits/HabitsPage'));
const ProjectsPage = lazy(() => import('@/features/projects/ProjectsPage'));
const ProjectDetail = lazy(() => import('@/features/projects/ProjectDetail'));
const FocusPage = lazy(() => import('@/features/focus/FocusPage'));
const NotesPage = lazy(() => import('@/features/notes/NotesPage'));
const InsightsPage = lazy(() => import('@/features/insights/InsightsPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));

const routes: RouteObject[] = [
  { path: '/', element: <TodayPage /> },
  { path: '/tasks', element: <TasksPage /> },
  { path: '/planner', element: <PlannerPage /> },
  { path: '/habits', element: <HabitsPage /> },
  { path: '/projects', element: <ProjectsPage /> },
  { path: '/projects/:id', element: <ProjectDetail /> },
  { path: '/focus', element: <FocusPage /> },
  { path: '/notes', element: <NotesPage /> },
  { path: '/notes/:id', element: <NotesPage /> },
  { path: '/insights', element: <InsightsPage /> },
  { path: '/profile', element: <ProfilePage /> },
  { path: '*', element: <TodayPage /> },
];

export function AppShell() {
  const location = useLocation();
  const element = useRoutes(routes, location);
  useReminderScheduler();

  const key = sectionFor(location.pathname) + (/^\/projects\/./.test(location.pathname) ? ':detail' : '');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [key]);

  const navigate = useNavigate();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void registerBackButton({
      closeOverlay: () => {
        const ui = useUI.getState();
        if (ui.confirmRequest) return ui.settleConfirm(false), true;
        if (ui.sheet) return ui.closeSheet(), true;
        if (ui.paletteOpen) return ui.setPalette(false), true;
        if (ui.quickAddOpen) return ui.setQuickAdd(false), true;
        if (ui.notificationsOpen) return ui.setNotifications(false), true;
        return false;
      },
      canGoBack: () => pathRef.current !== '/',
      goBack: () => (window.history.length > 1 ? navigate(-1) : navigate('/', { replace: true })),
    }).then((d) => (cancelled ? d() : (dispose = d)));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [navigate]);

  return (
    <motion.div
      className="relative flex min-h-dvh"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <LivingAmbient />
      <Sidebar />
      <main className="relative z-10 min-w-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 30 } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
            className="mx-auto w-full max-w-[1180px] px-4 pb-36 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pb-16"
          >
            <Suspense fallback={<PageSkeleton />}>{element}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomNav />
      <QuickAdd />
      <CommandPalette />
      <NotificationCenter />
      <SheetHost />
    </motion.div>
  );
}
