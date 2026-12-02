import { useId, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Timer } from 'lucide-react';
import { useLocale, useT } from '@/i18n';
import { formatDate, formatDuration } from '@/lib/date';
import { useReducedMotionPref } from '@/lib/hooks';
import type { DayPoint } from '@/lib/stats';
import { cn } from '@/lib/cn';

/** A user-controlled recap, never a timed slideshow. Uses the existing real daily series. */
export function ReplayCard({ days }: { days: DayPoint[] }) {
  const t = useT();
  const locale = useLocale();
  const reduced = useReducedMotionPref();
  const [selected, setSelected] = useState<string | null>(null);
  const detailId = useId();
  const active = days.find(d => d.date === selected) ?? days[days.length - 1];
  if (!active) return null;
  const total = days.reduce((sum, d) => sum + d.tasks, 0);
  const focus = days.reduce((sum, d) => sum + d.focus, 0);
  return (
    <motion.section variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }} className="card replay-card col-span-2 overflow-hidden p-4 md:col-span-4 md:p-5">
      <div className="relative">
        <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-neon">Daylen Replay</p>
        <h2 className="mt-1 text-[21px] font-semibold tracking-tight">{t('replay.title')}</h2>
        <p className="mt-1 max-w-lg text-[13px] leading-relaxed text-muted">{t('replay.hint')}</p>
        <div className="my-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-line bg-card/80 p-3">
            <CheckCircle2 size={17} className="mb-2 text-neon" /><p className="num text-[30px]">{total}</p><p className="mt-1 text-[12px] text-muted">{t('insights.tasksDone')}</p>
          </div>
          <div className="rounded-2xl border border-line bg-card/80 p-3">
            <Timer size={17} className="mb-2 text-neon" /><p className="text-[23px] font-medium leading-tight tracking-tight tabular-nums">{formatDuration(focus * 60, locale)}</p><p className="mt-1 text-[12px] text-muted">{t('insights.focusTime')}</p>
          </div>
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }} role="group" aria-label={t('replay.days')}>
          {days.map(d => <button key={d.date} type="button" onClick={() => setSelected(d.date)} aria-pressed={active.date === d.date} aria-controls={detailId}
            aria-label={formatDate(d.date, locale, { weekday: 'long', month: 'long', day: 'numeric' })}
            className={cn('relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border text-center', active.date === d.date ? 'border-neon/50 bg-neon/10 text-neon' : 'border-line bg-card/60 text-muted hover:bg-surface')}>
            <span className="max-w-full truncate px-0.5 text-[10px] capitalize">{formatDate(d.date, locale, { weekday: 'short' }).replace('.', '')}</span>
            <span className="text-[15px] font-semibold tabular-nums">{Number(d.date.slice(8))}</span>
            <span aria-hidden="true" className={cn('h-1 w-1 rounded-full', d.tasks || d.focus ? 'bg-neon' : 'bg-line')} />
          </button>)}
        </div>
        <div id={detailId} aria-live="polite" className="mt-3 min-h-[78px] rounded-2xl border border-line bg-card/70 p-3">
          <motion.div key={active.date} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
            <p className="text-[13px] font-medium capitalize">{formatDate(active.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <p className="mt-1 text-[13px] text-muted">{active.tasks || active.focus ? t('replay.detail', { n: active.tasks, time: formatDuration(active.focus * 60, locale) }) : t('replay.quiet')}</p>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}
