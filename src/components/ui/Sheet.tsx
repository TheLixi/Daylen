import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useMediaQuery, useReducedMotionPref } from '@/lib/hooks';
import { useT } from '@/i18n';

// Multiple sheets can coexist (e.g. a delete confirmation over an editor).
// Only the topmost open sheet owns keyboard focus and Escape; the scroll lock is shared.
const activePanels: HTMLElement[] = [];
let savedOverflow = '';
const focusableSelector = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const focusable = (panel: HTMLElement) => Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector))
  .filter(el => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest('[inert]'));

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
export function Sheet({ open, onClose, title, children, footer, size = 'md', labelledBy }: SheetProps) {
  const desktop = useMediaQuery('(min-width: 768px)');
  const controls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const t = useT();

  const reduced = useReducedMotionPref();
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open || !panelRef.current) return;
    const panel = panelRef.current;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (activePanels.length === 0) savedOverflow = document.body.style.overflow;
    activePanels.push(panel);
    document.body.style.overflow = 'hidden';
    const isTop = () => activePanels.at(-1) === panel;
    const moveInside = () => {
      const preferred = panel.querySelector<HTMLElement>('[data-sheet-autofocus="true"]');
      (preferred ?? panel).focus({ preventScroll: true });
    };
    if (!panel.contains(document.activeElement)) moveInside();
    const onKey = (e: KeyboardEvent) => {
      if (!isTop()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeRef.current();
      }
      if (e.key === 'Tab') {
        const nodes = focusable(panel);
        const first = nodes[0];
        const last = nodes.at(-1);
        if (!first || !last) { e.preventDefault(); panel.focus(); return; }
        const active = document.activeElement;
        if (!active || !nodes.includes(active as HTMLElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      const wasTop = isTop();
      const index = activePanels.indexOf(panel);
      if (index >= 0) activePanels.splice(index, 1);
      if (!activePanels.length) document.body.style.overflow = savedOverflow;
      if (wasTop) {
        const next = activePanels.at(-1);
        if (prev?.isConnected && !panel.contains(prev) && (!next || next.contains(prev))) prev.focus({ preventScroll: true });
        else if (next) next.focus({ preventScroll: true });
      }
    };
  }, [open]);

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
            aria-labelledby={labelledBy ?? (title !== undefined ? titleId : undefined)}
            tabIndex={-1}
            className={cn(
              'glass-strong relative flex max-h-[92dvh] w-full flex-col overflow-hidden shadow-[0_-20px_80px_-20px_rgba(0,0,0,0.8)]',
              'rounded-t-[30px] md:rounded-[28px]',
              size === 'lg' ? 'md:max-w-2xl' : 'md:max-w-lg',
            )}
            initial={reduced ? { opacity: 0 } : desktop ? { opacity: 0, scale: 0.97, y: 10 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : desktop ? { opacity: 0, scale: 0.98, y: 6 } : { y: '100%' }}
            transition={reduced ? { duration: 0.12 } : { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 }}
            drag={desktop ? false : 'y'}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.7 }}
            onDragEnd={onDragEnd}
          >
            <div
              className="flex min-h-7 shrink-0 cursor-grab touch-none flex-col items-center pt-2.5 active:cursor-grabbing md:hidden"
              onPointerDown={(e) => controls.start(e)}
            >
              <span className="h-1.5 w-11 rounded-full bg-fg/20" />
            </div>
            {title !== undefined && (
              <div
                className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3 md:px-6 md:pt-5"
              >
                <h2 id={titleId} className="text-[17px] font-semibold tracking-tight">{title}</h2>
                <button
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-muted hover:text-fg"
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
