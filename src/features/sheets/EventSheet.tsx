import { useEffect, useState } from 'react';
import { Clock, MapPin, Trash2 } from 'lucide-react';
import type { CalendarEvent } from '@/data/types';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useT } from '@/i18n';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { ChipGroup, Field } from '@/components/ui/Controls';
import { minutesToTime, nowMinutes, timeToMinutes, today } from '@/lib/date';

type Draft = Pick<CalendarEvent, 'title' | 'notes' | 'date' | 'start' | 'end' | 'categoryId' | 'location'>;

function initial(ev: CalendarEvent | undefined, defaults?: Partial<CalendarEvent>): Draft {
  if (ev) return { title: ev.title, notes: ev.notes, date: ev.date, start: ev.start, end: ev.end, categoryId: ev.categoryId, location: ev.location };
  const startMin = Math.min(22 * 60, Math.ceil((nowMinutes() + 1) / 30) * 30);
  const start = defaults?.start ?? minutesToTime(startMin);
  return {
    title: '',
    notes: '',
    date: today(),
    start,
    end: defaults?.end ?? minutesToTime(Math.min(24 * 60 - 1, timeToMinutes(start) + 60)),
    categoryId: null,
    location: '',
    ...defaults,
  };
}

export function EventSheet({ open, id, defaults, onClose }: { open: boolean; id?: string; defaults?: Partial<CalendarEvent>; onClose: () => void }) {
  const t = useT();
  const ev = useStore((s) => (id ? s.events.find((e) => e.id === id) : undefined));
  const categories = useStore((s) => s.categories);
  const [draft, setDraft] = useState<Draft>(() => initial(ev, defaults));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(initial(ev, defaults));
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setError(null);
  };

  const save = () => {
    const title = draft.title.trim();
    if (!title) return setError(t('tasks.titleRequired'));
    if (timeToMinutes(draft.end) <= timeToMinutes(draft.start)) return setError(t('planner.endBeforeStart'));
    const { addEvent, updateEvent } = useStore.getState();
    if (ev) {
      updateEvent(ev.id, { ...draft, title });
      toast(t('planner.eventUpdated'));
    } else {
      addEvent({ ...draft, title });
      toast(t('planner.eventCreated'));
    }
    onClose();
  };

  const remove = async () => {
    if (!ev) return;
    const ok = await confirmAction({ title: t('common.confirmDelete'), body: ev.title, confirmLabel: t('common.delete'), danger: true });
    if (!ok) return;
    const removed = useStore.getState().deleteEvent(ev.id);
    onClose();
    if (removed) toast(t('common.deleted'), { action: { label: t('common.undo'), onClick: () => useStore.getState().restore('events', removed) } });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={ev ? t('planner.editEvent') : t('planner.newEvent')}
      footer={
        <div className="flex items-center gap-2">
          {ev && <Button variant="danger" onClick={remove} aria-label={t('common.delete')} icon={<Trash2 size={16} />} />}
          <Button className="ml-auto" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={save} className="min-w-28">
            {t('common.save')}
          </Button>
        </div>
      }
    >
      <form
        className="flex flex-col gap-4 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <input
            autoFocus={!ev}
            value={draft.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder={t('planner.eventPlaceholder')}
            aria-label={t('common.title')}
            className="w-full bg-transparent py-1 text-[20px] font-medium tracking-tight outline-none placeholder:text-muted/70"
          />
          {error && <p className="text-[12.5px] text-[#ff8a9b]">{error}</p>}
        </div>
        <Field label={t('common.date')}>
          <input type="date" value={draft.date} onChange={(e) => e.target.value && set('date', e.target.value)} className="field" required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={<span className="flex items-center gap-1"><Clock size={12} /> {t('common.start')}</span>}>
            <input
              type="time"
              value={draft.start}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                const dur = timeToMinutes(draft.end) - timeToMinutes(draft.start);
                setDraft((d) => ({ ...d, start: v, end: minutesToTime(Math.min(24 * 60 - 1, timeToMinutes(v) + Math.max(15, dur))) }));
              }}
              className="field"
              required
            />
          </Field>
          <Field label={t('common.end')}>
            <input type="time" value={draft.end} onChange={(e) => e.target.value && set('end', e.target.value)} className="field" required />
          </Field>
        </div>
        <Field group label={t('common.category')}>
          <ChipGroup
            value={draft.categoryId ?? 'none'}
            onChange={(v) => set('categoryId', v === 'none' ? null : v)}
            options={[{ value: 'none', label: t('common.none') }, ...categories.map((c) => ({ value: c.id, label: c.name, color: c.color }))]}
          />
        </Field>
        <Field label={<span className="flex items-center gap-1"><MapPin size={12} /> {t('planner.location')}</span>} hint={t('common.optional')}>
          <input value={draft.location} onChange={(e) => set('location', e.target.value)} className="field" />
        </Field>
        <Field label={t('common.notes')} hint={t('common.optional')}>
          <textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} rows={3} className="field resize-none" />
        </Field>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
