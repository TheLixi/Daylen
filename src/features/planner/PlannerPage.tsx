import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck2, ChevronLeft, ChevronRight, Plus, Repeat } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { IconButton } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/Controls';
import { TaskCheck } from '@/components/ui/TaskCheck';
import { addDays, addMonths, formatDate, isSameMonth, minutesToTime, monthGrid, today, weekDates } from '@/lib/date';
import { eventOccursOn, timelineForDay } from '@/lib/stats';
import { cn } from '@/lib/cn';
import { useNow } from '@/lib/hooks';
import { DateStrip } from './DateStrip';
import { DayTimeline } from './DayTimeline';
import { OpenWindows } from './OpenWindows';

type View = 'day' | 'week' | 'month';

export default function PlannerPage() {
  const t = useT();
  const locale = useLocale();
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.events);
  const categories = useStore((s) => s.categories);
  const weekStart = useStore((s) => s.settings.weekStart);
  const toggleTask = useStore((s) => s.toggleTask);
  const openSheet = useUI((s) => s.openSheet);
  const [view, setView] = useState<View>('day');
  const [selected, setSelected] = useState(today());
  const [dir, setDir] = useState(0);
  const now = useNow(30_000);

  // Dots for the visible date strip / month grid (repeating events are expanded per day).
  const marks = useMemo(() => {
    const s = new Set<string>();
    const from = addDays(selected, -42);
    for (let i = 0; i <= 84; i++) {
      const d = addDays(from, i);
      if (events.some((e) => eventOccursOn(e, d))) s.add(d);
    }
    for (const x of tasks) if (x.dueDate && !x.archived && x.status !== 'done') s.add(x.dueDate);
    return s;
  }, [events, tasks, selected]);

  const items = useMemo(() => timelineForDay(tasks, events, selected), [tasks, events, selected]);
  const unscheduled = useMemo(() => tasks.filter((x) => !x.archived && x.dueDate === selected && !x.startTime), [tasks, selected]);

  const select = (d: string) => {
    setDir(d > selected ? 1 : -1);
    setSelected(d);
  };
  const shift = (n: number) => select(view === 'month' ? addMonths(selected, n) : addDays(selected, view === 'week' ? 7 * n : n));

  const title = formatDate(selected, locale, view === 'day' ? { month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' });

  return (
    <div>
      <PageHeader
        title={t('planner.title')}
        subtitle={<span className="capitalize">{title}</span>}
        actions={
          <>
            {selected !== today() && (
              <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} onClick={() => select(today())} className="chip !border-neon/40 !text-neon">
                <CalendarCheck2 size={13} /> {t('common.today')}
              </motion.button>
            )}
            <IconButton label={t('planner.newEvent')} onClick={() => openSheet({ type: 'event', defaults: { date: selected } })}>
              <Plus size={18} />
            </IconButton>
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <SegmentedControl
          value={view}
          onChange={setView}
          className="flex-1 md:flex-none"
          options={[
            { value: 'day', label: t('planner.day') },
            { value: 'week', label: t('planner.week') },
            { value: 'month', label: t('planner.month') },
          ]}
        />
        <div className="ml-auto flex gap-1">
          <IconButton size="sm" label="previous" onClick={() => shift(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton size="sm" label="next" onClick={() => shift(1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      </div>

      {view === 'day' && (
        <>
          <DateStrip selected={selected} onSelect={select} marks={marks} />
          <OpenWindows date={selected} items={items} now={now} />
          {unscheduled.length > 0 && (
            <section className="mt-4">
              <p className="mb-2 px-1 text-[11.5px] font-medium uppercase tracking-wider text-muted">{t('planner.unscheduled')}</p>
              <div className="scroll-x -mx-4 flex gap-2 px-4 sm:mx-0 sm:px-0">
                {unscheduled.map((task) => (
                  <div key={task.id} className="card-soft flex shrink-0 items-center gap-1 py-1 pl-1 pr-3">
                    <TaskCheck size={18} checked={task.status === 'done'} label={task.title} onToggle={() => toggleTask(task.id)} />
                    <button onClick={() => openSheet({ type: 'task', id: task.id })} className={cn('max-w-[180px] truncate text-[13px]', task.status === 'done' && 'text-muted line-through')}>
                      {task.title}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={selected}
              custom={dir}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="mt-5"
            >
              {items.length === 0 && <p className="mb-4 rounded-2xl border border-dashed border-line px-4 py-3 text-center text-[12.5px] text-muted">{t('planner.empty')}</p>}
              <DayTimeline date={selected} items={items} categories={categories} now={now} />
            </motion.div>
          </AnimatePresence>
        </>
      )}

      {view === 'week' && <WeekView selected={selected} weekStart={weekStart} onPick={(d) => (select(d), setView('day'))} />}
      {view === 'month' && <MonthView selected={selected} weekStart={weekStart} marks={marks} onPick={(d) => (select(d), setView('day'))} />}
    </div>
  );
}

function WeekView({ selected, weekStart, onPick }: { selected: string; weekStart: 0 | 1; onPick: (d: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.events);
  const categories = useStore((s) => s.categories);
  const openSheet = useUI((s) => s.openSheet);
  const days = weekDates(selected, weekStart);
  const td = today();
  const catColor = (id: string | null) => categories.find((c) => c.id === id)?.color ?? 'var(--neon)';

  return (
    <motion.div
      key={days[0]}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7"
    >
      {days.map((d) => {
        const items = timelineForDay(tasks, events, d);
        const loose = tasks.filter((x) => !x.archived && x.dueDate === d && !x.startTime);
        return (
          <motion.section
            key={d}
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
            className={cn('card-soft flex min-h-[120px] flex-col p-3', d === td && 'border-neon/40 shadow-[0_0_30px_-14px_rgba(0,200,255,0.8)]')}
          >
            <button onClick={() => onPick(d)} className="mb-2 flex items-baseline justify-between text-left">
              <span className="text-[12px] capitalize text-muted">{formatDate(d, locale, { weekday: 'long' })}</span>
              <span className={cn('text-[20px] font-medium tabular-nums', d === td && 'text-neon')}>{Number(d.slice(8))}</span>
            </button>
            <div className="flex flex-col gap-1.5">
              {items.map((i) => (
                <button
                  key={i.id}
                  onClick={() => (i.kind === 'event' ? openSheet({ type: 'event', id: i.id, occurrence: i.recurring ? d : undefined }) : openSheet({ type: 'task', id: i.id }))}
                  className="flex gap-2 rounded-lg bg-surface/70 px-2 py-1.5 text-left"
                >
                  <span className="w-[2px] shrink-0 rounded-full" style={{ background: catColor(i.categoryId) }} />
                  <span className="min-w-0">
                    <span className={cn('flex items-center gap-1 truncate text-[12.5px]', i.done && 'text-muted line-through')}>
                      {i.recurring && <Repeat size={10} className="shrink-0 text-neon" />}
                      <span className="truncate">{i.title}</span>
                    </span>
                    <span className="block text-[10.5px] tabular-nums text-muted">
                      {minutesToTime(i.start)}–{minutesToTime(i.end)}
                    </span>
                  </span>
                </button>
              ))}
              {loose.map((x) => (
                <button key={x.id} onClick={() => openSheet({ type: 'task', id: x.id })} className={cn('truncate rounded-lg border border-dashed border-line px-2 py-1 text-left text-[12px]', x.status === 'done' && 'text-muted line-through')}>
                  {x.title}
                </button>
              ))}
              {items.length + loose.length === 0 && (
                <button onClick={() => openSheet({ type: 'event', defaults: { date: d } })} className="py-2 text-[12px] text-muted/60 hover:text-neon">
                  + {t('quick.event')}
                </button>
              )}
            </div>
          </motion.section>
        );
      })}
    </motion.div>
  );
}

function MonthView({ selected, weekStart, marks, onPick }: { selected: string; weekStart: 0 | 1; marks: Set<string>; onPick: (d: string) => void }) {
  const locale = useLocale();
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.events);
  const grid = useMemo(() => monthGrid(selected, weekStart), [selected, weekStart]);
  const td = today();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of grid) {
      const n = events.filter((e) => eventOccursOn(e, d)).length;
      if (n) m.set(d, n);
    }
    for (const x of tasks) if (x.dueDate && !x.archived) m.set(x.dueDate, (m.get(x.dueDate) ?? 0) + 1);
    return m;
  }, [tasks, events, grid]);

  return (
    <motion.div key={selected.slice(0, 7)} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="card p-3 md:p-5">
      <div className="mb-2 grid grid-cols-7 text-center text-[11px] capitalize text-muted">
        {grid.slice(0, 7).map((d) => (
          <span key={d}>{formatDate(d, locale, { weekday: 'short' }).replace('.', '')}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {grid.map((d) => {
          const inMonth = isSameMonth(d, selected);
          const n = counts.get(d) ?? 0;
          return (
            <motion.button
              key={d}
              whileTap={{ scale: 0.92 }}
              onClick={() => onPick(d)}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center rounded-xl text-[14px] tabular-nums transition-colors md:aspect-[1.3]',
                inMonth ? 'text-fg hover:bg-surface' : 'text-muted/40',
                d === selected && 'bg-surface',
                d === td && 'text-neon',
              )}
            >
              {d === td && <span className="absolute inset-1 rounded-lg border border-neon/50 shadow-[0_0_16px_-6px_rgba(0,200,255,0.9)]" />}
              <span className="relative">{Number(d.slice(8))}</span>
              {marks.has(d) && (
                <span className="relative mt-1 flex gap-0.5">
                  {Array.from({ length: Math.min(3, n) }).map((_, i) => (
                    <span key={i} className="h-1 w-1 rounded-full bg-neon" />
                  ))}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
