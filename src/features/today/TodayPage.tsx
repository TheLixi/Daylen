import { useMemo, useState } from 'react';
import { motion, Reorder } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChartColumn, ChevronRight, Eye, EyeOff, GripVertical, ListTodo, NotebookPen, Repeat, Search, SlidersHorizontal, Sparkles, Target, Timer } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { useNow } from '@/lib/hooks';
import { computeDailyFocus } from '@/lib/focusEngine';
import { completedBetween, createdOn, dailySeries, goalProgress, habitDone, habitsForDay, tasksForDay, timelineForDay } from '@/lib/stats';
import { formatDate, formatDuration, minutesToTime, weekDates } from '@/lib/date';
import { AnimatedNumber, ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { IconButton } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { HabitIcon } from '@/components/ui/Icons';
import { useNotifications } from '@/components/layout/NotificationCenter';
import type { DashboardCardId } from '@/data/types';
import { cn } from '@/lib/cn';
import { WeeklyChart } from './WeeklyChart';
import { OrbitCard, dashboardOrder } from './OrbitCard';
import { Avatar } from '@/features/profile/Avatar';

const card = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 240, damping: 26 } },
};

export default function TodayPage() {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { date, minutes } = useNow();
  const { tasks, events, habits, goals, sessions, settings, categories } = useStore();
  const setNotifications = useUI((s) => s.setNotifications);
  const setPalette = useUI((s) => s.setPalette);
  const openSheet = useUI((s) => s.openSheet);
  const notifications = useNotifications();
  const [customizing, setCustomizing] = useState(false);

  const focus = useMemo(() => computeDailyFocus(tasks, events, habits, date, minutes), [tasks, events, habits, date, minutes]);
  const dayTasks = useMemo(() => tasksForDay(tasks, date), [tasks, date]);
  const week = useMemo(() => weekDates(date, settings.weekStart), [date, settings.weekStart]);
  const completedWeek = useMemo(() => completedBetween(tasks, week[0], week[6]).length, [tasks, week]);
  const inProgress = useMemo(() => tasks.filter((x) => x.status === 'in_progress' && !x.archived), [tasks]);
  const series = useMemo(() => dailySeries(tasks, sessions, week[0], week[6]), [tasks, sessions, week]);
  const timeline = useMemo(() => timelineForDay(tasks, events, date), [tasks, events, date]);
  const upcoming = timeline.filter((i) => i.end > minutes && !i.done);
  const todaysHabits = habitsForDay(habits, date);
  const habitsDone = todaysHabits.filter((h) => habitDone(h, date)).length;
  const activeGoals = goals.filter((g) => g.status === 'active');
  const openToday = dayTasks.filter((x) => x.status !== 'done');
  const otherTitles = openToday.filter((x) => !focus.highImpact.includes(x)).slice(0, 2);

  const hour = Math.floor(minutes / 60);
  const greet = hour < 5 ? t('greet.night') : hour < 12 ? t('greet.morning') : hour < 18 ? t('greet.afternoon') : hour < 22 ? t('greet.evening') : t('greet.night');
  const name = settings.name.trim().split(' ')[0];
  const loadLabel = { light: t('today.light'), moderate: t('today.moderate'), heavy: t('today.heavy') }[focus.load];

  const order = dashboardOrder(settings.dashboard.order);
  const visible = order.filter((c) => !settings.dashboard.hidden.includes(c));
  const cat = (id: string | null) => categories.find((c) => c.id === id);

  const cards: Record<DashboardCardId, React.ReactNode> = {
    orbit: (
      <motion.section variants={card} className="card orbit-card col-span-2 p-4 md:col-span-4 md:p-5">
        <OrbitCard items={timeline} minutes={minutes} categories={categories}
          untimed={openToday.filter((task) => !timeline.some(item => item.kind === 'task' && item.id === task.id)).length}
          onPlanner={() => navigate('/planner')}
          onAdd={() => openSheet({ type: 'event', defaults: { date } })}
          onItem={(item) => item.kind === 'event'
            ? openSheet({ type: 'event', id: item.id, occurrence: item.recurring ? date : undefined })
            : openSheet({ type: 'task', id: item.id })} />
      </motion.section>
    ),
    focus: (
      <motion.button
        variants={card}
        whileTap={{ scale: 0.985 }}
        onClick={() => navigate('/tasks')}
        className="neon-card col-span-2 p-4 text-left md:col-span-4 md:p-5"
      >
        <span className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-ice/30 blur-3xl" aria-hidden />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-wide text-white/70">
              <Sparkles size={11} /> {t('today.focusHint')}
            </p>
            <p className="mt-1.5 text-[19px] font-medium tracking-tight md:text-[22px]">{t('today.focusLabel')}</p>
            <p className="mt-1 text-[13px] text-white/80">
              {loadLabel}
              <span className="mx-1.5 opacity-60">•</span>
              <span className="font-medium text-ice">{focus.highImpact.length ? t('today.highImpact', { n: focus.highImpact.length }) : t('today.noFocus')}</span>
              {focus.overdue > 0 && (
                <>
                  <span className="mx-1.5 opacity-60">•</span>
                  <span className="text-[#ffb3c0]">{t('today.overdueCount', { n: focus.overdue })}</span>
                </>
              )}
            </p>
          </div>
          <ChevronRight size={18} className="mt-1 shrink-0 text-white/60" />
        </div>
        {focus.highImpact.length > 0 && (
          <ul className="relative mt-3 flex flex-col gap-1.5">
            {focus.highImpact.map((task) => (
              <li key={task.id} className="flex items-center gap-2 text-[13px] text-white/90">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ice shadow-[0_0_8px_#67e8f9]" />
                <span className="truncate">{task.title}</span>
              </li>
            ))}
          </ul>
        )}
      </motion.button>
    ),
    stats: (
      <>
        <motion.button variants={card} whileTap={{ scale: 0.98 }} onClick={() => navigate('/tasks')} className="card col-span-2 flex p-4 text-left md:col-span-2">
          <div className="flex min-w-0 flex-1 gap-3">
            <span className="accent-bar shrink-0" />
            <div className="flex flex-col justify-between">
              <AnimatedNumber value={focus.openCount} className="num text-[44px]" />
              <div className="mt-2">
                <p className="text-[13.5px] font-medium">{t('today.currentTasks')}</p>
                <p className="label">{t('today.addedToday', { n: createdOn(tasks, date) })}</p>
              </div>
            </div>
          </div>
          <div className="ml-3 flex min-w-0 flex-1 flex-col border-l border-line pl-3">
            {openToday.length === 0 ? (
              <p className="text-[12px] text-muted">{t('tasks.empty.title')}</p>
            ) : (
              <>
                {[...focus.highImpact, ...otherTitles].slice(0, 3).map((x, i) => (
                  <p key={x.id} className={cn('truncate text-[12px]', i === 0 ? 'font-medium text-fg' : i === 1 ? 'text-fg/70' : 'text-muted')}>
                    {x.title}
                  </p>
                ))}
                {openToday.length > 3 && (
                  <p className="mt-auto pt-1 text-[12px] font-medium text-neon">
                    +{openToday.length - 3} {t('common.more')}
                  </p>
                )}
              </>
            )}
          </div>
        </motion.button>
        <motion.button variants={card} whileTap={{ scale: 0.97 }} onClick={() => navigate('/tasks')} className="card col-span-1 flex gap-3 p-4 text-left">
          <span className="accent-bar shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <AnimatedNumber value={inProgress.length} className="num text-[40px]" />
            <p className="mt-2 text-[13.5px] font-medium">{t('today.inProgress')}</p>
            <p className="label truncate">{focus.remainingMinutes > 0 ? t('today.timeLeft', { t: formatDuration(focus.remainingMinutes * 60, locale) }) : '—'}</p>
            <ProgressBar className="mt-2 !h-1" value={dayTasks.length ? dayTasks.filter((x) => x.status === 'done').length / dayTasks.length : 0} />
          </div>
        </motion.button>
        <motion.button variants={card} whileTap={{ scale: 0.97 }} onClick={() => navigate('/insights')} className="card col-span-1 flex flex-col p-4 text-left">
          <AnimatedNumber value={completedWeek} className="num text-[40px]" />
          <p className="mt-2 text-[13.5px] font-medium">{t('today.completedWeek')}</p>
          <p className="label">{t('today.thisWeek')}</p>
        </motion.button>
      </>
    ),
    next: (
      <motion.section variants={card} className="col-span-2 md:col-span-2">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h2 className="text-[17px] font-medium tracking-tight">{t('today.next')}</h2>
          <button onClick={() => navigate('/planner')} className="flex min-h-11 items-center text-[13px] text-muted hover:text-neon">
            {t('common.seeAll')}
          </button>
        </div>
        {upcoming.length === 0 ? (
          <div className="card-soft flex items-center gap-3 p-4 text-[13px] text-muted">
            <Timer size={18} className="text-neon" /> {t('today.nothingNext')}
          </div>
        ) : (
          <div className="grid gap-2">
            {upcoming.slice(0, 2).map((item, i) => {
              const c = cat(item.categoryId);
              return (
                <motion.button
                  key={`${item.kind}:${item.id}`}
                  whileTap={{ scale: 0.98 }}
                  onClick={() =>
                    item.kind === 'event'
                      ? openSheet({ type: 'event', id: item.id, occurrence: item.recurring ? date : undefined })
                      : openSheet({ type: 'task', id: item.id })
                  }
                  className={cn(
                    'flex w-full gap-3 p-4 text-left',
                    i === 0
                      ? 'card relative z-10 shadow-[0_0_0_1px_rgba(0,200,255,0.18),0_18px_40px_-14px_rgba(0,160,255,0.35)]'
                      : 'card-soft relative',
                  )}
                >
                  <span className="accent-bar shrink-0" style={c ? { background: c.color, boxShadow: `0 0 10px ${c.color}` } : undefined} />
                  <div className="min-w-0">
                    <p className="label">{c?.name ?? (item.kind === 'task' ? t('quick.task') : t('quick.event'))}</p>
                    <p className="truncate text-[15px] font-medium">{item.title}</p>
                    <p className="label mt-0.5 tabular-nums">
                      {minutesToTime(item.start)} – {minutesToTime(item.end)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </motion.section>
    ),
    habits: (
      <motion.button variants={card} whileTap={{ scale: 0.98 }} onClick={() => navigate('/habits')} className="card col-span-2 flex items-center gap-4 p-4 text-left md:col-span-2">
        <ProgressRing value={todaysHabits.length ? habitsDone / todaysHabits.length : 0} size={64} stroke={6}>
          <span className="text-[13px] font-medium tabular-nums">
            {habitsDone}/{todaysHabits.length}
          </span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{t('today.habits')}</p>
          <p className="label">{todaysHabits.length ? t('today.habitsDone', { done: habitsDone, total: todaysHabits.length }) : t('habits.empty.title')}</p>
          <div className="mt-2 flex gap-1.5">
            {todaysHabits.slice(0, 6).map((h) => (
              <span
                key={h.id}
                className={cn('flex h-7 w-7 items-center justify-center rounded-lg border', habitDone(h, date) ? 'border-transparent text-on-neon' : 'border-line text-muted')}
                style={habitDone(h, date) ? { background: h.color, boxShadow: `0 0 12px -2px ${h.color}` } : undefined}
              >
                <HabitIcon name={h.icon} size={14} />
              </span>
            ))}
          </div>
        </div>
        <Repeat size={18} className="text-muted" />
      </motion.button>
    ),
    goals: (
      <motion.section variants={card} className="card col-span-2 p-4 md:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <p className="flex items-center gap-2 text-[15px] font-medium">
            <Target size={16} className="text-neon" /> {t('today.goals')}
          </p>
          <button onClick={() => navigate('/projects')} className="flex min-h-11 items-center text-[13px] text-muted hover:text-neon">
            {t('common.seeAll')}
          </button>
        </div>
        {activeGoals.length === 0 ? (
          <button onClick={() => openSheet({ type: 'goal', defaults: { kind: 'goal' } })} className="w-full rounded-xl border border-dashed border-line py-4 text-[13px] text-muted hover:border-neon/40 hover:text-fg">
            + {t('projects.newGoal')}
          </button>
        ) : (
          <ul className="flex flex-col gap-3">
            {activeGoals.slice(0, 3).map((g) => {
              const p = goalProgress(g, tasks);
              return (
                <li key={g.id}>
                  <button className="w-full text-left" onClick={() => navigate(`/projects/${g.id}`)}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate">{g.title}</span>
                      <span className="shrink-0 tabular-nums text-muted">{Math.round(p.pct * 100)}%</span>
                    </div>
                    <ProgressBar value={p.pct} color={`linear-gradient(90deg, ${g.color}99, ${g.color})`} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </motion.section>
    ),
    weekly: (
      <motion.section variants={card} className="card col-span-2 p-4">
        <div className="mb-1 flex items-center justify-between">
          <div>
            <p className="text-[15px] font-medium">{t('today.weekly')}</p>
            <p className="label">{t('today.weeklySub')}</p>
          </div>
          <button onClick={() => navigate('/insights')} className="flex min-h-11 items-center text-[13px] text-muted hover:text-neon">
            {t('common.seeAll')}
          </button>
        </div>
        <WeeklyChart data={series} today={date} locale={locale} />
      </motion.section>
    ),
    quick: (
      <motion.section variants={card} className="col-span-2 md:col-span-4">
        <div className="scroll-x -mx-4 flex gap-2 px-4 md:mx-0 md:px-0">
          {[
            { to: '/tasks', icon: ListTodo, label: t('nav.tasks') },
            { to: '/habits', icon: Repeat, label: t('nav.habits') },
            { to: '/focus', icon: Timer, label: t('nav.focus') },
            { to: '/notes', icon: NotebookPen, label: t('nav.notes') },
            { to: '/insights', icon: ChartColumn, label: t('nav.insights') },
          ].map((q) => (
            <motion.button
              key={q.to}
              whileTap={{ scale: 0.94 }}
              whileHover={{ y: -2 }}
              onClick={() => navigate(q.to)}
              className="card-soft flex shrink-0 items-center gap-2.5 py-2.5 pl-2.5 pr-4 text-[13.5px] md:flex-1"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neon/12 text-neon">
                <q.icon size={16} />
              </span>
              {q.label}
            </motion.button>
          ))}
        </div>
      </motion.section>
    ),
  };

  return (
    <div className="pt-3 md:pt-8">
      <header className="mb-5 flex items-start justify-between gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} className="min-w-0">
          <p className="mb-1 text-[12px] capitalize text-muted">{formatDate(date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-balance text-[24px] font-medium leading-tight tracking-[-0.035em] md:text-[34px]">
            {name ? `${greet}, ${name}!` : `${greet}!`}
          </h1>
          <p className="mt-0.5 text-[13px] text-muted">{t(`today.subtitle.${focus.mood}`)}</p>
        </motion.div>
        <div className="flex shrink-0 items-center gap-2">
          <IconButton label={t('nav.search')} onClick={() => setPalette(true)} className="lg:hidden">
            <Search size={18} />
          </IconButton>
          <IconButton label={t('notif.title')} onClick={() => setNotifications(true)}>
            <Bell size={18} />
            {notifications.length > 0 && <span className="pulse-dot absolute right-2 top-2 h-2 w-2 rounded-full bg-neon" />}
          </IconButton>
          <button onClick={() => navigate('/profile')} className="lg:hidden" aria-label={t('nav.profile')}>
            <Avatar size={40} />
          </button>
        </div>
      </header>

      <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }} className="grid grid-cols-2 gap-3 md:grid-flow-dense md:grid-cols-4 md:gap-4">
        {visible.map((id) => (
          <DashboardSlot key={id}>{cards[id]}</DashboardSlot>
        ))}
      </motion.div>

      <div className="mt-6 flex justify-center">
        <button onClick={() => setCustomizing(true)} className="flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-[13px] text-muted hover:bg-surface hover:text-fg">
          <SlidersHorizontal size={14} /> {t('today.customize')}
        </button>
      </div>

      <CustomizeSheet open={customizing} onClose={() => setCustomizing(false)} />
    </div>
  );
}

/** Lets fragments (the stats group) participate directly in the grid. */
function DashboardSlot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function CustomizeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const dashboard = useStore((s) => s.settings.dashboard);
  const update = useStore((s) => s.updateSettings);
  const order = dashboardOrder(dashboard.order);
  return (
    <Sheet open={open} onClose={onClose} title={t('today.customizeTitle')}>
      <p className="mb-3 text-[13px] text-muted">{t('today.customizeHint')}</p>
      <Reorder.Group axis="y" values={order} onReorder={(o: DashboardCardId[]) => update({ dashboard: { ...dashboard, order: o } })} className="flex flex-col gap-2 pb-4">
        {order.map((id) => {
          const hidden = dashboard.hidden.includes(id);
          return (
            <Reorder.Item key={id} value={id} className="card-soft flex cursor-grab items-center gap-3 px-3 py-3 active:cursor-grabbing" whileDrag={{ scale: 1.03, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.6)' }}>
              <GripVertical size={16} className="text-muted" />
              <span className={cn('flex-1 text-[14px]', hidden && 'text-muted line-through')}>{t(`card.${id}`)}</span>
              <button
                onClick={() => update({ dashboard: { ...dashboard, order, hidden: hidden ? dashboard.hidden.filter((x) => x !== id) : [...dashboard.hidden, id] } })}
                className="rounded-lg p-1.5 text-muted hover:text-fg"
                aria-label={hidden ? 'show' : 'hide'}
                aria-pressed={!hidden}
              >
                {hidden ? <EyeOff size={16} /> : <Eye size={16} className="text-neon" />}
              </button>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
    </Sheet>
  );
}
