import { useId, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPref } from '@/lib/hooks';
import { CalendarPlus, ChevronDown, ChevronRight, Orbit } from 'lucide-react';
import { useT, useLocale } from '@/i18n';
import { formatDuration, minutesToTime } from '@/lib/date';
import type { Category, DashboardCardId } from '@/data/types';
import { DASHBOARD_CARDS } from '@/data/defaults';
import { layoutTimeline, type TimelineItem } from '@/lib/stats';
import { scheduledMinutes, arcPath } from './orbitMath';

/** Preserve existing layouts and insert the new card without resetting preferences. */
export function dashboardOrder(saved: DashboardCardId[]): DashboardCardId[] {
  const order = [...new Set(saved.filter((id) => DASHBOARD_CARDS.includes(id)))];
  if (!order.includes('orbit')) order.splice(order.includes('next') ? order.indexOf('next') + 1 : order.length, 0, 'orbit');
  return [...order, ...DASHBOARD_CARDS.filter((id) => !order.includes(id))];
}

type Props = {
  items: TimelineItem[];
  minutes: number;
  categories: Category[];
  untimed: number;
  onPlanner: () => void;
  onAdd: () => void;
  onItem: (item: TimelineItem) => void;
};

const point = (minute: number, radius: number) => {
  const a = minute / 1440 * Math.PI * 2 - Math.PI / 2;
  return [140 + radius * Math.cos(a), 140 + radius * Math.sin(a)];
};
const clock = (m: number) => m >= 1440 ? '24:00' : minutesToTime(m);

export function OrbitCard({ items, minutes, categories, untimed, onPlanner, onAdd, onItem }: Props) {
  const t = useT();
  const locale = useLocale();
  const reduced = useReducedMotionPref();
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const arranged = useMemo(() => layoutTimeline(items.filter((i) => i.end > i.start && i.start < 1440 && i.end > 0)), [items]);
  const total = scheduledMinutes(items);
  const visible = expanded ? arranged : arranged.slice(0, 5);
  const remaining = arranged.length - 5;
  const now = point(minutes, 98);
  const colorFor = (item: TimelineItem) => categories.find((c) => c.id === item.categoryId)?.color || 'var(--neon)';
  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[17px] font-medium"><Orbit size={19} className="text-neon" />{t('card.orbit')}</h2>
          <p className="mt-1 text-[13px] text-muted">{t('orbit.subtitle')}</p>
        </div>
        <button type="button" onClick={onPlanner} className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2 text-[13px] text-neon" aria-label={t('orbit.openPlanner')}>
          {t('nav.planner')}<ChevronRight size={15} />
        </button>
      </header>
      <div className="grid items-center gap-4 md:grid-cols-[minmax(210px,300px)_1fr]">
        <div className="relative mx-auto w-full max-w-[280px]">
          <svg viewBox="0 0 280 280" className="block w-full" aria-hidden="true">
            <circle cx="140" cy="140" r="98" fill="none" stroke="var(--line)" strokeWidth="13" />
            <circle cx="140" cy="140" r="77" fill="none" stroke="var(--line)" strokeWidth="1" />
            {Array.from({ length: 48 }, (_, i) => {
              const a = point(i * 30, 112), b = point(i * 30, i % 6 === 0 ? 118 : 115);
              return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--muted)" opacity={i % 6 === 0 ? .9 : .45} />;
            })}
            {[0, 3, 6, 9, 12, 15, 18, 21].map((hour) => {
              const p = point(hour * 60, 130);
              return <text key={hour} x={p[0]} y={p[1]} dominantBaseline="middle" textAnchor="middle" fontSize="10" fill="var(--muted)">{String(hour).padStart(2, '0')}</text>;
            })}
            {arranged.map((item) => {
              const step = Math.min(10, 30 / Math.max(1, item.columns));
              return <motion.path key={`${item.kind}:${item.id}`} d={arcPath(item.start, item.end, 98 - item.column * step)} fill="none" stroke={colorFor(item)} strokeWidth={Math.max(1.5, step - 2)} strokeLinecap="round" opacity={item.done ? .4 : .95} initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }} />;
            })}
            <line x1="140" y1="140" x2={now[0]} y2={now[1]} stroke="var(--neon)" strokeDasharray="2 5" opacity=".23" />
            <circle cx={now[0]} cy={now[1]} r="4.5" fill="var(--neon)" stroke="var(--card)" strokeWidth="2" />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[10px] tracking-[.2em] text-muted">{t('orbit.now')}</span>
            <span className="text-[32px] font-medium leading-tight tabular-nums tracking-tight">{minutesToTime(minutes)}</span>
            <span className="text-[12px] text-muted">{formatDuration(total * 60, locale)}</span>
            <span className="text-[11px] text-muted">{t('orbit.scheduled')}</span>
          </div>
        </div>
        <div className="min-w-0">
          {arranged.length === 0 ? <div className="rounded-2xl border border-dashed border-line p-4 text-center text-[14px] text-muted">
            <p>{t('orbit.empty')}</p>
            <button onClick={onAdd} className="mx-auto mt-2 flex min-h-11 items-center gap-2 text-neon"><CalendarPlus size={17}/>{t('orbit.add')}</button>
          </div> : <><ul id={listId} className="space-y-1.5">
            {visible.map((item) => <li key={`${item.kind}:${item.id}`}>
              <button onClick={() => onItem(item)} className="daylen-action flex min-h-[52px] w-full items-center gap-3 rounded-xl border border-line bg-card px-3 py-2 text-left hover:bg-surface">
                <span className="h-7 w-1 shrink-0 rounded-full" style={{background: colorFor(item)}} />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[14px] ${item.done ? 'line-through text-muted' : ''}`}>{item.title}</span>
                  <span className="block text-[12px] tabular-nums text-muted">{clock(item.start)} – {clock(item.end)}</span>
                </span>
                <ChevronRight size={15} className="shrink-0 text-muted"/>
              </button>
            </li>)}
          </ul>
          {remaining > 0 && <button type="button" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(v => !v)} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line text-[13px] font-medium text-neon hover:bg-surface">
            {expanded ? t('orbit.showLess') : t('orbit.showMore', { n: remaining })}<ChevronDown size={16} className={expanded ? 'rotate-180' : undefined} />
          </button>}</>}
          {untimed > 0 && <p className="mt-3 text-[12px] text-muted">{t('orbit.untimed', { n: untimed })}</p>}
        </div>
      </div>
    </>
  );
}
