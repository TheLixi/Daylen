import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/hooks';
import { useT } from '@/i18n';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** wider desktop modal */
  size?: 'md' | 'lg';
  labelledBy?: string;
}

/**
 * Premium bottom sheet on phones (drag handle, swipe-to-dismiss, spring physics)
 * that becomes a centered glass modal on larger screens.
 */
export function Sheet({ open, onClose, title, children, footer, size = 'md' }: SheetProps) {
  const desktop = useMediaQuery('(min-width: 768px)');
  const controls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-6">
          <motion.div
            className="absolute inset-0 bg-black/55 backdrop-blur-[6px] light:bg-slate-900/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            className={cn(
              'glass-strong relative flex max-h-[92dvh] w-full flex-col overflow-hidden shadow-[0_-20px_80px_-20px_rgba(0,0,0,0.8)]',
              'rounded-t-[30px] md:rounded-[28px]',
              size === 'lg' ? 'md:max-w-2xl' : 'md:max-w-lg',
            )}
            initial={desktop ? { opacity: 0, scale: 0.94, y: 12 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.96, y: 8 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.9 }}
            drag={desktop ? false : 'y'}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.7 }}
            onDragEnd={onDragEnd}
          >
            <div
              className="flex shrink-0 cursor-grab touch-none flex-col items-center pt-2.5 active:cursor-grabbing md:hidden"
              onPointerDown={(e) => controls.start(e)}
            >
              <span className="h-1.5 w-11 rounded-full bg-fg/20" />
            </div>
            {title !== undefined && (
              <div
                className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3 md:px-6 md:pt-5"
                onPointerDown={(e) => !desktop && controls.start(e)}
              >
                <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
                <button
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-muted hover:text-fg"
                >
                  <X size={16} />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 md:px-6">{children}</div>
            {footer && (
              <div className="shrink-0 border-t border-line/70 px-5 pt-3 md:px-6" style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
