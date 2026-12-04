import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CornerDownLeft, FileText, Globe, ListTodo, Moon, Repeat, Search, Target } from 'lucide-react';
import { useT } from '@/i18n';
import { useUI } from '@/store/useUI';
import { useStore } from '@/store/useStore';
import { ALL_NAV } from './nav';
import { useQuickActions } from './useQuickActions';
import { cn } from '@/lib/cn';
import { plainText } from '@/lib/markdown';

interface Item {
  id: string;
  group: 'nav' | 'actions' | 'results';
  label: string;
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  run: () => void;
}

const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '');

export function CommandPalette() {
  const open = useUI((s) => s.paletteOpen);
  const setOpen = useUI((s) => s.setPalette);
  const navigate = useNavigate();
  const t = useT();
  const quick = useQuickActions();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const { tasks, notes, events, goals, habits, settings, updateSettings } = useStore();

  // global shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useUI.getState().paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    if (open) {
      setQ('');
      setIndex(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => {
      setOpen(false);
      navigate(to);
    };
    const nav: Item[] = ALL_NAV.map((n) => ({ id: `nav:${n.to}`, group: 'nav', label: t(n.label), icon: n.icon, run: go(n.to) }));
    nav.push({ id: 'nav:/profile', group: 'nav', label: t('nav.profile'), icon: Globe, run: go('/profile') });
    const actions: Item[] = [
      ...quick.map((a) => ({ id: `qa:${a.id}`, group: 'actions' as const, label: `${t('common.new')}: ${t(a.label)}`, icon: a.icon, run: a.run })),
      {
        id: 'act:theme',
        group: 'actions',
        label: t('cmd.toggleTheme'),
        icon: Moon,
        run: () => {
          updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
          setOpen(false);
        },
      },
      {
        id: 'act:lang',
        group: 'actions',
        label: settings.language === 'tr' ? 'Switch to English' : 'Türkçeye geç',
        icon: Globe,
        run: () => {
          updateSettings({ language: settings.language === 'tr' ? 'en' : 'tr' });
          setOpen(false);
        },
      },
    ];
    const query = norm(q.trim());
    if (!query) return [...nav, ...actions];
    const match = (s: string) => norm(s).includes(query);
    const results: Item[] = [];
    for (const task of tasks) {
      if (!task.archived && (match(task.title) || task.tags.some(match)))
        results.push({ id: `t:${task.id}`, group: 'results', label: task.title, hint: t('nav.tasks'), icon: ListTodo, run: () => useUI.getState().openSheet({ type: 'task', id: task.id }) });
    }
    for (const n of notes) {
      if (match(n.title) || match(plainText(n.content)))
        results.push({ id: `n:${n.id}`, group: 'results', label: n.title || t('notes.untitled'), hint: t('nav.notes'), icon: FileText, run: go(`/notes/${n.id}`) });
    }
    for (const e of events) {
      if (match(e.title)) results.push({ id: `e:${e.id}`, group: 'results', label: e.title, hint: `${e.date} ${e.start}`, icon: CalendarDays, run: () => useUI.getState().openSheet({ type: 'event', id: e.id }) });
    }
    for (const g of goals) {
      if (match(g.title)) results.push({ id: `g:${g.id}`, group: 'results', label: g.title, hint: t('nav.projects'), icon: Target, run: go(`/projects/${g.id}`) });
    }
    for (const h of habits) {
      if (match(h.name)) results.push({ id: `h:${h.id}`, group: 'results', label: h.name, hint: t('nav.habits'), icon: Repeat, run: go('/habits') });
    }
    return [...results.slice(0, 30), ...nav.filter((i) => match(i.label)), ...actions.filter((i) => match(i.label))];
  }, [q, tasks, notes, events, goals, habits, settings.theme, settings.language, t, quick, navigate, setOpen, updateSettings]);

  useEffect(() => setIndex(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[index]?.run();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const groups: Array<{ key: Item['group']; label: string }> = [
    { key: 'results', label: t('cmd.results') },
    { key: 'nav', label: t('cmd.navigation') },
    { key: 'actions', label: t('cmd.actions') },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[max(12px,env(safe-area-inset-top))] md:pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-black/55 backdrop-blur-[6px] light:bg-slate-900/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.search')}
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="glass-strong relative mt-2 w-full max-w-xl overflow-hidden rounded-[24px] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center gap-3 border-b border-line/70 px-4">
              <Search size={18} className="text-neon" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t('cmd.placeholder')}
                className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
                aria-label={t('cmd.placeholder')}
                role="combobox"
                aria-expanded="true"
                aria-controls="cmd-list"
              />
              <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[10.5px] text-muted md:block">ESC</kbd>
            </div>
            <div ref={listRef} id="cmd-list" role="listbox" className="max-h-[min(60dvh,440px)] overflow-y-auto p-2">
              {items.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted">{t('cmd.noResults')}</p>}
              {groups.map((g) => {
                const list = items.filter((i) => i.group === g.key);
                if (!list.length) return null;
                return (
                  <div key={g.key} className="mb-1">
                    <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{g.label}</p>
                    {list.map((item) => {
                      const i = items.indexOf(item);
                      const active = i === index;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          data-index={i}
                          role="option"
                          aria-selected={active}
                          onMouseMove={() => setIndex(i)}
                          onClick={() => item.run()}
                          className={cn('relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px]', active ? 'text-fg' : 'text-fg/80')}
                        >
                          {active && (
                            <motion.span
                              layoutId="cmd-active"
                              transition={{ type: 'spring', stiffness: 600, damping: 40 }}
                              className="absolute inset-0 rounded-xl border border-neon/20 bg-neon/10"
                            />
                          )}
                          <Icon size={17} className={cn('relative shrink-0', active ? 'text-neon' : 'text-muted')} />
                          <span className="relative flex-1 truncate">{item.label}</span>
                          {item.hint && <span className="relative shrink-0 text-[12px] text-muted">{item.hint}</span>}
                          {active && <CornerDownLeft size={14} className="relative text-muted" />}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="hidden items-center justify-between border-t border-line/70 px-4 py-2 text-[11px] text-muted md:flex">
              <span>↑↓ ↵ esc — {t('cmd.hint')}</span>
              <span>Daylen</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
