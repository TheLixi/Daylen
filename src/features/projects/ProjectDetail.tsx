import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Diamond, FolderSearch, Pencil, Plus, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { toast, useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { AnimatedNumber, ProgressBar } from '@/components/ui/Progress';
import { TaskCheck } from '@/components/ui/TaskCheck';
import { goalProgress, sortTasks } from '@/lib/stats';
import { formatDate } from '@/lib/date';
import { TaskRow } from '@/features/tasks/TaskItem';
import { useDeadlineLabel } from './ProjectsPage';
import { cn } from '@/lib/cn';

export default function ProjectDetail() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const goal = useStore((s) => s.goals.find((g) => g.id === id));
  const tasks = useStore((s) => s.tasks);
  const categories = useStore((s) => s.categories);
  const toggleMilestone = useStore((s) => s.toggleMilestone);
  const setGoalStatus = useStore((s) => s.setGoalStatus);
  const openSheet = useUI((s) => s.openSheet);
  const deadline = useDeadlineLabel();

  const linked = useMemo(() => sortTasks(tasks.filter((x) => x.projectId === id && !x.archived)), [tasks, id]);

  if (!goal) {
    return (
      <div>
        <PageHeader back="/projects" title={t('projects.title')} />
        <EmptyState icon={<FolderSearch size={26} />} title={t('projects.notFound')} />
      </div>
    );
  }

  const p = goalProgress(goal, tasks);
  const open = linked.filter((x) => x.status !== 'done');
  const done = linked.filter((x) => x.status === 'done');
  const completed = goal.status === 'completed';

  return (
    <div>
      <PageHeader
        back="/projects"
        title={goal.title}
        subtitle={`${t(`projects.kind.${goal.kind}`)} · ${t(`projects.horizon.${goal.horizon}`)}`}
        actions={
          <IconButton label={t('common.edit')} onClick={() => openSheet({ type: 'goal', id: goal.id })}>
            <Pencil size={16} />
          </IconButton>
        }
      />

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card relative mb-4 overflow-hidden p-5">
        <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-30 blur-3xl" style={{ background: goal.color }} />
        <div className="relative flex items-end justify-between gap-4">
          <div>
            <p className="label">{t('projects.progress')}</p>
            <p className="num mt-1 text-[56px]">
              <AnimatedNumber value={Math.round(p.pct * 100)} />
              <span className="text-[24px] text-muted">%</span>
            </p>
          </div>
          <div className="text-right text-[12.5px] text-muted">
            <p className="tabular-nums">{t('projects.steps', { done: p.done, total: p.total })}</p>
            {goal.targetDate && (
              <p className="mt-1 flex items-center justify-end gap-1">
                <CalendarClock size={12} /> {formatDate(goal.targetDate, locale, { day: 'numeric', month: 'long', year: 'numeric' })} · {deadline(goal.targetDate)}
              </p>
            )}
          </div>
        </div>
        <ProgressBar value={p.pct} className="relative mt-4 !h-2" color={`linear-gradient(90deg, ${goal.color}77, ${goal.color})`} />
        {goal.description && <p className="relative mt-4 whitespace-pre-line text-[14px] leading-relaxed text-fg/85">{goal.description}</p>}
        <div className="relative mt-5 flex gap-2">
          {completed ? (
            <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => setGoalStatus(goal.id, 'active')}>
              {t('projects.reopen')}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              icon={<CheckCircle2 size={15} />}
              onClick={() => {
                setGoalStatus(goal.id, 'completed');
                toast(t('projects.goalCompleted'));
              }}
            >
              {t('projects.markComplete')}
            </Button>
          )}
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-medium">{t('projects.milestones')}</h2>
            <button onClick={() => openSheet({ type: 'goal', id: goal.id })} className="text-[12.5px] text-muted hover:text-neon">
              + {t('projects.addMilestone')}
            </button>
          </div>
          {goal.milestones.length === 0 ? (
            <p className="py-4 text-center text-[13px] text-muted">{t('empty.generic')}</p>
          ) : (
            <ol className="relative flex flex-col">
              <span className="absolute bottom-4 left-[18px] top-4 w-px bg-line" aria-hidden />
              {goal.milestones.map((m, i) => (
                <motion.li key={m.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="relative flex items-center gap-2 py-1">
                  <TaskCheck checked={m.done} label={m.title} onToggle={() => toggleMilestone(goal.id, m.id)} size={20} />
                  <span className={cn('flex-1 text-[14px]', m.done && 'text-muted line-through')}>{m.title}</span>
                  {m.dueDate && <span className="text-[11.5px] text-muted">{formatDate(m.dueDate, locale, { day: 'numeric', month: 'short' })}</span>}
                  {!m.done && <Diamond size={11} className="text-neon/60" />}
                </motion.li>
              ))}
            </ol>
          )}
        </section>

        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-medium">{t('projects.tasks')}</h2>
            <button onClick={() => openSheet({ type: 'task', defaults: { projectId: goal.id, dueDate: null } })} className="flex items-center gap-1 text-[12.5px] text-muted hover:text-neon">
              <Plus size={13} /> {t('projects.addTask')}
            </button>
          </div>
          {linked.length === 0 ? (
            <p className="py-4 text-center text-[13px] text-muted">{t('tasks.empty.title')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {[...open, ...done].map((task) => (
                  <TaskRow key={task.id} task={task} category={categories.find((c) => c.id === task.categoryId)} draggable={false} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
