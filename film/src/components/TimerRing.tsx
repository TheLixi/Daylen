import { useId } from 'react';
import { FONT } from '../lib/theme';

/** Port of Daylen's FocusPage TimerRing (same geometry: stroke 10, 60 ticks, gradient arc). */
export const TimerRing = ({ size, progress, label, ticksLit = 1, glow = 0.5, digits = true }: { size: number; progress: number; label: string; ticksLit?: number; glow?: number; digits?: boolean }) => {
  const id = useId().replace(/:/g, '');
  const stroke = 10 * (size / 280);
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const ticks = 60;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <div style={{ position: 'absolute', inset: '12%', borderRadius: '50%', background: `radial-gradient(circle, rgba(0,200,255,${0.22 * glow}), transparent 70%)` }} />
      <svg width={size} height={size} style={{ position: 'absolute', inset: 0, rotate: '-90deg', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`tg${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#67E8F9" />
            <stop offset="0.6" stopColor="#00C8FF" />
            <stop offset="1" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        {Array.from({ length: ticks }).map((_, i) => {
          const a = (i / ticks) * Math.PI * 2;
          const r1 = r + stroke + 4 * (size / 280);
          const r2 = r1 + (i % 5 === 0 ? 7 : 3) * (size / 280);
          const shown = i / ticks <= ticksLit;
          const lit = i / ticks <= progress;
          return (
            <line
              key={i}
              x1={size / 2 + Math.cos(a) * r1}
              y1={size / 2 + Math.sin(a) * r1}
              x2={size / 2 + Math.cos(a) * r2}
              y2={size / 2 + Math.sin(a) * r2}
              stroke={lit ? '#00C8FF' : '#202C3D'}
              strokeWidth={1.4 * (size / 280)}
              strokeLinecap="round"
              opacity={shown ? (lit ? 0.9 : 0.6) : 0}
            />
          );
        })}
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#192333" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#tg${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0.0001, progress))}
          style={{ filter: `drop-shadow(0 0 ${10 * (size / 280)}px rgba(0,200,255,0.7))` }}
        />
      </svg>
      {digits && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 300, fontSize: size * 0.195, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums', color: '#F5F9FF' }}>
          {label}
        </div>
      )}
    </div>
  );
};

export const mmss = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
