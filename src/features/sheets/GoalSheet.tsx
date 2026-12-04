import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Goal, Milestone } from '@/data/types';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useT } from '@/i18n';
import { useNavigate } from 'react-router-dom';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { ChipGroup, Field, SegmentedControl } from '@/components/ui/Controls';
import { PALETTE } from '@/data/defaults';
import { uid } from '@/lib/id';
import { cn } from '@/lib/cn';

type Draft = Pick<Goal, 'kind' | 'title' | 'description' | 'horizon' | 'color' | 'targetDate' | 'milestones'>;

const blank = (): Draft => ({ kind: 'project', title: '', description: '', horizon: 'short', color: '#00C8FF', targetDate: null, milestones: [] });

export function GoalSheet({ open, id, defaults, onClose }: { open: boolean; id?: string; defaults?: Partial<Goal>; onClose: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const goal = useStore((s) => (id ? s.goals.find((g) => g.id === id) : undefined));
  const [draft, setDraft] = useState<Draft>(blank);
  const [ms, setMs] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(
        goal
          ? { kind: goal.kind, title: goal.title, description: goal.description, horizon: goal.horizon, color: goal.color, targetDate: goal.targetDate, milestones: goal.milestones }
          : { ...blank(), ...defaults },
      );
      setMs('');
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const addMs = () => {
    const title = ms.trim();
    if (!title) return;
    set('milestones', [...draft.milestones, { id: uid('m'), title, done: false, dueDate: null } satisfies Milestone]);
    setMs('');
  };

  const save = () => {
    const title = draft.title.trim();
    if (!title) return setError(t('tasks.titleRequired'));
    const st = useStore.getState();
    const payload = { ...draft, title, milestones: draft.milestones.filter((m) => m.title.trim()) };
    if (goal) {
      st.updateGoal(goal.id, payload);
      toast(t('common.saved'));
      onClose();
    } else {
      const g = st.addGoal(payload);
      toast(t('common.saved'));
      onClose();
      navigate(`/projects/${g.id}`);
    }
  };

  const remove = async () => {
    if (!goal) return;
    const ok = await confirmAction({ title: t('common.confirmDelete'), body: goal.title, confirmLabel: t('common.delete'), danger: true });
    if (!ok) return;
    useStore.getState().deleteGoal(goal.id);
    onClose();
    navigate('/projects');
    toast(t('common.deleted'));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={goal ? t('projects.edit') : draft.kind === 'goal' ? t('projects.newGoal') : t('projects.newProject')}
      footer={
        <div className="flex items-center gap-2">
          {goal && <Button variant="danger" onClick={remove} aria-label={t('common.delete')} icon={<Trash2 size={16} />} />}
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
        <SegmentedControl
          className="w-full"
          value={draft.kind}
          onChange={(v) => set('kind', v)}
          options={[
            { value: 'project', label: t('projects.kind.project') },
            { value: 'goal', label: t('projects.kind.goal') },
          ]}
        />
        <div>
          <input
            data-sheet-autofocus={!goal}
            value={draft.title}
            onChange={(e) => {
              set('title', e.target.value);
              setError(null);
            }}
            placeholder={draft.kind === 'goal' ? t('projects.newGoal') : t('projects.newProject')}
            aria-label={t('common.title')}
            className="w-full bg-transparent py-1 text-[20px] font-medium tracking-tight outline-none placeholder:text-muted/70"
          />
          {error && <p className="text-[12.5px] text-[#ff8a9b]">{error}</p>}
          <textarea
            value={draft.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder={t('projects.descPlaceholder')}
            rows={2}
            aria-label={t('projects.description')}
            className="mt-1 w-full resize-none bg-transparent text-[14px] text-fg/85 outline-none placeholder:text-muted/70"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field group label={t('projects.horizon')}>
            <ChipGroup
              value={draft.horizon}
              onChange={(v) => set('horizon', v)}
              options={[
                { value: 'short', label: t('projects.horizon.short') },
                { value: 'long', label: t('projects.horizon.long') },
              ]}
            />
          </Field>
          <Field label={t('projects.targetDate')} hint={t('common.optional')}>
            <input type="date" value={draft.targetDate ?? ''} onChange={(e) => set('targetDate', e.target.value || null)} className="field" />
          </Field>
        </div>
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
        <Field group label={t('projects.milestones')}>
          <div className="flex flex-col gap-1.5">
            {draft.milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <span className="h-2 w-2 shrink-0 rotate-45 bg-neon" />
                <input
                  value={m.title}
                  onChange={(e) => set('milestones', draft.milestones.map((x) => (x.id === m.id ? { ...x, title: e.target.value } : x)))}
                  className="flex-1 bg-transparent text-[14px] outline-none"
                  aria-label={t('projects.milestones')}
                />
                <input
                  type="date"
                  value={m.dueDate ?? ''}
                  onChange={(e) => set('milestones', draft.milestones.map((x) => (x.id === m.id ? { ...x, dueDate: e.target.value || null } : x)))}
                  className="w-[8.5rem] bg-transparent text-[12px] text-muted outline-none"
                  aria-label={t('common.date')}
                />
                <button type="button" onClick={() => set('milestones', draft.milestones.filter((x) => x.id !== m.id))} className="text-muted hover:text-fg" aria-label={t('common.delete')}>
                  <X size={15} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                value={ms}
                onChange={(e) => setMs(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addMs();
                  }
                }}
                placeholder={t('projects.addMilestone')}
                className="field !py-2"
              />
              <Button size="sm" onClick={addMs} aria-label={t('projects.addMilestone')} icon={<Plus size={16} />} className="!h-auto" />
            </div>
          </div>
        </Field>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
