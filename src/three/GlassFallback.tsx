import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Lightweight glass coil for low-power devices, reduced motion or no WebGL.
 * Pure SVG + CSS: layered gradient strokes fake refraction and specular highlights.
 */
export function GlassFallback({ className, animated = true }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, '');
  const rings = [
    { cy: 120, rx: 96, ry: 34, rot: -14 },
    { cy: 175, rx: 118, ry: 40, rot: -10 },
    { cy: 232, rx: 104, ry: 36, rot: -16 },
    { cy: 286, rx: 82, ry: 28, rot: -12 },
  ];
  return (
    <div className={cn('relative flex items-center justify-center', className)} aria-hidden>
      <div className="absolute h-[70%] w-[70%] rounded-full bg-[radial-gradient(circle,rgba(0,200,255,0.55),rgba(37,99,235,0.25)_45%,transparent_70%)] blur-2xl" />
      <svg
        viewBox="0 0 320 400"
        className="relative h-full w-full"
        style={animated ? { animation: 'float-y 9s ease-in-out infinite' } : undefined}
      >
        <defs>
          <linearGradient id={`fg-tube-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e6fbff" stopOpacity="0.95" />
            <stop offset="0.25" stopColor="#67e8f9" stopOpacity="0.55" />
            <stop offset="0.55" stopColor="#00c8ff" stopOpacity="0.35" />
            <stop offset="0.8" stopColor="#2563eb" stopOpacity="0.75" />
            <stop offset="1" stopColor="#67e8f9" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={`fg-spec-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`fg-sun-${id}`}>
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.4" stopColor="#9ff3ff" />
            <stop offset="1" stopColor="#00c8ff" stopOpacity="0" />
          </radialGradient>
          <filter id={`fg-blur-${id}`}>
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <circle cx="160" cy="200" r="58" fill={`url(#fg-sun-${id})`} filter={`url(#fg-blur-${id})`} />
        <circle cx="160" cy="200" r="22" fill="#c9f7ff" />
        {rings.map((r, i) => (
          <g key={i} transform={`rotate(${r.rot} 160 ${r.cy})`}>
            <ellipse cx="160" cy={r.cy} rx={r.rx} ry={r.ry} fill="none" stroke="#00c8ff" strokeOpacity="0.18" strokeWidth="34" />
            <ellipse cx="160" cy={r.cy} rx={r.rx} ry={r.ry} fill="none" stroke={`url(#fg-tube-${id})`} strokeWidth="26" />
            <ellipse cx="160" cy={r.cy} rx={r.rx} ry={r.ry} fill="none" stroke={`url(#fg-spec-${id})`} strokeWidth="3" transform={`translate(0 -8)`} />
          </g>
        ))}
      </svg>
    </div>
  );
}
