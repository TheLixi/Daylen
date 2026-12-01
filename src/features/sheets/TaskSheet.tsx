import { useEffect, useState } from 'react';
import { AnimatePresence, Reorder, motion } from 'motion/react';
import { Flag, Plus, Trash2, X } from 'lucide-react';
import type { Recurrence, Subtask, Task } from '@/data/types';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useT } from '@/i18n';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { ChipGroup, Field, SegmentedControl } from '@/components/ui/Controls';
import { addDays, timeToMinutes, today } from '@/lib/date';
import { uid } from '@/lib/id';
import { PRIORITIES, PRIORITY_COLOR, parseTags } from '@/features/tasks/meta';

type Draft = Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'completedAt' | 'order' | 'archived'>;

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function initialDraft(task: Task | undefined, defaults: Partial<Task> | undefined): Draft {
  if (task) {
    const { id: _i, createdAt: _c, updatedAt: _u, completedAt: _d, order: _o, archived: _a, ...rest } = task;
    return rest;
  }
  return {
    title: '',
    notes: '',
    priority: 'none',
    status: 'todo',
    categoryId: null,
    tags: [],
    subtasks: [],
    dueDate: today(),
    startTime: null,
    endTime: null,
    recurrence: null,
    projectId: null,
    ...defaults,
  };
}

