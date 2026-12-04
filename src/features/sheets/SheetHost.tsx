import { useUI } from '@/store/useUI';
import { TaskSheet } from './TaskSheet';
import { EventSheet } from './EventSheet';
import { HabitSheet } from './HabitSheet';
import { GoalSheet } from './GoalSheet';

/** One place that renders whichever editor sheet is open. */
export function SheetHost() {
  const sheet = useUI((s) => s.sheet);
  const close = useUI((s) => s.closeSheet);
  return (
    <>
      <TaskSheet open={sheet?.type === 'task'} id={sheet?.type === 'task' ? sheet.id : undefined} defaults={sheet?.type === 'task' ? sheet.defaults : undefined} onClose={close} />
      <EventSheet
        open={sheet?.type === 'event'}
        id={sheet?.type === 'event' ? sheet.id : undefined}
        defaults={sheet?.type === 'event' ? sheet.defaults : undefined}
        occurrence={sheet?.type === 'event' ? sheet.occurrence : undefined}
        onClose={close}
      />
      <HabitSheet open={sheet?.type === 'habit'} id={sheet?.type === 'habit' ? sheet.id : undefined} defaults={sheet?.type === 'habit' ? sheet.defaults : undefined} onClose={close} />
      <GoalSheet open={sheet?.type === 'goal'} id={sheet?.type === 'goal' ? sheet.id : undefined} defaults={sheet?.type === 'goal' ? sheet.defaults : undefined} onClose={close} />
    </>
  );
}
