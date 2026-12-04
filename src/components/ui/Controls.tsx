import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';

export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  className,
  size = 'md',
  ariaLabel,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('relative inline-flex rounded-full border border-line bg-card p-1', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative z-10 flex-1 whitespace-nowrap rounded-full font-medium transition-colors',
              // Tighter padding below 360px so long labels (e.g. TR "Tamamlandı") fit 320px screens.
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-2 py-2 text-[13px] min-[360px]:px-4',
              active ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={spring}
                className="absolute inset-0 -z-10 rounded-full border border-neon/30 bg-surface shadow-[0_0_18px_-6px_rgba(0,200,255,0.6)]"
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-300 disabled:opacity-40',
        checked ? 'border-neon/50 bg-neon/80' : 'border-line bg-surface',
      )}
    >
      <motion.span
        layout
        transition={spring}
        className={cn(
          'absolute top-[3px] h-5 w-5 rounded-full bg-white shadow-md',
          checked ? 'right-[3px]' : 'left-[3px]',
        )}
      />
    </button>
  );
}

/**
 * Form field with a caption. Wraps a single control in a <label>; pass `group`
 * when it holds several controls (chips, buttons) so they keep their own names.
 */
export function Field({ label, hint, children, className, group }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string; group?: boolean }) {
  const id = useId();
  const caption = (
    <span id={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px] font-medium text-muted">
      {label}
      {hint && <span className="text-[11px] font-normal opacity-70">{hint}</span>}
    </span>
  );
  if (group) {
    return (
      <div role="group" aria-labelledby={id} className={cn('block', className)}>
        {caption}
        {children}
      </div>
    );
  }
  return (
    <label className={cn('block', className)}>
      {caption}
      {children}
    </label>
  );
}

export function ChipGroup<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; color?: string }>;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((o) => (
        <motion.button
          key={o.value}
          type="button"
          whileTap={{ scale: 0.94 }}
          data-active={o.value === value}
          onClick={() => onChange(o.value)}
          className="chip"
        >
          {o.color && <span className="h-2 w-2 rounded-full" style={{ background: o.color }} />}
          {o.label}
        </motion.button>
      ))}
    </div>
  );
}
