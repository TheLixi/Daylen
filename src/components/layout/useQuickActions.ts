import { useNavigate } from 'react-router-dom';
import { CalendarPlus, ListTodo, NotebookPen, Repeat, Target, Timer, type LucideIcon } from 'lucide-react';
import { useUI } from '@/store/useUI';
import { useStore } from '@/store/useStore';
import type { TranslationKey } from '@/i18n';

export interface QuickAction {
  id: string;
  label: TranslationKey;
  icon: LucideIcon;
  run: () => void;
}

export function useQuickActions(): QuickAction[] {
  const navigate = useNavigate();
  const openSheet = useUI((s) => s.openSheet);
  const close = () => useUI.setState({ quickAddOpen: false, paletteOpen: false });
  return [
    { id: 'task', label: 'quick.task', icon: ListTodo, run: () => openSheet({ type: 'task' }) },
    { id: 'event', label: 'quick.event', icon: CalendarPlus, run: () => openSheet({ type: 'event' }) },
    {
      id: 'note',
      label: 'quick.note',
      icon: NotebookPen,
      run: () => {
        close();
        const n = useStore.getState().addNote();
        navigate(`/notes/${n.id}`);
      },
    },
    { id: 'habit', label: 'quick.habit', icon: Repeat, run: () => openSheet({ type: 'habit' }) },
    { id: 'goal', label: 'quick.goal', icon: Target, run: () => openSheet({ type: 'goal' }) },
    {
      id: 'focus',
      label: 'quick.focus',
      icon: Timer,
      run: () => {
        close();
        navigate('/focus');
      },
    },
  ];
}
