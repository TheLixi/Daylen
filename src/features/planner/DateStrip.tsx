import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { addDays, formatDate, today } from '@/lib/date';
import { useLocale } from '@/i18n';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/device';

/** Horizontally scrollable day picker with a springy selected pill. */
export function DateStrip({ selected, onSelect, marks }: { selected: string; onSelect: (d: string) => void; marks: Set<string> }) {
  const locale = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const td = today();
  const days = useMemo(() => Array.from({ length: 61 }, (_, i) => addDays(selected, i - 30)), [selected]);

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`);
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' as ScrollBehavior });
  }, [selected]);

  return (
    <div ref={ref} className="scroll-x -mx-4 flex snap-x gap-1.5 px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0" role="listbox" aria-label="dates">
      {days.map((d) => {
        const active = d === selected;
        const isToday = d === td;
        return (
          <button
            key={d}
            data-date={d}
            role="option"
            aria-selected={active}
            onClick={() => {
              haptic(5);
              onSelect(d);
            }}
            className={cn('relative flex h-[66px] w-[46px] shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-[16px]', !active && 'hover:bg-surface')}
          >
            {active && (
              <motion.span
                layoutId="date-pill"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                className="absolute inset-0 rounded-[16px] bg-gradient-to-b from-[#3ad8ff] to-neon shadow-[0_8px_26px_-6px_rgba(0,200,255,0.8),inset_0_1px_0_rgba(255,255,255,0.5)]"
              />
            )}
            <span className={cn('relative text-[10.5px] capitalize', active ? 'font-medium text-[#032033]' : 'text-muted')}>
              {formatDate(d, locale, { weekday: 'short' }).replace('.', '')}
            </span>
            <span className={cn('relative text-[17px] font-medium tabular-nums', active ? 'text-[#021018]' : isToday ? 'text-neon' : 'text-fg')}>
              {Number(d.slice(8))}
            </span>
            <span className={cn('relative h-1 w-1 rounded-full', marks.has(d) ? (active ? 'bg-[#021018]/60' : 'bg-neon/80') : 'bg-transparent')} />
          </button>
        );
      })}
    </div>
  );
}
