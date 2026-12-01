import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Archive, CalendarClock, FolderKanban, Plus, Target } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/Feedback';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { goalProgress } from '@/lib/stats';
import { diffDays, formatDate, isoToLocalDate, today } from '@/lib/date';
import type { Goal } from '@/data/types';

type Tab = 'projects' | 'goals' | 'archive';

export function useDeadlineLabel() {
  const t = useT();
  return (date: string | null) => {
    if (!date) return null;
    const n = diffDays(date, today());
    if (n === 0) return t('projects.dueToday');
    return n > 0 ? t('projects.daysLeft', { n }) : t('projects.pastDue', { n: -n });
  };
}

export default function ProjectsPage() {
  const t = useT();
  const goals = useStore((s) => s.goals);
  const openSheet = useUI((s) => s.openSheet);
  const [tab, setTab] = useState<Tab>('projects');

  const list = useMemo(() => {
    if (tab === 'archive') return goals.filter((g) => g.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
    const kind = tab === 'projects' ? 'project' : 'goal';
    return goals
      .filter((g) => g.status === 'active' && g.kind === kind)
      .sort((a, b) => (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999'));
  }, [goals, tab]);

  const create = () => openSheet({ type: 'goal', defaults: { kind: tab === 'goals' ? 'goal' : 'project' } });

  return (
    <div>
      <PageHeader
        title={t('projects.title')}
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={create} aria-label={tab === 'goals' ? t('projects.newGoal') : t('projects.newProject')}>
            <span className="hidden sm:inline">{tab === 'goals' ? t('projects.newGoal') : t('projects.newProject')}</span>
          </Button>
        }
      />
      <SegmentedControl
        className="mb-5 w-full md:w-auto"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'projects', label: t('projects.tab.projects') },
          { value: 'goals', label: t('projects.tab.goals') },
          { value: 'archive', label: t('projects.tab.archive') },
        ]}
      />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {list.length === 0 ? (
            tab === 'archive' ? (
              <EmptyState icon={<Archive size={26} />} title={t('projects.tab.archive')} body={t('projects.archive.empty')} />
            ) : (
              <EmptyState
                icon={tab === 'goals' ? <Target size={26} /> : <FolderKanban size={26} />}
                title={t('projects.empty.title')}
                body={t('projects.empty.body')}
                action={
                  <Button variant="primary" icon={<Plus size={16} />} onClick={create}>
                    {tab === 'goals' ? t('projects.newGoal') : t('projects.newProject')}
                  </Button>
                }
              />
            )
          ) : (
            <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((g, i) => (
                <GoalCard key={g.id} goal={g} featured={i === 0 && tab !== 'archive'} />
              ))}
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function GoalCard({ goal, featured }: { goal: Goal; featured: boolean }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const tasks = useStore((s) => s.tasks);
  const p = goalProgress(goal, tasks);
  const deadline = useDeadlineLabel()(goal.targetDate);
  return (
    <motion.button
      variants={{ hidden: { opacity: 0, y: 16, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1 } }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => navigate(`/projects/${goal.id}`)}
      className={`card relative overflow-hidden p-4 text-left ${featured ? 'sm:col-span-2 xl:col-span-1' : ''}`}
    >
      <span className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-25 blur-3xl" style={{ background: goal.color }} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label flex items-center gap-1.5">
            {goal.kind === 'goal' ? <Target size={11} /> : <FolderKanban size={11} />}
            {t(`projects.kind.${goal.kind}`)} · {t(`projects.horizon.${goal.horizon}`)}
          </p>
          <p className="mt-1 line-clamp-2 text-[16px] font-medium leading-snug tracking-tight">{goal.title}</p>
        </div>
        <ProgressRing value={p.pct} size={50} stroke={4.5} color={goal.color}>
          <span className="text-[11.5px] font-medium tabular-nums">{Math.round(p.pct * 100)}%</span>
        </ProgressRing>
      </div>
      {goal.description && <p className="relative mt-2 line-clamp-2 text-[12.5px] text-muted">{goal.description}</p>}
      <ProgressBar value={p.pct} className="relative mt-4" color={`linear-gradient(90deg, ${goal.color}88, ${goal.color})`} />
      <div className="relative mt-2.5 flex items-center justify-between text-[11.5px] text-muted">
        <span className="tabular-nums">{t('projects.steps', { done: p.done, total: p.total })}</span>
        {goal.status === 'completed' && goal.completedAt ? (
          <span>{t('projects.completedOn', { d: formatDate(isoToLocalDate(goal.completedAt), locale, { day: 'numeric', month: 'short' }) })}</span>
        ) : (
          deadline && (
            <span className="flex items-center gap-1">
              <CalendarClock size={11} /> {deadline}
            </span>
          )
        )}
      </div>
    </motion.button>
  );
}
