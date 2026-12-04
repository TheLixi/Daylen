import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useUI } from '@/store/useUI';
import { useT } from '@/i18n';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { cn } from '@/lib/cn';

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismissToast);
  const tr = useT();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-6 md:top-auto md:items-end md:px-6"
      style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -24, scale: 0.92, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, scale: 0.95, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-strong pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)]"
            role="status"
          >
            {t.kind === 'error' ? (
              <AlertTriangle size={18} className="shrink-0 text-[#ff8a9b]" />
            ) : t.kind === 'info' ? (
              <Info size={18} className="shrink-0 text-ice" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0 text-neon" />
            )}
            <p className="flex-1 text-[13.5px] leading-snug">{t.message}</p>
            {t.action && (
              <button
                className="min-h-9 shrink-0 rounded-full bg-neon/15 px-3.5 text-[12.5px] font-medium text-neon hover:bg-neon/25"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button onClick={() => dismiss(t.id)} className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:text-fg" aria-label={tr('common.close')}>
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ConfirmHost() {
  const req = useUI((s) => s.confirmRequest);
  const settle = useUI((s) => s.settleConfirm);
  const t = useT();
  const [typed, setTyped] = useState('');
  const blocked = !!req?.requireText && typed.trim() !== req.requireText;
  const close = (ok: boolean) => {
    settle(ok);
    setTyped('');
  };
  return (
    <Sheet
      open={!!req}
      onClose={() => close(false)}
      title={req?.title}
      footer={
        <div className="flex gap-2">
          <Button block onClick={() => close(false)}>
            {t('common.cancel')}
          </Button>
          <Button block variant={req?.danger ? 'danger' : 'primary'} disabled={blocked} onClick={() => close(true)}>
            {req?.confirmLabel}
          </Button>
        </div>
      }
    >
      {req?.body && <p className="pb-2 text-sm leading-relaxed text-muted">{req.body}</p>}
      {req?.requireText && (
        <input
          data-sheet-autofocus="true"
          className="field mt-2 mb-2 font-mono tracking-widest"
          placeholder={req.requireText}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          aria-label={req.requireText}
        />
      )}
    </Sheet>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
  compact,
}: {
  icon: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
      className={cn('flex flex-col items-center text-center', compact ? 'py-8' : 'py-14', className)}
    >
      <div className="relative mb-5">
        <motion.div
          className="absolute -inset-6 rounded-full bg-neon/15 blur-2xl"
          animate={{ opacity: [0.4, 0.8, 0.4], scale: [0.9, 1.05, 0.9] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="relative flex h-16 w-16 items-center justify-center rounded-[22px] border border-neon/25 bg-gradient-to-b from-surface to-card text-neon shadow-[0_0_30px_-8px_rgba(0,200,255,0.55)]"
          animate={{ y: [0, -5, 0], rotate: [0, -3, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {icon}
        </motion.div>
      </div>
      <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
      {body && <p className="mt-1.5 max-w-xs text-[13.5px] leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}
