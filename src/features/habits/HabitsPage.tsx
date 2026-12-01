import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Sprout } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/Feedback';
import { ProgressRing } from '@/components/ui/Progress';
import { HabitIcon } from '@/components/ui/Icons';
import { addDays, formatDate, isoToLocalDate, rangeDates, weekDates } from '@/lib/date';
import { habitDone, habitProgress, habitRate, habitRun, habitsForDay, isPlanned } from '@/lib/stats';
import { useNow } from '@/lib/hooks';
import { haptic } from '@/lib/device';
import type { Habit } from '@/data/types';
import { cn } from '@/lib/cn';

export default function HabitsPage() {
  const t = useT();
  const { date } = useNow();
  const habits = useStore((s) => s.habits);
  const weekStart = useStore((s) => s.settings.weekStart);
  const openSheet = useUI((s) => s.openSheet);
  const [view, setView] = useState<'week' | 'month'>('week');

  const active = useMemo(() => habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order), [habits]);
  const today = habitsForDay(habits, date);
  const done = today.filter((h) => habitDone(h, date)).length;
  const overall = useMemo(() => {
    const rates = active.map((h) => habitRate(h, addDays(date, -29), date, date)).filter((r): r is number => r !== null);
    return rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  }, [active, date]);
  const kind = overall === null ? 'start' : overall >= 0.75 ? 'great' : overall >= 0.4 ? 'steady' : 'start';

  return (
    <div>
      <PageHeader
        back="/"
        title={t('habits.title')}
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={() => openSheet({ type: 'habit' })} aria-label={t('habits.new')}>
            <span className="hidden sm:inline">{t('habits.new')}</span>
          </Button>
        }
      />

      {active.length === 0 ? (
        <EmptyState
          icon={<Sprout size={26} />}
          title={t('habits.empty.title')}
          body={t('habits.empty.body')}
          action={
            <Button variant="primary" icon={<Plus size={16} />} onClick={() => openSheet({ type: 'habit' })}>
              {t('habits.new')}
            </Button>
          }
        />
      ) : (
        <>
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card mb-4 flex items-center gap-5 p-5">
            <ProgressRing value={today.length ? done / today.length : 0} size={92} stroke={8}>
              <div className="text-center">
                <p className="num text-[26px]">
                  {done}
                  <span className="text-[15px] text-muted">/{today.length}</span>
                </p>
              </div>
            </ProgressRing>
            <div className="min-w-0">
              <p className="label">{t('habits.todayProgress')}</p>
              <p className="mt-0.5 text-[19px] font-medium tracking-tight">{t(`habits.kind.${kind}`)}</p>
              {overall !== null && (
                <p className="mt-1 text-[12.5px] text-muted">
                  {t('habits.consistency')} · {t('habits.last30')}: <span className="font-medium text-neon">{Math.round(overall * 100)}%</span>
                </p>
              )}
            </div>
          </motion.section>

          <div className="mb-3 flex justify-end">
            <SegmentedControl
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'week', label: t('habits.view.week') },
                { value: 'month', label: t('habits.view.month') },
              ]}
            />
          </div>

          <motion.ul initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {active.map((h) => (
              <motion.li key={h.id} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
                <HabitCard habit={h} date={date} view={view} weekStart={weekStart} />
              </motion.li>
            ))}
          </motion.ul>
        </>
      )}
    </div>
  );
}

function HabitCard({ habit, date, view, weekStart }: { habit: Habit; date: string; view: 'week' | 'month'; weekStart: 0 | 1 }) {
  const t = useT();
  const locale = useLocale();
  const check = useStore((s) => s.checkHabit);
  const openSheet = useUI((s) => s.openSheet);
  const run = habitRun(habit, date);
  const rate = habitRate(habit, addDays(date, -29), date, date);
  const plannedToday = isPlanned(habit, date);
  const progress = habitProgress(habit, date);
  const created = isoToLocalDate(habit.createdAt);
  const days = view === 'week' ? weekDates(date, weekStart) : rangeDates(addDays(date, -34), date);

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <button onClick={() => openSheet({ type: 'habit', id: habit.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${habit.color} 16%, transparent)`, color: habit.color }}>
            <HabitIcon name={habit.icon} size={20} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-medium">{habit.name}</span>
            <span className="block text-[12px] text-muted">
              {rate !== null ? `${Math.round(rate * 100)}% · ${t('habits.last30').toLocaleLowerCase(locale)}` : t('habits.kind.start')}
              {run >= 2 && <span className="text-neon"> · {t('habits.streakSoft', { n: run })}</span>}
            </span>
          </span>
        </button>
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => {
            haptic(10);
            check(habit.id, date);
          }}
          aria-label={habit.name}
          aria-pressed={progress >= 1}
          className="relative"
        >
          <ProgressRing value={progress} size={48} stroke={4} color={habit.color}>
            <motion.span
              animate={{ scale: progress >= 1 ? 1 : 0.85, background: progress >= 1 ? habit.color : 'rgba(0,0,0,0)' }}
              className={cn('flex h-9 w-9 items-center justify-center rounded-full', progress >= 1 ? 'text-[#021018]' : 'text-muted')}
            >
              {habit.target > 1 && progress < 1 ? (
                <span className="text-[12px] font-semibold tabular-nums">
                  {habit.log[date] ?? 0}/{habit.target}
                </span>
              ) : (
                <HabitIcon name={habit.icon} size={16} />
              )}
            </motion.span>
          </ProgressRing>
          {!plannedToday && <span className="sr-only">{t('habits.restDay')}</span>}
        </motion.button>
      </div>

      {view === 'week' ? (
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const planned = isPlanned(habit, d);
            const isDone = habitDone(habit, d);
            const future = d > date;
            const before = d < created;
            return (
              <button
                key={d}
                disabled={future}
                onClick={() => check(habit.id, d)}
                className="flex flex-col items-center gap-1.5 disabled:opacity-40"
                aria-label={`${formatDate(d, locale, { weekday: 'long' })}${isDone ? ' ✓' : ''}`}
              >
                <span className="text-[10.5px] capitalize text-muted">{formatDate(d, locale, { weekday: 'narrow' })}</span>
                <motion.span
                  initial={false}
                  animate={{ scale: isDone ? 1 : 0.9 }}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border text-[11px] tabular-nums',
                    isDone ? 'border-transparent text-[#021018]' : planned && !before ? 'border-line text-muted' : 'border-dashed border-line/60 text-muted/40',
                    d === date && !isDone && 'border-neon/60',
                  )}
                  style={isDone ? { background: habit.color, boxShadow: `0 0 14px -3px ${habit.color}` } : undefined}
                >
                  {Number(d.slice(8))}
                </motion.span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-4">
          <p className="mb-2 text-[11px] text-muted">{t('habits.history')}</p>
          <div className="grid grid-flow-col grid-rows-5 gap-1" style={{ gridAutoColumns: 'minmax(0,1fr)' }}>
            {days.map((d) => {
              const isDone = habitDone(habit, d);
              const partial = !isDone && (habit.log[d] ?? 0) > 0;
              const planned = isPlanned(habit, d) && d >= created;
              return (
                <span
                  key={d}
                  title={formatDate(d, locale, { day: 'numeric', month: 'short' })}
                  className={cn('aspect-square rounded-[5px]', !planned && !isDone && 'opacity-30')}
                  style={{
                    background: isDone ? habit.color : partial ? `color-mix(in srgb, ${habit.color} 45%, var(--surface))` : 'var(--surface)',
                    boxShadow: isDone ? `0 0 8px -2px ${habit.color}` : undefined,
                  }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
