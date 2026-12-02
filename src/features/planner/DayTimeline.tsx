import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CalendarPlus, Check, Repeat } from 'lucide-react';
import type { Category } from '@/data/types';
import { useStore } from '@/store/useStore';
import { toast, useUI } from '@/store/useUI';
import { useT } from '@/i18n';
import { layoutTimeline, type TimelineItem } from '@/lib/stats';
import { minutesToTime } from '@/lib/date';
import { useReducedMotionPref } from '@/lib/hooks';
import { calendarWindows } from '@/lib/dayRhythm';
import { haptic } from '@/lib/device';
import { cn } from '@/lib/cn';

const HOUR = 64;
const GUTTER = 52;
const SNAP = 15;
const MIN_DURATION = 15;

interface DragState {
  id: string;
  kind: TimelineItem['kind'];
  /** move keeps the duration; resize changes the end time */
  mode: 'move' | 'resize';
  recurring: boolean;
  pointerId: number;
  originY: number;
  originStart: number;
  originEnd: number;
  start: number;
  end: number;
  active: boolean;
}

export function DayTimeline({ date, items, categories, now }: { date: string; items: TimelineItem[]; categories: Category[]; now: { date: string; minutes: number } }) {
  const t = useT();
  const { date: todayDate, minutes } = now;
  const openSheet = useUI((s) => s.openSheet);
  const containerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  const justDragged = useRef(false);
  dragRef.current = drag;

  const laid = useMemo(() => layoutTimeline(items), [items]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const isToday = date === todayDate;
  const reduced = useReducedMotionPref();
  const windows = useMemo(() => calendarWindows(items, date, { date: todayDate, minutes }), [items, date, todayDate, minutes]);

  // Today keeps its now-focused opening; other days reveal the date and overview first.
  useEffect(() => {
    const scroller = containerRef.current;
    if (!scroller) return;
    if (!isToday) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    const target = minutes - 90;
    const top = scroller.getBoundingClientRect().top + window.scrollY + (Math.max(0, target) / 60) * HOUR - 140;
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'instant' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Block page scroll on touch while dragging (needs a non-passive listener).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current?.active) e.preventDefault();
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', onTouchMove);
  }, []);

  const commit = (d: DragState) => {
    if (d.start === d.originStart && d.end === d.originEnd) return;
    const start = minutesToTime(d.start);
    const end = minutesToTime(Math.min(24 * 60 - 1, d.end));
    const st = useStore.getState();
    if (d.kind === 'event') {
      // Moving or resizing one occurrence of a series detaches just that day.
      if (d.recurring) st.detachOccurrence(d.id, date, { start, end });
      else st.updateEvent(d.id, { start, end });
    } else {
      st.updateTask(d.id, { startTime: start, endTime: end });
    }
    const range = `${start}–${end}`;
    if (d.mode === 'resize') toast(t(d.recurring ? 'planner.occurrenceResized' : 'planner.resized', { t: range }));
    else toast(t(d.recurring ? 'planner.occurrenceMoved' : 'planner.moved', { t: start }));
  };

  const baseDrag = (e: Pick<React.PointerEvent, 'pointerId' | 'clientY'>, item: TimelineItem, mode: DragState['mode']): DragState => ({
    id: item.id,
    kind: item.kind,
    mode,
    recurring: item.recurring,
    pointerId: e.pointerId,
    originY: e.clientY,
    originStart: item.start,
    originEnd: item.end,
    start: item.start,
    end: item.end,
    active: false,
  });

  /** Bottom-edge handle: no long-press needed because it never scrolls the page. */
  const onHandlePointerDown = (e: React.PointerEvent, item: TimelineItem) => {
    e.stopPropagation();
    e.preventDefault();
    window.clearTimeout(holdTimer.current);
    const d = { ...baseDrag(e, item, 'resize'), active: true };
    setDrag(d);
    dragRef.current = d;
    try {
      containerRef.current?.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    haptic(8);
  };

  const onItemPointerDown = (e: React.PointerEvent, item: TimelineItem) => {
    const base = baseDrag(e, item, 'move');
    setDrag(base);
    const target = e.currentTarget as HTMLElement;
    if (e.pointerType !== 'mouse') {
      holdTimer.current = window.setTimeout(() => {
        haptic(15);
        setDrag((d) => (d ? { ...d, active: true } : d));
        try {
          target.setPointerCapture(base.pointerId);
        } catch {
          /* ignore */
        }
      }, 320);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const dy = e.clientY - d.originY;
    if (!d.active) {
      if (e.pointerType === 'mouse' && Math.abs(dy) > 4) {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        setDrag({ ...d, active: true });
      } else if (e.pointerType !== 'mouse' && Math.abs(dy) > 8) {
        window.clearTimeout(holdTimer.current);
        setDrag(null);
      }
      return;
    }
    if (d.mode === 'resize') {
      const raw = d.originEnd + (dy / HOUR) * 60;
      const snapped = Math.max(d.start + MIN_DURATION, Math.min(24 * 60 - 1, Math.round(raw / SNAP) * SNAP));
      if (snapped !== d.end) setDrag({ ...d, end: snapped });
      return;
    }
    const duration = d.originEnd - d.originStart;
    const raw = d.originStart + (dy / HOUR) * 60;
    const snapped = Math.max(0, Math.min(24 * 60 - duration, Math.round(raw / SNAP) * SNAP));
    if (snapped !== d.start) setDrag({ ...d, start: snapped, end: snapped + duration });
  };

  const onPointerUp = () => {
    window.clearTimeout(holdTimer.current);
    const d = dragRef.current;
    if (d?.active) {
      justDragged.current = true;
      commit(d);
      window.setTimeout(() => (justDragged.current = false), 50);
    }
    setDrag(null);
  };

  const onGridClick = (e: React.MouseEvent) => {
    if (justDragged.current) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    const startMin = Math.max(0, Math.min(23 * 60, Math.floor(((y / HOUR) * 60) / 30) * 30));
    openSheet({ type: 'event', defaults: { date, start: minutesToTime(startMin), end: minutesToTime(startMin + 60) } });
  };

  return (
    <div
      ref={containerRef}
      className="relative select-none"
      style={{ height: 24 * HOUR }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* hour grid */}
      {Array.from({ length: 24 }).map((_, h) => (
        <div key={h} className="absolute left-0 right-0 flex" style={{ top: h * HOUR, height: HOUR }}>
          <span className="w-[52px] shrink-0 -translate-y-2 pr-3 text-right text-[11px] tabular-nums text-muted">
            {h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
          </span>
          <span className="flex-1 border-t border-line/60" />
        </div>
      ))}
      <div className="absolute inset-y-0 right-0 cursor-copy" style={{ left: GUTTER }} onClick={onGridClick} aria-hidden />

      {/* Open calendar windows: lightweight visual guide, never a reservation. The compact
          button occupies only the first half hour; the rest of the gap remains editable. */}
      {windows.map(w => (
        <div key={w.start} className="pointer-events-none absolute right-1 z-[1] rounded-xl border border-dashed border-neon/25 bg-neon/[0.025]"
          style={{ left: GUTTER + 6, top: (w.start / 60) * HOUR + 2, height: ((w.end - w.start) / 60) * HOUR - 4 }}>
          <button type="button" data-window-start={minutesToTime(w.start)}
            aria-label={t('windows.timelineAdd', { start: minutesToTime(w.start), end: minutesToTime(w.end) })}
            className="pointer-events-auto flex h-[28px] w-full items-center gap-1.5 overflow-hidden rounded-lg px-2 text-left text-[11px] font-medium text-neon hover:bg-neon/10 focus-visible:bg-neon/10"
            onClick={() => openSheet({ type: 'event', defaults: { date, start: minutesToTime(w.start), end: minutesToTime(Math.min(w.end, w.start + 30)) } })}>
            <CalendarPlus size={14} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t('windows.timeline')}</span>
            <span className="shrink-0 tabular-nums text-muted">{minutesToTime(w.start)}–{minutesToTime(w.end)}</span>
          </button>
        </div>
      ))}

      {/* now line */}
      {isToday && (
        <motion.div
          className="pointer-events-none absolute right-0 z-20 flex items-center"
          style={{ left: GUTTER - 6, top: (minutes / 60) * HOUR }}
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        >
          <span className="pulse-dot h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-neon" />
          <span className="h-[2px] flex-1 -translate-y-1/2 bg-gradient-to-r from-neon via-neon to-neon/10 shadow-[0_0_12px_rgba(0,200,255,0.9)]" />
          <span className="absolute -top-[19px] left-3 rounded-full bg-neon px-1.5 py-px text-[10px] font-semibold tabular-nums text-on-neon">
            {minutesToTime(minutes)}
          </span>
        </motion.div>
      )}

      {/* items */}
      {laid.map((item) => {
        const dragging = drag?.id === item.id && drag.active;
        const resizing = dragging && drag.mode === 'resize';
        const start = dragging ? drag.start : item.start;
        const end = dragging ? drag.end : item.end;
        const height = Math.max(30, ((end - start) / 60) * HOUR - 4);
        const c = item.categoryId ? catById.get(item.categoryId) : undefined;
        const color = c?.color ?? (item.kind === 'task' ? '#67E8F9' : '#00C8FF');
        const widthPct = 100 / item.columns;
        const compact = height < 52;
        return (
          <motion.div
            key={item.id}
            layout={!dragging}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0, scale: dragging ? 1.02 : 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onPointerDown={(e) => onItemPointerDown(e, item)}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'absolute z-10 flex overflow-hidden rounded-[14px] border text-left transition-shadow',
              dragging ? 'z-30 border-neon/50 shadow-[0_20px_50px_-10px_rgba(0,160,255,0.55)]' : 'border-line',
              item.done && 'opacity-55',
            )}
            style={{
              top: (start / 60) * HOUR + 2,
              height,
              left: `calc(${GUTTER + 6}px + (100% - ${GUTTER + 10}px) * ${(item.column * widthPct) / 100})`,
              width: `calc((100% - ${GUTTER + 10}px) * ${widthPct / 100} - 4px)`,
              background: `linear-gradient(180deg, color-mix(in srgb, ${color} 9%, var(--card)), var(--card))`,
              touchAction: dragging ? 'none' : 'pan-y',
            }}
          >
            <button
              type="button"
              className="flex min-w-0 flex-1 text-left"
              onClick={(e) => {
                e.stopPropagation();
                if (justDragged.current) return;
                if (item.kind === 'event') openSheet({ type: 'event', id: item.id, occurrence: item.recurring ? date : undefined });
                else openSheet({ type: 'task', id: item.id });
              }}
            >
              <span className="my-2 ml-2 w-[2px] shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
              <span className={cn('min-w-0 flex-1 px-2.5', compact ? 'flex items-center gap-2 py-1' : 'py-2')}>
                {!compact && (
                  <span className="flex items-center gap-1.5 text-[10.5px] text-muted">
                    {c?.name ?? (item.kind === 'task' ? t('quick.task') : t('quick.event'))}
                    {item.recurring && <Repeat size={10} className="text-neon" aria-label={t('planner.recurring')} />}
                    {item.conflict && <AlertTriangle size={10} className="text-[#FBBF24]" aria-label={t('planner.conflict')} />}
                    {item.done && <Check size={11} className="text-neon" />}
                  </span>
                )}
                <span className={cn('block truncate font-medium', compact ? 'text-[12.5px]' : 'text-[14px]', item.done && 'line-through')}>{item.title}</span>
                <span className={cn('block text-[11px] tabular-nums', resizing ? 'font-medium text-neon' : 'text-muted', compact && 'shrink-0')}>
                  {minutesToTime(start)} – {minutesToTime(end)}
                </span>
              </span>
            </button>
            {/* resize handle (bottom edge) */}
            <span
              role="slider"
              aria-label={t('planner.resizeHandle')}
              aria-valuemin={start + MIN_DURATION}
              aria-valuemax={24 * 60 - 1}
              aria-valuenow={end}
              aria-valuetext={minutesToTime(end)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                e.preventDefault();
                e.stopPropagation();
                const nextEnd = Math.max(item.start + MIN_DURATION, Math.min(24 * 60 - 1, item.end + (e.key === 'ArrowDown' ? SNAP : -SNAP)));
                if (nextEnd !== item.end) commit({ ...baseDrag({ pointerId: -1, clientY: 0 }, item, 'resize'), end: nextEnd, active: true });
              }}
              onPointerDown={(e) => onHandlePointerDown(e, item)}
              onClick={(e) => e.stopPropagation()}
              className="group/handle absolute inset-x-0 bottom-0 flex h-3 cursor-ns-resize touch-none items-end justify-center pb-[3px]"
            >
              <span
                className={cn(
                  'h-[3px] w-8 rounded-full transition-all',
                  resizing ? 'w-12 bg-neon shadow-[0_0_10px_rgba(0,200,255,0.9)]' : 'bg-fg/20 group-hover/handle:w-12 group-hover/handle:bg-neon/70',
                )}
              />
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
