import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { addDays, formatDate, today } from '@/lib/date';
import { useLocale, useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/device';

/** Horizontally scrollable day picker with a springy selected pill. */
export function DateStrip({ selected, onSelect, marks }: { selected: string; onSelect: (d: string) => void; marks: Set<string> }) {
  const locale = useLocale();
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const focusAfterSelect = useRef(false);
  const td = today();
  const days = useMemo(() => Array.from({ length: 61 }, (_, i) => addDays(selected, i - 30)), [selected]);

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`);
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
    if (focusAfterSelect.current) {
      focusAfterSelect.current = false;
      el?.focus({ preventScroll: true });
    }
  }, [selected]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, date: string) => {
    const offset = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'PageUp' ? -7 : e.key === 'PageDown' ? 7 : 0;
    if (!offset && e.key !== 'Home') return;
    e.preventDefault();
    const next = offset ? addDays(date, offset) : td;
    if (next !== selected) {
      focusAfterSelect.current = true;
      onSelect(next);
    }
  };

  return (
    <div ref={ref} className="scroll-x -mx-4 flex snap-x gap-1.5 px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0" role="listbox" aria-orientation="horizontal" aria-label={t('planner.dateStrip')}>
      {days.map((d) => {
        const active = d === selected;
        const isToday = d === td;
        return (
          <button
            key={d}
            data-date={d}
            role="option"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKey(e, d)}
            aria-label={formatDate(d, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            aria-current={isToday ? 'date' : undefined}
            onClick={() => {
              haptic(5);
              onSelect(d);
            }}
            className={cn('relative flex h-[66px] w-[46px] shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-[16px]', !active && 'hover:bg-surface')}
          >
            {/* Dark theme keeps the signature neon pill (dark text 9.8–11.4:1); light theme uses deep blue
                with white text (5.6–8.4:1), because the darker light-theme neon would fail with dark text. */}
            {active && (
              <motion.span
                layoutId="date-pill"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                className="absolute inset-0 rounded-[16px] bg-gradient-to-b from-[#3ad8ff] to-[#00c8ff] light:from-[#1765c7] light:to-[#1649a0] shadow-[0_8px_26px_-6px_rgba(0,200,255,0.8),inset_0_1px_0_rgba(255,255,255,0.5)]"
              />
            )}
            <span className={cn('relative text-[10.5px] capitalize', active ? 'font-medium text-[#032033] light:text-white' : 'text-muted')}>
              {formatDate(d, locale, { weekday: 'short' }).replace('.', '')}
            </span>
            <span className={cn('relative text-[17px] font-medium tabular-nums', active ? 'text-[#021018] light:text-white' : isToday ? 'text-neon' : 'text-fg')}>
              {Number(d.slice(8))}
            </span>
            <span className={cn('relative h-1 w-1 rounded-full', marks.has(d) ? (active ? 'bg-[#021018]/60 light:bg-white/70' : 'bg-neon/80') : 'bg-transparent')} />
          </button>
        );
      })}
    </div>
  );
}
