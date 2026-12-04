import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** show a back button on mobile (for screens that are not bottom-nav tabs) */
  back?: boolean | string;
  className?: string;
}) {
  const navigate = useNavigate();
  const t = useT();
  return (
    <header className={cn('mb-5 flex items-end justify-between gap-3 pt-2 md:mb-7 md:pt-6', className)}>
      <div className="min-w-0">
        {back && (
          <button
            onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
            className="-ml-1.5 mb-2 flex items-center gap-0.5 text-[13px] text-muted hover:text-fg lg:hidden"
          >
            <ChevronLeft size={18} />
            {t('nav.back')}
          </button>
        )}
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="truncate text-[26px] font-semibold leading-tight tracking-[-0.03em] md:text-[32px]"
        >
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.08 }}
            className="mt-1 text-[13px] text-muted"
          >
            {subtitle}
          </motion.p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
