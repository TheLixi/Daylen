import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Habit } from '@/data/types';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useT } from '@/i18n';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Controls';
import { HABIT_ICONS } from '@/components/ui/Icons';
import { PALETTE } from '@/data/defaults';
import { cn } from '@/lib/cn';

type Draft = Pick<Habit, 'name' | 'icon' | 'color' | 'days' | 'target' | 'reminderTime'>;

const blank = (): Draft => ({ name: '', icon: 'Sparkles', color: '#00C8FF', days: [0, 1, 2, 3, 4, 5, 6], target: 1, reminderTime: null });

export function HabitSheet({ open, id, defaults, onClose }: { open: boolean; id?: string; defaults?: Partial<Habit>; onClose: () => void }) {
  const t = useT();
  const habit = useStore((s) => (id ? s.habits.find((h) => h.id === id) : undefined));
  const lang = useStore((s) => s.settings.language);
  const weekStart = useStore((s) => s.settings.weekStart);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(habit ? { name: habit.name, icon: habit.icon, color: habit.color, days: habit.days, target: habit.target, reminderTime: habit.reminderTime } : { ...blank(), ...defaults });
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const order = weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];

  const save = () => {
    const name = draft.name.trim();
    if (!name) return setError(t('tasks.titleRequired'));
    const payload = { ...draft, name, days: draft.days.length ? draft.days : [0, 1, 2, 3, 4, 5, 6] };
    const st = useStore.getState();
    if (habit) st.updateHabit(habit.id, payload);
    else st.addHabit(payload);
    toast(t('common.saved'));
    onClose();
  };

  const remove = async () => {
    if (!habit) return;
    const ok = await confirmAction({ title: t('common.confirmDelete'), body: habit.name, confirmLabel: t('common.delete'), danger: true });
    if (!ok) return;
    const removed = useStore.getState().deleteHabit(habit.id);
    onClose();
    if (removed) toast(t('common.deleted'), { action: { label: t('common.undo'), onClick: () => useStore.getState().restore('habits', removed) } });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={habit ? t('habits.edit') : t('habits.new')}
      footer={
        <div className="flex items-center gap-2">
          {habit && <Button variant="danger" onClick={remove} aria-label={t('common.delete')} icon={<Trash2 size={16} />} />}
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
            data-sheet-autofocus={!habit}
            value={draft.name}
            onChange={(e) => {
              set('name', e.target.value);
              setError(null);
            }}
            placeholder={t('habits.placeholder')}
            aria-label={t('common.title')}
            className="w-full bg-transparent py-1 text-[20px] font-medium tracking-tight outline-none placeholder:text-muted/70"
          />
          {error && <p className="text-[12.5px] text-[#ff8a9b]">{error}</p>}
        </div>
        <Field group label={t('habits.icon')}>
          <div className="grid grid-cols-8 gap-1.5">
            {Object.entries(HABIT_ICONS).map(([name, Icon]) => (
              <button
                key={name}
                type="button"
                onClick={() => set('icon', name)}
                aria-label={name}
                aria-pressed={draft.icon === name}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-xl border transition-all',
                  draft.icon === name ? 'border-neon/60 bg-neon/15 text-neon' : 'border-line bg-surface text-muted hover:text-fg',
                )}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </Field>
        <Field group label={t('common.color')}>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set('color', c)}
                aria-label={c}
                aria-pressed={draft.color === c}
                className={cn('h-8 w-8 rounded-full transition-transform', draft.color === c && 'scale-110 ring-2 ring-fg/80 ring-offset-2 ring-offset-[var(--card)]')}
                style={{ background: c }}
              />
            ))}
          </div>
        </Field>
        <Field group label={t('habits.days')}>
          <div className="flex flex-wrap gap-1.5">
            {order.map((wd) => {
              const on = draft.days.includes(wd);
              return (
                <button
                  key={wd}
                  type="button"
                  data-active={on}
                  className="chip !h-10 !w-10 !justify-center !p-0"
                  onClick={() => set('days', on ? draft.days.filter((d) => d !== wd) : [...draft.days, wd])}
                >
                  {new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + wd))}
                </button>
              );
            })}
            <button type="button" className="chip" data-active={draft.days.length === 7} onClick={() => set('days', [0, 1, 2, 3, 4, 5, 6])}>
              {t('habits.everyday')}
            </button>
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('habits.target')}>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={20}
                value={draft.target}
                onChange={(e) => set('target', Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="field"
              />
              <span className="text-[13px] text-muted">{t('habits.times')}</span>
            </div>
          </Field>
          <Field label={t('habits.reminder')} hint={t('common.optional')}>
            <input type="time" value={draft.reminderTime ?? ''} onChange={(e) => set('reminderTime', e.target.value || null)} className="field" />
          </Field>
        </div>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
