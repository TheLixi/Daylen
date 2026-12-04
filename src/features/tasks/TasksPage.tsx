import { useMemo, useState } from 'react';
import { AnimatePresence, motion, Reorder } from 'motion/react';
import { Archive, ChevronDown, Inbox, ListTodo, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { toast, useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/Feedback';
import { addDays, formatDate, isoToLocalDate, today } from '@/lib/date';
import { sortTasks } from '@/lib/stats';
import type { Priority, Task } from '@/data/types';
import { TaskRow } from './TaskItem';
import { PRIORITY_COLOR } from './meta';
import { cn } from '@/lib/cn';

type Filter = 'today' | 'upcoming' | 'all' | 'archive';

const norm = (s: string) => s.toLocaleLowerCase('tr');

export default function TasksPage() {
  const t = useT();
  const locale = useLocale();
  const tasks = useStore((s) => s.tasks);
  const categories = useStore((s) => s.categories);
  const reorder = useStore((s) => s.reorderTasks);
  const openSheet = useUI((s) => s.openSheet);
  const [filter, setFilter] = useState<Filter>('today');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [prioFilter, setPrioFilter] = useState<Priority | null>(null);
  const [showDone, setShowDone] = useState(true);
  const td = today();

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const matches = (task: Task) => {
    if (catFilter && task.categoryId !== catFilter) return false;
    if (prioFilter && task.priority !== prioFilter) return false;
    if (query) {
      const q = norm(query);
      if (!norm(task.title).includes(q) && !norm(task.notes).includes(q) && !task.tags.some((x) => norm(x).includes(q))) return false;
    }
    return true;
  };

  const inScope = (task: Task) => {
    if (filter === 'archive') return task.archived || false;
    if (task.archived) return false;
    if (filter === 'today') {
      if (task.dueDate === td || task.status === 'in_progress') return true;
      if (task.status === 'done') return task.completedAt !== null && isoToLocalDate(task.completedAt) === td;
      return task.dueDate !== null && task.dueDate < td;
    }
    if (filter === 'upcoming') return task.dueDate !== null && task.dueDate > td;
    return true;
  };

  const scoped = sortTasks(tasks.filter((x) => inScope(x) && matches(x)));
  const open = scoped.filter((x) => x.status !== 'done');
  const done = scoped.filter((x) => x.status === 'done');
  const canDrag = !query && filter !== 'archive';

  // Upcoming view groups by date
  const groups = useMemo(() => {
    if (filter !== 'upcoming') return null;
    const map = new Map<string, Task[]>();
    for (const task of [...open].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.order - b.order)) {
      const key = task.dueDate!;
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return [...map.entries()];
  }, [filter, open]);

  const archiveGroups = useMemo(() => {
    if (filter !== 'archive') return null;
    const map = new Map<string, Task[]>();
    for (const task of [...scoped].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))) {
      const key = task.completedAt ? isoToLocalDate(task.completedAt) : td;
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return [...map.entries()];
  }, [filter, scoped, td]);

  const dueLabel = (d: string) =>
    d === td ? t('common.today') : d === addDays(td, 1) ? t('common.tomorrow') : formatDate(d, locale, { weekday: 'long', day: 'numeric', month: 'long' });

  const onReorder = (ids: string[]) => reorder([...ids, ...done.map((d) => d.id)]);

  return (
    <div>
      <PageHeader
        back="/"
        title={t('tasks.title')}
        subtitle={`${open.length} ${t('common.active').toLocaleLowerCase(locale)} · ${done.length} ${t('common.completed').toLocaleLowerCase(locale)}`}
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={() => openSheet({ type: 'task', defaults: filter === 'upcoming' ? { dueDate: addDays(td, 1) } : filter === 'all' ? { dueDate: null } : {} })} aria-label={t('tasks.new')}>
            <span className="hidden sm:inline">{t('tasks.new')}</span>
          </Button>
        }
      />

      <div className="sticky top-0 z-20 -mx-4 mb-4 bg-bg/80 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SegmentedControl
            ariaLabel={t('tasks.title')}
            className="w-full md:w-auto"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'today', label: t('tasks.filter.today') },
              { value: 'upcoming', label: t('tasks.filter.upcoming') },
              { value: 'all', label: t('tasks.filter.all') },
              { value: 'archive', label: t('tasks.filter.archive') },
            ]}
          />
          <label className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('tasks.searchPlaceholder')} className="field !rounded-full !py-2.5 !pl-10" aria-label={t('common.search')} />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label={t('common.close')}>
                <X size={15} />
              </button>
            )}
          </label>
        </div>
        <div className="scroll-x -mx-4 mt-3 flex gap-1.5 px-4 sm:mx-0 sm:px-0">
          <button className="chip" data-active={!catFilter && !prioFilter} onClick={() => (setCatFilter(null), setPrioFilter(null))}>
            {t('common.all')}
          </button>
          {(['high', 'medium', 'low'] as const).map((p) => (
            <button key={p} className="chip" data-active={prioFilter === p} onClick={() => setPrioFilter(prioFilter === p ? null : p)}>
              <span className="h-2 w-2 rounded-full" style={{ background: PRIORITY_COLOR[p] }} />
              {t(`tasks.priority.${p}`)}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" />
          {categories.map((c) => (
            <button key={c.id} className="chip" data-active={catFilter === c.id} onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}>
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={filter} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {filter === 'archive' ? (
            archiveGroups && archiveGroups.length > 0 ? (
              <div className="flex flex-col gap-5">
                {archiveGroups.map(([day, list]) => (
                  <section key={day}>
                    <h3 className="mb-2 px-1 text-[12px] font-medium uppercase tracking-wider text-muted">{dueLabel(day)}</h3>
                    <ul className="flex flex-col gap-2">
                      {list.map((task) => (
                        <li key={task.id} className="card-soft flex items-center gap-3 px-4 py-3">
                          <span className="flex-1 truncate text-[14px] text-muted line-through">{task.title}</span>
                          <button
                            onClick={() => {
                              useStore.getState().updateTask(task.id, { archived: false });
                              useStore.getState().setTaskStatus(task.id, 'todo');
                              toast(t('tasks.reopened'));
                            }}
                            className="flex items-center gap-1 text-[12.5px] text-muted hover:text-neon"
                          >
                            <RotateCcw size={13} /> {t('tasks.restore')}
                          </button>
                          <button
                            onClick={() => {
                              const removed = useStore.getState().deleteTask(task.id);
                              if (removed) toast(t('common.deleted'), { action: { label: t('common.undo'), onClick: () => useStore.getState().restore('tasks', removed) } });
                            }}
                            className="text-muted hover:text-[#ff8a9b]"
                            aria-label={t('common.delete')}
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <EmptyState icon={<Archive size={26} />} title={t('tasks.filter.archive')} body={t('tasks.archive.empty')} />
            )
          ) : open.length === 0 && done.length === 0 ? (
            <EmptyState
              icon={query ? <Search size={26} /> : <Inbox size={26} />}
              title={t('tasks.empty.title')}
              body={t('tasks.empty.body')}
              action={
                <Button variant="primary" icon={<Plus size={16} />} onClick={() => openSheet({ type: 'task' })}>
                  {t('tasks.new')}
                </Button>
              }
            />
          ) : (
            <>
              {groups ? (
                <div className="flex flex-col gap-5">
                  {groups.map(([day, list]) => (
                    <section key={day}>
                      <h3 className="mb-2 px-1 text-[12px] font-medium capitalize tracking-wide text-muted">{dueLabel(day)}</h3>
                      <ul className="flex flex-col gap-2">
                        <AnimatePresence initial={false}>
                          {list.map((task) => (
                            <TaskRow key={task.id} task={task} category={task.categoryId ? catById.get(task.categoryId) : undefined} draggable={false} />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </section>
                  ))}
                </div>
              ) : canDrag ? (
                <Reorder.Group axis="y" values={open.map((x) => x.id)} onReorder={onReorder} className="flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {open.map((task) => (
                      <TaskRow key={task.id} task={task} category={task.categoryId ? catById.get(task.categoryId) : undefined} draggable />
                    ))}
                  </AnimatePresence>
                </Reorder.Group>
              ) : (
                <ul className="flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {open.map((task) => (
                      <TaskRow key={task.id} task={task} category={task.categoryId ? catById.get(task.categoryId) : undefined} draggable={false} />
                    ))}
                  </AnimatePresence>
                </ul>
              )}

              {open.length === 0 && done.length > 0 && (
                <EmptyState compact icon={<ListTodo size={26} />} title={t('today.subtitle.done')} />
              )}

              {done.length > 0 && filter !== 'upcoming' && (
                <section className="mt-6">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <button onClick={() => setShowDone(!showDone)} className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wider text-muted hover:text-fg">
                      <motion.span animate={{ rotate: showDone ? 0 : -90 }}>
                        <ChevronDown size={14} />
                      </motion.span>
                      {t('tasks.doneSection')} · {done.length}
                    </button>
                    <button
                      onClick={() => {
                        const n = useStore.getState().clearCompleted();
                        toast(t('tasks.archived', { n }));
                      }}
                      className="flex items-center gap-1 text-[12px] text-muted hover:text-neon"
                    >
                      <Archive size={13} /> {t('tasks.clearCompleted')}
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {showDone && (
                      <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className={cn('flex flex-col gap-2 overflow-hidden')}>
                        <AnimatePresence initial={false}>
                          {done.map((task) => (
                            <TaskRow key={task.id} task={task} category={task.categoryId ? catById.get(task.categoryId) : undefined} draggable={false} />
                          ))}
                        </AnimatePresence>
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </section>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
