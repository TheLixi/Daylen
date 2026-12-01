import { motion, Reorder, useDragControls } from 'motion/react';
import { CalendarClock, Clock, Flag, GripVertical, ListChecks, Repeat } from 'lucide-react';
import type { Category, Task } from '@/data/types';
import { useStore } from '@/store/useStore';
import { toast, useUI } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { TaskCheck } from '@/components/ui/TaskCheck';
import { addDays, formatDate, today } from '@/lib/date';
import { cn } from '@/lib/cn';
import { PRIORITY_COLOR } from './meta';

export function useDueLabel() {
  const t = useT();
  const locale = useLocale();
  return (date: string | null) => {
    if (!date) return null;
    const td = today();
    if (date === td) return t('common.today');
    if (date === addDays(td, 1)) return t('common.tomorrow');
    if (date === addDays(td, -1)) return t('common.yesterday');
    return formatDate(date, locale, { day: 'numeric', month: 'short' });
  };
}

function TaskBody({ task, category, dragHandle }: { task: Task; category?: Category; dragHandle?: React.ReactNode }) {
  const t = useT();
  const due = useDueLabel();
  const toggle = useStore((s) => s.toggleTask);
  const openSheet = useUI((s) => s.openSheet);
  const done = task.status === 'done';
  const overdue = !done && task.dueDate !== null && task.dueDate < today();
  const subDone = task.subtasks.filter((s) => s.done).length;

  return (
    <div
      className={cn(
        'card-soft group flex items-center gap-1 py-2 pl-1.5 pr-2 transition-colors hover:border-neon/25',
        task.status === 'in_progress' && 'border-neon/30 shadow-[0_0_24px_-12px_rgba(0,200,255,0.7)]',
      )}
    >
      <TaskCheck
        checked={done}
        label={task.title}
        color={task.priority !== 'none' ? PRIORITY_COLOR[task.priority] : undefined}
        onToggle={() => {
          const wasDone = done;
          toggle(task.id);
          if (!wasDone) toast(t('tasks.completed'), { action: { label: t('common.undo'), onClick: () => useStore.getState().setTaskStatus(task.id, 'todo') } });
        }}
      />
      <button className="min-w-0 flex-1 py-1 text-left" onClick={() => openSheet({ type: 'task', id: task.id })}>
        <span className="relative inline-block max-w-full">
          <span className={cn('block truncate text-[14.5px] transition-colors duration-300', done ? 'text-muted' : 'text-fg')}>{task.title}</span>
          <motion.span
            className="absolute left-0 top-1/2 h-px bg-muted"
            initial={false}
            animate={{ width: done ? '100%' : '0%' }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          />
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-muted">
          {task.status === 'in_progress' && (
            <span className="flex items-center gap-1 text-neon">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-neon" /> {t('tasks.status.in_progress')}
            </span>
          )}
          {task.dueDate && (
            <span className={cn('flex items-center gap-1', overdue && 'text-[#ff8a9b]')}>
              <CalendarClock size={11} /> {due(task.dueDate)}
            </span>
          )}
          {task.startTime && (
            <span className="flex items-center gap-1 tabular-nums">
              <Clock size={11} /> {task.startTime}
              {task.endTime ? `–${task.endTime}` : ''}
            </span>
          )}
          {task.recurrence && <Repeat size={11} aria-label={t('tasks.repeat')} />}
          {task.subtasks.length > 0 && (
            <span className="flex items-center gap-1 tabular-nums">
              <ListChecks size={11} /> {subDone}/{task.subtasks.length}
            </span>
          )}
          {category && (
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: category.color }} />
              {category.name}
            </span>
          )}
          {task.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-neon/80">
              #{tag}
            </span>
          ))}
        </span>
      </button>
      {task.priority !== 'none' && !done && <Flag size={14} style={{ color: PRIORITY_COLOR[task.priority] }} className="shrink-0" aria-label={t(`tasks.priority.${task.priority}`)} />}
      {dragHandle}
    </div>
  );
}

export function TaskRow({ task, category, draggable }: { task: Task; category?: Category; draggable: boolean }) {
  const controls = useDragControls();
  const t = useT();
  if (!draggable) {
    return (
      <motion.li layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }} className="list-none">
        <TaskBody task={task} category={category} />
      </motion.li>
    );
  }
  return (
    <Reorder.Item
      value={task.id}
      dragListener={false}
      dragControls={controls}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
      whileDrag={{ scale: 1.02, boxShadow: '0 24px 50px -16px rgba(0,0,0,0.7)', zIndex: 20 }}
      className="relative list-none rounded-[18px]"
    >
      <TaskBody
        task={task}
        category={category}
        dragHandle={
          <button
            onPointerDown={(e) => controls.start(e)}
            className="cursor-grab touch-none p-1.5 text-muted/50 opacity-100 hover:text-fg active:cursor-grabbing md:opacity-0 md:group-hover:opacity-100"
            aria-label={t('tasks.dragHint')}
            title={t('tasks.dragHint')}
          >
            <GripVertical size={16} />
          </button>
        }
      />
    </Reorder.Item>
  );
}
