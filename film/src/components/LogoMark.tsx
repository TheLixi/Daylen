import { useId } from 'react';
import { k, EASE } from '../lib/time';

/**
 * The Daylen mark drawn as it was designed: meridian stem, orbit "D",
 * a half sun rising over the horizon. `p` (0..1) animates the build.
 */
export const LogoMark = ({ size, p = 1, glow = 1 }: { size: number; p?: number; glow?: number }) => {
  const id = useId().replace(/:/g, '');
  const stem = k(p, [0, 0.35], [0, 1], EASE.out);
  const d = k(p, [0.1, 0.65], [0, 1], EASE.inOut);
  const sun = k(p, [0.45, 0.9], [0, 1], EASE.spring);
  const hor = k(p, [0.5, 0.85], [0, 1], EASE.out);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${size * 0.08 * glow}px rgba(0,200,255,${0.55 * glow}))` }}>
      <defs>
        <linearGradient id={`a${id}`} x1="10" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#67E8F9" />
          <stop offset="0.5" stopColor="#00C8FF" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
        <radialGradient id={`b${id}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 36) rotate(90) scale(11)">
          <stop stopColor="#E6FBFF" />
          <stop offset="0.45" stopColor="#67E8F9" />
          <stop offset="1" stopColor="#00C8FF" />
        </radialGradient>
        <clipPath id={`c${id}`}>
          <rect x="0" y="0" width="64" height="39" />
        </clipPath>
      </defs>
      <path d="M12 10.5v43" stroke={`url(#a${id})`} strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - stem} opacity={stem > 0 ? 0.9 : 0} />
      <path d="M20 10.5h12c12.426 0 22 9.574 22 21.5S44.426 53.5 32 53.5H20" stroke={`url(#a${id})`} strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} opacity={d > 0 ? 1 : 0} />
      <g clipPath={`url(#c${id})`}>
        <circle cx="32" cy={39 + (1 - sun) * 11} r="9.5" fill={`url(#b${id})`} style={{ filter: 'drop-shadow(0 0 3px #00C8FF)' }} />
      </g>
      <path d="M20 43.5h24" stroke={`url(#a${id})`} strokeWidth="2.6" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - hor} opacity={hor > 0 ? 1 : 0} />
    </svg>
  );
};
