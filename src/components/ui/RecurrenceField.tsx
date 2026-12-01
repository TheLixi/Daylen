import type { Recurrence, RecurrenceFreq } from '@/data/types';
import { useLang, useT } from '@/i18n';
import { useStore } from '@/store/useStore';
import { ChipGroup, Field } from './Controls';

/**
 * Repeat rule editor shared by tasks and events: frequency, interval,
 * weekdays for weekly rules and (optionally) an end date.
 */
export function RecurrenceField({
  value,
  onChange,
  anchorWeekday,
  showUntil,
  minUntil,
}: {
  value: Recurrence | null;
  onChange: (r: Recurrence | null) => void;
  /** weekday of the anchor date, preselected for new weekly rules */
  anchorWeekday: number;
  showUntil?: boolean;
  minUntil?: string;
}) {
  const t = useT();
  const lang = useLang();
  const weekStart = useStore((s) => s.settings.weekStart);
  const order = weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const rec = value;

  const setFreq = (f: RecurrenceFreq | 'none') => {
    if (f === 'none') return onChange(null);
    onChange({
      freq: f,
      interval: rec?.interval ?? 1,
      weekdays: f === 'weekly' ? (rec?.weekdays?.length ? rec.weekdays : [anchorWeekday]) : undefined,
      until: rec?.until ?? null,
    });
  };

  return (
    <Field group label={t('tasks.repeat')}>
      <div className="flex flex-col gap-2">
        <ChipGroup
          value={rec?.freq ?? 'none'}
          onChange={setFreq}
          options={(['none', 'daily', 'weekly', 'monthly'] as const).map((f) => ({ value: f, label: t(`tasks.repeat.${f}`) }))}
        />
        {rec && (
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            {t('tasks.repeat.every')}
            <input
              type="number"
              min={1}
              max={30}
              value={rec.interval}
              onChange={(e) => onChange({ ...rec, interval: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })}
              className="field !w-16 !py-1 text-center"
              aria-label={t('tasks.repeat.every')}
            />
            <span>{t(`tasks.repeat.unit.${rec.freq}`)}</span>
            {rec.freq === 'weekly' && (
              <div className="flex gap-1">
                {order.map((wd) => {
                  const label = new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + wd));
                  const full = new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(2024, 0, 7 + wd));
                  const on = rec.weekdays?.includes(wd) ?? false;
                  return (
                    <button
                      key={wd}
                      type="button"
                      data-active={on}
                      aria-pressed={on}
                      aria-label={full}
                      className="chip !h-8 !w-8 !justify-center !p-0"
                      onClick={() => {
                        const cur = rec.weekdays ?? [];
                        const next = on ? cur.filter((x) => x !== wd) : [...cur, wd];
                        onChange({ ...rec, weekdays: next.length ? next : [anchorWeekday] });
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {rec && showUntil && (
          <label className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            {t('tasks.repeat.until')}
            <input
              type="date"
              value={rec.until ?? ''}
              min={minUntil}
              onChange={(e) => onChange({ ...rec, until: e.target.value || null })}
              className="field !w-auto !py-1.5 !text-[13px]"
            />
            {!rec.until && <span className="text-[12px] opacity-70">{t('tasks.repeat.forever')}</span>}
          </label>
        )}
      </div>
    </Field>
  );
}
