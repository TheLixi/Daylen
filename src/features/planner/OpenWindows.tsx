import { CalendarPlus, Clock } from 'lucide-react';
import { useLocale, useT } from '@/i18n';
import { useNow } from '@/lib/hooks';
import { availableWindows } from '@/lib/dayRhythm';
import { formatDuration, minutesToTime } from '@/lib/date';
import type { TimelineItem } from '@/lib/stats';
import { useUI } from '@/store/useUI';

/** Suggestions only. A tap prefills the existing editor; nothing is saved automatically. */
export function OpenWindows({ date, items }: { date: string; items: TimelineItem[] }) {
  const t = useT();
  const locale = useLocale();
  const now = useNow(60_000);
  const openSheet = useUI(s => s.openSheet);
  if (date < now.date) return null;
  const from = date === now.date ? Math.max(480, now.minutes) : 480;
  const windows = availableWindows(items, from, 1320).slice(0, 3);
  if (!windows.length) return null;
  return (
    <section className="card daylen-window mt-4 p-3.5 md:p-4" aria-label={t('windows.title')}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon/10 text-neon"><Clock size={19} /></span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{t('windows.title')}</h2>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{t('windows.hint')}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {windows.map(w => (
          <button key={w.start} type="button" className="daylen-action flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface/50 px-3 py-2 text-left"
            onClick={() => openSheet({ type: 'event', defaults: { date, start: minutesToTime(w.start), end: minutesToTime(Math.min(w.end, w.start + 30)) } })}
            aria-label={`${t('windows.add')} ${minutesToTime(w.start)}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium tabular-nums">{minutesToTime(w.start)} – {minutesToTime(w.end)}</span>
              <span className="block text-[12px] text-muted">{formatDuration((w.end - w.start) * 60, locale)}</span>
            </span>
            <CalendarPlus size={18} className="shrink-0 text-neon" />
          </button>
        ))}
      </div>
    </section>
  );
}
