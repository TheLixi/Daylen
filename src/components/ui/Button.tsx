import { forwardRef, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '@/lib/cn';
import { snappy } from '@/lib/motion';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  children?: ReactNode;
  block?: boolean;
}

const variants: Record<Variant, string> = {
  primary: 'btn-neon font-medium',
  secondary: 'bg-surface text-fg border border-line hover:border-neon/40',
  ghost: 'text-muted hover:text-fg hover:bg-surface/70',
  danger: 'bg-[#3a1018] text-[#ff8a9b] border border-[#5b1a26] hover:bg-[#4a1420] light:bg-[#fde8ec] light:text-[#be123c] light:border-[#f9c2cd]',
  light: 'bg-[#f5f9ff] text-[#06080d] font-medium hover:bg-white shadow-[0_10px_30px_-10px_rgba(255,255,255,0.35)]',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] rounded-xl gap-1.5',
  md: 'h-11 px-4.5 text-sm rounded-2xl gap-2',
  lg: 'h-13 px-6 text-[15px] rounded-full gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, children, className, block, type = 'button', ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={{ scale: 0.96 }}
      transition={snappy}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap transition-colors disabled:opacity-45',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </motion.button>
  );
});

export interface IconButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  label: string;
  children: ReactNode;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'surface';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, className, size = 'md', variant = 'surface', type = 'button', ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      whileTap={{ scale: 0.9 }}
      transition={snappy}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full text-fg transition-colors',
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
        variant === 'surface' ? 'border border-line bg-card hover:border-neon/40' : 'hover:bg-surface text-muted hover:text-fg',
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
