import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn, CheckCircle2, Repeat, Target, Timer, TrendingDown, TrendingUp } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/Feedback';
import { AnimatedNumber, ProgressBar } from '@/components/ui/Progress';
import { HabitIcon } from '@/components/ui/Icons';
import { addDays, addMonths, daysInMonth, formatDate, formatDuration, startOfMonth, today, weekDates } from '@/lib/date';
import { completedBetween, dailySeries, focusSecondsBetween, goalProgress, habitRate, percentChange } from '@/lib/stats';
import { useReducedMotionPref } from '@/lib/hooks';
import { ChartTooltip } from '@/features/today/WeeklyChart';
import { cn } from '@/lib/cn';
import { ReplayCard } from './ReplayCard';

type Period = 'week' | 'month';

export default function InsightsPage() {
  const t = useT();
  const locale = useLocale();
  const reduced = useReducedMotionPref();
  const { tasks, sessions, habits, goals, categories, settings } = useStore();
  const [period, setPeriod] = useState<Period>('week');
  const td = today();

  const range = useMemo(() => {
    if (period === 'week') {
      const w = weekDates(td, settings.weekStart);
      return { from: w[0], to: w[6], prevFrom: addDays(w[0], -7), prevTo: addDays(w[6], -7) };
    }
    const from = startOfMonth(td);
    const to = addDays(from, daysInMonth(td) - 1);
    const prevFrom = addMonths(from, -1);
    return { from, to, prevFrom, prevTo: addDays(from, -1) };
  }, [period, td, settings.weekStart]);

  const done = completedBetween(tasks, range.from, range.to);
  const prevDone = completedBetween(tasks, range.prevFrom, range.prevTo).length;
  const focus = focusSecondsBetween(sessions, range.from, range.to);
  const prevFocus = focusSecondsBetween(sessions, range.prevFrom, range.prevTo);
  const activeHabits = habits.filter((h) => !h.archived);
  const habitRates = activeHabits.map((h) => ({ h, rate: habitRate(h, range.from, range.to, td) }));
  const validRates = habitRates.map((x) => x.rate).filter((r): r is number => r !== null);
  const habitAvg = validRates.length ? validRates.reduce((a, b) => a + b, 0) / validRates.length : null;
  const activeGoals = goals.filter((g) => g.status === 'active');
  const goalAvg = activeGoals.length ? activeGoals.reduce((s, g) => s + goalProgress(g, tasks).pct, 0) / activeGoals.length : null;
  const series = useMemo(() => dailySeries(tasks, sessions, range.from, range.to > td ? td : range.to), [tasks, sessions, range, td]);
  const best = series.reduce<(typeof series)[number] | null>((b, d) => (d.tasks + d.focus / 25 > (b ? b.tasks + b.focus / 25 : 0) ? d : b), null);

  const byCategory = useMemo(() => {
    const m = new Map<string | null, number>();
    for (const x of done) m.set(x.categoryId, (m.get(x.categoryId) ?? 0) + 1);
    return [...m.entries()]
      .map(([id, n]) => {
        const c = categories.find((cc) => cc.id === id);
        return { name: c?.name ?? t('insights.uncategorized'), color: c?.color ?? '#8996AA', n };
      })
      .sort((a, b) => b.n - a.n);
  }, [done, categories, t]);

  const hasAny = tasks.some((x) => x.status === 'done') || sessions.length > 0 || habits.some((h) => Object.keys(h.log).length > 0);

  const kpis = [
    { icon: CheckCircle2, label: t('insights.tasksDone'), value: done.length, display: (n: number) => String(Math.round(n)), delta: percentChange(done.length, prevDone) },
    { icon: Timer, label: t('insights.focusTime'), value: Math.round(focus / 60), display: (n: number) => formatDuration(Math.round(n) * 60, locale), delta: percentChange(focus, prevFocus) },
    { icon: Repeat, label: t('insights.habitRate'), value: habitAvg === null ? 0 : Math.round(habitAvg * 100), display: (n: number) => (habitAvg === null ? '—' : `${Math.round(n)}%`), delta: null },
    { icon: Target, label: t('insights.goalProgress'), value: goalAvg === null ? 0 : Math.round(goalAvg * 100), display: (n: number) => (goalAvg === null ? '—' : `${Math.round(n)}%`), delta: null },
  ];

  return (
    <div>
      <PageHeader
        back="/"
        title={t('insights.title')}
        subtitle={`${formatDate(range.from, locale, { day: 'numeric', month: 'short' })} – ${formatDate(range.to, locale, { day: 'numeric', month: 'short' })}`}
        actions={
          <SegmentedControl
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'week', label: t('insights.week') },
              { value: 'month', label: t('insights.month') },
            ]}
          />
        }
      />

      {!hasAny ? (
        <EmptyState icon={<ChartColumn size={26} />} title={t('insights.empty.title')} body={t('insights.empty.body')} />
      ) : (
        <motion.div key={period} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {period === 'week' && <ReplayCard key={range.from} days={series} />}
          {kpis.map((k) => (
            <motion.div key={k.label} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="card flex flex-col p-4">
              <k.icon size={16} className="text-neon" />
              <AnimatedNumber value={k.value} format={k.display} className="num mt-3 text-[32px] md:text-[38px]" />
              <p className="mt-1.5 text-[13px] font-medium">{k.label}</p>
              {k.delta !== null && k.delta !== 0 ? (
                <p className={cn('label mt-0.5 flex items-center gap-1', k.delta > 0 ? '!text-[#34D399]' : '!text-[#ff8a9b]')}>
                  {k.delta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {Math.abs(Math.round(k.delta * 100))}% {t('insights.vsPrev')}
                </p>
              ) : (
                <p className="label mt-0.5">&nbsp;</p>
              )}
            </motion.div>
          ))}

          <motion.section variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="card col-span-2 p-4 md:col-span-4">
            <div className="mb-2 flex items-end justify-between gap-3">
              <div>
                <p className="text-[15px] font-medium">{t('insights.activity')}</p>
                <p className="label">{t('insights.activitySub')}</p>
              </div>
              {best && (best.tasks > 0 || best.focus > 0) && (
                <p className="text-right text-[12px] text-muted">
                  {t('insights.bestDay')}
                  <br />
                  <span className="font-medium capitalize text-fg">{formatDate(best.date, locale, { weekday: 'long', day: 'numeric' })}</span>
                </p>
              )}
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ins-a" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00C8FF" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#00C8FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ins-b" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted)', fontSize: 11 }}
                    tickFormatter={(d: string) => (period === 'week' ? formatDate(d, locale, { weekday: 'short' }) : String(Number(d.slice(8))))}
                    interval={period === 'week' ? 0 : 'preserveStartEnd'}
                  />
                  <YAxis yAxisId="t" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} allowDecimals={false} />
                  <YAxis yAxisId="f" hide />
                  <Tooltip content={<ChartTooltip locale={locale} />} cursor={{ stroke: 'var(--neon)', strokeOpacity: 0.3 }} />
                  <Area yAxisId="f" type="monotone" dataKey="focus" name={t('insights.focusMin')} stroke="#2563EB" strokeWidth={2} fill="url(#ins-b)" isAnimationActive={!reduced} animationDuration={1100} />
                  <Area yAxisId="t" type="monotone" dataKey="tasks" name={t('insights.tasks')} stroke="#00C8FF" strokeWidth={2.4} fill="url(#ins-a)" isAnimationActive={!reduced} animationDuration={900} style={{ filter: 'drop-shadow(0 0 6px rgba(0,200,255,0.5))' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.section>

          <motion.section variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="card col-span-2 p-4">
            <p className="mb-3 text-[15px] font-medium">{t('insights.byCategory')}</p>
            {byCategory.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-muted">{t('insights.noData')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {byCategory.map((c) => (
                  <li key={c.name}>
                    <div className="mb-1.5 flex justify-between text-[13px]">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                        {c.name}
                      </span>
                      <span className="tabular-nums text-muted">{c.n}</span>
                    </div>
                    <ProgressBar value={c.n / byCategory[0].n} color={c.color} />
                  </li>
                ))}
              </ul>
            )}
          </motion.section>

          <motion.section variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="card col-span-2 p-4">
            <p className="mb-3 text-[15px] font-medium">{t('insights.habits')}</p>
            {habitRates.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-muted">{t('insights.noData')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {habitRates.map(({ h, rate }) => (
                  <li key={h.id} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${h.color} 16%, transparent)`, color: h.color }}>
                      <HabitIcon name={h.icon} size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex justify-between text-[13px]">
                        <span className="truncate">{h.name}</span>
                        <span className="tabular-nums text-muted">{rate === null ? '—' : `${Math.round(rate * 100)}%`}</span>
                      </div>
                      <ProgressBar value={rate ?? 0} color={h.color} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>

          {activeGoals.length > 0 && (
            <motion.section variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="card col-span-2 p-4 md:col-span-4">
              <p className="mb-3 text-[15px] font-medium">{t('insights.goals')}</p>
              <ul className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
                {activeGoals.map((g) => {
                  const p = goalProgress(g, tasks);
                  return (
                    <li key={g.id}>
                      <div className="mb-1.5 flex justify-between text-[13px]">
                        <span className="truncate">{g.title}</span>
                        <span className="tabular-nums text-muted">{Math.round(p.pct * 100)}%</span>
                      </div>
                      <ProgressBar value={p.pct} color={`linear-gradient(90deg, ${g.color}88, ${g.color})`} />
                    </li>
                  );
                })}
              </ul>
            </motion.section>
          )}
        </motion.div>
      )}
    </div>
  );
}
