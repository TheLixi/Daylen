import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Daylen mark: a rising sun (circle) cut by the horizon, with an orbit arc
 * that reads as both a clock hand sweep and the letter "D" — time, sun and
 * a new beginning in one glyph.
 */
export function LogoMark({ size = 32, className, animated = false }: { size?: number; className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`lg-a-${id}`} x1="10" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#67E8F9" />
          <stop offset="0.5" stopColor="#00C8FF" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
        <radialGradient id={`lg-b-${id}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 36) rotate(90) scale(11)">
          <stop stopColor="#E6FBFF" />
          <stop offset="0.45" stopColor="#67E8F9" />
          <stop offset="1" stopColor="#00C8FF" />
        </radialGradient>
        <filter id={`lg-g-${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* orbit "D" arc */}
      <path
        d="M20 10.5h12c12.426 0 22 9.574 22 21.5S44.426 53.5 32 53.5H20"
        stroke={`url(#lg-a-${id})`}
        strokeWidth="5"
        strokeLinecap="round"
        className={animated ? 'origin-center' : undefined}
      />
      {/* stem / meridian */}
      <path d="M12 10.5v43" stroke={`url(#lg-a-${id})`} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      {/* rising sun (half disc above the horizon) */}
      <path d="M22.5 39a9.5 9.5 0 0 1 19 0z" fill={`url(#lg-b-${id})`} filter={`url(#lg-g-${id})`} />
      {/* horizon */}
      <path d="M20 43.5h24" stroke={`url(#lg-a-${id})`} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 28, className, wordmark = true }: { size?: number; className?: string; wordmark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {wordmark && <span className="text-[19px] font-semibold tracking-[-0.04em]" style={{ fontSize: size * 0.68 }}>Daylen</span>}
    </span>
  );
}