export function TaskSheet({ open, id, defaults, onClose }: { open: boolean; id?: string; defaults?: Partial<Task>; onClose: () => void }) {
  const t = useT();
  const task = useStore((s) => (id ? s.tasks.find((x) => x.id === id) : undefined));
  const categories = useStore((s) => s.categories);
  const goals = useStore((s) => s.goals);
  const { addTask, updateTask, deleteTask, restore } = useStore.getState();
  const lang = useStore((s) => s.settings.language);

  const [draft, setDraft] = useState<Draft>(() => initialDraft(task, defaults));
  const [tagText, setTagText] = useState('');
  const [newSub, setNewSub] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const d = initialDraft(task, defaults);
      setDraft(d);
      setTagText(d.tags.join(', '));
      setNewSub('');
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const save = () => {
    const title = draft.title.trim();
    if (!title) return setError(t('tasks.titleRequired'));
    if (draft.startTime && draft.endTime && timeToMinutes(draft.endTime) <= timeToMinutes(draft.startTime)) {
      return setError(t('planner.endBeforeStart'));
    }
    const payload = {
      ...draft,
      title,
      tags: parseTags(tagText),
      subtasks: draft.subtasks.filter((s) => s.title.trim()),
      startTime: draft.dueDate ? draft.startTime : null,
      endTime: draft.dueDate && draft.startTime ? draft.endTime : null,
      recurrence: draft.dueDate ? draft.recurrence : null,
    };
    if (task) {
      updateTask(task.id, payload);
      if (payload.status !== task.status) useStore.getState().setTaskStatus(task.id, payload.status);
      toast(t('tasks.updated'));
    } else {
      addTask(payload);
      toast(t('tasks.created'));
    }
    onClose();
  };

  const remove = async () => {
    if (!task) return;
    const ok = await confirmAction({ title: t('common.confirmDelete'), body: task.title, confirmLabel: t('common.delete'), danger: true });
    if (!ok) return;
    const removed = deleteTask(task.id);
    onClose();
    if (removed) toast(t('common.deleted'), { action: { label: t('common.undo'), onClick: () => restore('tasks', removed) } });
  };

  const addSub = () => {
    const title = newSub.trim();
    if (!title) return;
    set('subtasks', [...draft.subtasks, { id: uid('s'), title, done: false }]);
    setNewSub('');
  };

  const rec = draft.recurrence;
  const setRec = (r: Recurrence | null) => set('recurrence', r);
  const tom = addDays(today(), 1);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={task ? t('tasks.edit') : t('tasks.new')}
      footer={
        <div className="flex items-center gap-2">
          {task && (
            <Button variant="danger" onClick={remove} aria-label={t('common.delete')} icon={<Trash2 size={16} />} />
          )}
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
            autoFocus={!task}
            value={draft.title}
            onChange={(e) => {
              set('title', e.target.value);
              setError(null);
            }}
            placeholder={t('tasks.placeholder')}
            aria-label={t('common.title')}
            className="w-full bg-transparent py-1 text-[20px] font-medium tracking-tight outline-none placeholder:text-muted/70"
            enterKeyHint="done"
          />
          <textarea
            value={draft.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder={t('tasks.notesPlaceholder')}
            aria-label={t('common.notes')}
            rows={2}
            className="mt-1 w-full resize-none bg-transparent text-[14px] text-fg/85 outline-none placeholder:text-muted/70"
          />
          <AnimatePresence>
            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[12.5px] text-[#ff8a9b]">
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {task && (
          <SegmentedControl
            className="w-full"
            value={draft.status}
            onChange={(v) => set('status', v)}
            options={(['todo', 'in_progress', 'done'] as const).map((s) => ({ value: s, label: t(`tasks.status.${s}`) }))}
          />
        )}

        <Field group label={t('tasks.priority')}>
          <ChipGroup
            value={draft.priority}
            onChange={(v) => set('priority', v)}
            options={PRIORITIES.map((p) => ({
              value: p,
              label: (
                <>
                  <Flag size={13} style={{ color: PRIORITY_COLOR[p] }} />
                  {t(`tasks.priority.${p}`)}
                </>
              ),
            }))}
          />
        </Field>

        <Field group label={t('tasks.due')}>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { v: today(), l: t('common.today') },
              { v: tom, l: t('common.tomorrow') },
              { v: null, l: t('tasks.noDate') },
            ].map((o) => (
              <button key={String(o.v)} type="button" className="chip" data-active={draft.dueDate === o.v} onClick={() => set('dueDate', o.v)}>
                {o.l}
              </button>
            ))}
            <input
              type="date"
              value={draft.dueDate ?? ''}
              onChange={(e) => set('dueDate', e.target.value || null)}
              className="field !w-auto !py-1.5 !text-[13px]"
              aria-label={t('tasks.due')}
            />
          </div>
        </Field>

        {draft.dueDate && (
          <Field group label={t('tasks.timeBlock')} hint={t('common.optional')}>
            <div className="flex items-center gap-2">
              <input type="time" value={draft.startTime ?? ''} onChange={(e) => set('startTime', e.target.value || null)} className="field" aria-label={t('common.start')} />
              <span className="text-muted">–</span>
              <input
                type="time"
                value={draft.endTime ?? ''}
                onChange={(e) => set('endTime', e.target.value || null)}
                disabled={!draft.startTime}
                className="field disabled:opacity-40"
                aria-label={t('common.end')}
              />
              {draft.startTime && (
                <button type="button" onClick={() => setDraft((d) => ({ ...d, startTime: null, endTime: null }))} className="p-2 text-muted hover:text-fg" aria-label={t('common.delete')}>
                  <X size={16} />
                </button>
              )}
            </div>
          </Field>
        )}

        {draft.dueDate && (
          <Field group label={t('tasks.repeat')}>
            <div className="flex flex-col gap-2">
              <ChipGroup
                value={rec?.freq ?? 'none'}
                onChange={(v) => setRec(v === 'none' ? null : { freq: v, interval: rec?.interval ?? 1, weekdays: rec?.weekdays })}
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
                    onChange={(e) => setRec({ ...rec, interval: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })}
                    className="field !w-16 !py-1 text-center"
                    aria-label={t('tasks.repeat.every')}
                  />
                  {rec.freq === 'weekly' && (
                    <div className="flex gap-1">
                      {WEEKDAY_ORDER.map((wd) => {
                        const label = new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + wd));
                        const on = rec.weekdays?.includes(wd) ?? false;
                        return (
                          <button
                            key={wd}
                            type="button"
                            data-active={on}
                            className="chip !h-8 !w-8 !justify-center !p-0"
                            onClick={() => {
                              const cur = rec.weekdays ?? [];
                              setRec({ ...rec, weekdays: on ? cur.filter((x) => x !== wd) : [...cur, wd] });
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
            </div>
          </Field>
        )}

        <Field group label={t('common.category')}>
          <ChipGroup
            value={draft.categoryId ?? 'none'}
            onChange={(v) => set('categoryId', v === 'none' ? null : v)}
            options={[{ value: 'none', label: t('common.none') }, ...categories.map((c) => ({ value: c.id, label: c.name, color: c.color }))]}
          />
        </Field>

        {goals.some((g) => g.status === 'active') && (
          <Field label={t('tasks.project')}>
            <select value={draft.projectId ?? ''} onChange={(e) => set('projectId', e.target.value || null)} className="field">
              <option value="">{t('common.none')}</option>
              {goals
                .filter((g) => g.status === 'active' || g.id === draft.projectId)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
            </select>
          </Field>
        )}

        <Field group label={t('tasks.subtasks')}>
          <Reorder.Group axis="y" values={draft.subtasks} onReorder={(v: Subtask[]) => set('subtasks', v)} className="flex flex-col gap-1.5">
            {draft.subtasks.map((s) => (
              <Reorder.Item key={s.id} value={s} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={() => set('subtasks', draft.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                  className="h-4 w-4 accent-[var(--neon)]"
                  aria-label={s.title}
                />
                <input
                  value={s.title}
                  onChange={(e) => set('subtasks', draft.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))}
                  className="flex-1 bg-transparent text-[14px] outline-none"
                  aria-label={t('tasks.subtasks')}
                />
                <button type="button" onClick={() => set('subtasks', draft.subtasks.filter((x) => x.id !== s.id))} className="text-muted hover:text-fg" aria-label={t('common.delete')}>
                  <X size={15} />
                </button>
              </Reorder.Item>
            ))}
          </Reorder.Group>
          <div className="mt-1.5 flex gap-2">
            <input
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSub();
                }
              }}
              placeholder={t('tasks.addSubtask')}
              className="field !py-2"
            />
            <Button size="sm" onClick={addSub} aria-label={t('tasks.addSubtask')} icon={<Plus size={16} />} className="!h-auto" />
          </div>
        </Field>

        <Field label={t('common.tags')} hint={t('common.tagsHint')}>
          <input value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="deep-work, okul" className="field" />
        </Field>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
