import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useT } from '@/i18n';
import { useUI } from '@/store/useUI';
import { useQuickActions } from './useQuickActions';
import { haptic } from '@/lib/device';

/** Menu that springs out of the floating + button (and the sidebar button on desktop). */
export function QuickAdd() {
  const open = useUI((s) => s.quickAddOpen);
  const setOpen = useUI((s) => s.setQuickAdd);
  const actions = useQuickActions();
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="qa-backdrop"
            className="fixed inset-0 z-[45] bg-black/50 backdrop-blur-[3px] light:bg-slate-900/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            key="qa-panel"
            role="menu"
            aria-label={t('quick.title')}
            className="fixed right-4 bottom-[calc(max(14px,env(safe-area-inset-bottom))+80px)] z-[55] w-[min(320px,calc(100vw-32px))] lg:right-auto lg:bottom-24 lg:left-6"
            initial="hidden"
            animate="show"
            exit="hidden"
            variants={{ hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } }, show: { transition: { staggerChildren: 0.045 } } }}
          >
            <motion.p
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
              className="mb-2 px-2 text-right text-[12px] font-medium uppercase tracking-[0.14em] text-muted lg:text-left"
            >
              {t('quick.title')}
            </motion.p>
            <div className="grid grid-cols-2 gap-2">
              {actions.map((a) => {
                const Icon = a.icon;
                return (
                  <motion.button
                    key={a.id}
                    role="menuitem"
                    variants={{
                      hidden: { opacity: 0, y: 24, scale: 0.85 },
                      show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 420, damping: 26 } },
                    }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      haptic(6);
                      a.run();
                    }}
                    className="glass-strong group flex items-center gap-3 rounded-2xl px-3.5 py-3.5 text-left shadow-[0_14px_40px_-18px_rgba(0,0,0,0.9)] hover:border-neon/30"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon/12 text-neon transition-colors group-hover:bg-neon/20">
                      <Icon size={18} />
                    </span>
                    <span className="text-[14px] font-medium">{t(a.label)}</span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
