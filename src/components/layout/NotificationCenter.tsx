import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, BellRing, CalendarClock, HardDrive, Repeat, X } from 'lucide-react';
import { useT } from '@/i18n';
import { useUI } from '@/store/useUI';
import { useStore } from '@/store/useStore';
import { useNow } from '@/lib/hooks';
import { deriveNotifications, type AppNotification } from '@/lib/notifications';
import { Sheet } from '@/components/ui/Sheet';
import { EmptyState } from '@/components/ui/Feedback';

const ICONS: Record<AppNotification['kind'], React.ComponentType<{ size?: number }>> = {
  overdue: AlertTriangle,
  due: BellRing,
  event: CalendarClock,
  habits: Repeat,
  backup: HardDrive,
};

export function useNotifications() {
  const t = useT();
  const { date, minutes } = useNow(60_000);
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.events);
  const habits = useStore((s) => s.habits);
  const settings = useStore((s) => s.settings);
  return useMemo(
    () => deriveNotifications({ tasks, events, habits, settings }, date, minutes, t),
    [tasks, events, habits, settings, date, minutes, t],
  );
}

export function NotificationCenter() {
  const open = useUI((s) => s.notificationsOpen);
  const setOpen = useUI((s) => s.setNotifications);
  const items = useNotifications();
  const t = useT();
  const navigate = useNavigate();
  const dismissed = useStore((s) => s.settings.dismissedNotifications);
  const updateSettings = useStore((s) => s.updateSettings);

  const dismiss = (ids: string[]) => updateSettings({ dismissedNotifications: [...dismissed, ...ids].slice(-200) });

  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={t('notif.title')}>
      {items.length === 0 ? (
        <EmptyState compact icon={<BellRing size={26} />} title={t('notif.empty')} />
      ) : (
        <div className="pb-2">
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {items.map((n) => {
                const Icon = ICONS[n.kind];
                return (
                  <motion.li
                    key={n.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 40, height: 0, marginBottom: -8 }}
                    className="card-soft flex items-start gap-3 p-3"
                  >
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${n.kind === 'overdue' ? 'bg-[#ff8a9b]/12 text-[#ff8a9b]' : 'bg-neon/12 text-neon'}`}>
                      <Icon size={17} />
                    </span>
                    <button
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        setOpen(false);
                        navigate(n.href);
                      }}
                    >
                      <p className="text-[14px] font-medium leading-snug">{n.title}</p>
                      {n.body && <p className="mt-0.5 truncate text-[12.5px] text-muted">{n.body}</p>}
                    </button>
                    <button onClick={() => dismiss([n.id])} className="p-1 text-muted hover:text-fg" aria-label={t('common.close')}>
                      <X size={15} />
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <button onClick={() => dismiss(items.map((i) => i.id))} className="mt-3 w-full py-2 text-center text-[13px] text-muted hover:text-fg">
            {t('notif.dismissAll')}
          </button>
        </div>
      )}
    </Sheet>
  );
}
