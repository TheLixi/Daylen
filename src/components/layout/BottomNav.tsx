import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useT } from '@/i18n';
import { useUI } from '@/store/useUI';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/device';
import { PRIMARY_TABS, tabFor } from './nav';

export function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = useT();
  const active = tabFor(pathname);
  const quickOpen = useUI((s) => s.quickAddOpen);
  const setQuick = useUI((s) => s.setQuickAdd);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-end justify-center gap-2 px-3 lg:hidden"
      style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      <motion.nav
        initial={{ y: 90, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28, delay: 0.15 }}
        aria-label={t('nav.primary')}
        className="daylen-dock glass-strong pointer-events-auto flex h-[64px] flex-1 items-center justify-between rounded-full px-1.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] max-w-[340px]"
      >
        {PRIMARY_TABS.map((tab) => {
          const isActive = active === tab.to;
          const Icon = tab.icon;
          return (
            <button
              key={tab.to}
              onClick={() => {
                haptic(6);
                navigate(tab.to);
              }}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full"
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className="absolute inset-0 rounded-full border border-white/5 bg-surface/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] light:border-black/5"
                />
              )}
              <motion.span
                className="relative"
                animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.06 : 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className={cn('transition-colors', isActive ? 'text-neon drop-shadow-[0_0_8px_rgba(0,200,255,0.7)]' : 'text-fg/75')}
                />
              </motion.span>
              <span className={cn('relative text-[11px] font-medium transition-colors', isActive ? 'text-neon' : 'text-muted')}>
                {t(tab.label)}
              </span>
            </button>
          );
        })}
      </motion.nav>
      <Fab open={quickOpen} onClick={() => setQuick(!quickOpen)} label={t('quick.title')} />
    </div>
  );
}

export function Fab({ open, onClick, label, className }: { open: boolean; onClick: () => void; label: string; className?: string }) {
  return (
    <motion.button
      initial={{ scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.25 }}
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.05 }}
      onClick={() => {
        haptic(10);
        onClick();
      }}
      aria-label={label}
      aria-expanded={open}
      className={cn('btn-neon pointer-events-auto relative flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full', className)}
    >
      <span className="absolute inset-0 rounded-full bg-neon/15 blur-xl" aria-hidden />
      <motion.span animate={{ rotate: open ? 135 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }} className="relative">
        <Plus size={28} strokeWidth={2.2} />
      </motion.span>
    </motion.button>
  );
}
