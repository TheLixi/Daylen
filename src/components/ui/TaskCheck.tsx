import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/device';

/** Animated completion control: ring fills with neon, check draws in, particles burst. */
export function TaskCheck({
  checked,
  onToggle,
  label,
  size = 22,
  color,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  size?: number;
  color?: string;
}) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        if (!checked) haptic(10);
        onToggle();
      }}
      whileTap={{ scale: 0.82 }}
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size + 12, height: size + 12 }}
    >
      <motion.span
        className={cn('absolute rounded-full border-[1.5px]', checked ? 'border-transparent' : 'border-muted/50')}
        style={{ width: size, height: size, borderColor: !checked && color ? color : undefined }}
        animate={{
          background: checked ? 'var(--neon)' : 'rgba(0,0,0,0)',
          boxShadow: checked ? '0 0 14px rgba(0,200,255,0.65)' : '0 0 0 rgba(0,0,0,0)',
        }}
        transition={{ duration: 0.25 }}
      />
      <svg width={size} height={size} viewBox="0 0 24 24" className="relative" aria-hidden>
        <motion.path
          d="M6.5 12.5l3.5 3.5 7.5-8"
          fill="none"
          stroke="var(--on-neon)"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24, delay: checked ? 0.06 : 0 }}
        />
      </svg>
      <AnimatePresence>
        {checked && (
          <motion.span key="burst" className="pointer-events-none absolute inset-0" initial="a" animate="b" exit={{ opacity: 0 }}>
            {Array.from({ length: 6 }).map((_, i) => {
              const angle = (i / 6) * Math.PI * 2;
              return (
                <motion.span
                  key={i}
                  className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-ice"
                  variants={{
                    a: { x: '-50%', y: '-50%', opacity: 1, scale: 1 },
                    b: { x: `calc(-50% + ${Math.cos(angle) * 16}px)`, y: `calc(-50% + ${Math.sin(angle) * 16}px)`, opacity: 0, scale: 0.4 },
                  }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                />
              );
            })}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
