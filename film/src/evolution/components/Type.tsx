import type { CSSProperties } from 'react';
import { clamp01, C, EASE, FONT, k, lerp } from '../lib';

/**
 * Daylen "light-slit" typography: every glyph is born as a thin horizontal slit of light
 * that opens vertically into the letter while a scan line passes under it (the light of
 * the opening scene, reused as the film's typographic voice).
 */
export const Resolve = ({
  text,
  T,
  at,
  out = 1e9,
  size,
  weight = 500,
  tracking = -0.035,
  align = 'center',
  stagger = 0.028,
  dur = 0.55,
  color = C.white,
  tint = C.ice,
  scan = true,
  lineHeight = 1.04,
  style,
  exit = 'lift',
}: {
  text: string;
  T: number;
  at: number;
  out?: number;
  size: number;
  weight?: number;
  tracking?: number;
  align?: 'center' | 'left' | 'right';
  stagger?: number;
  dur?: number;
  color?: string;
  tint?: string;
  scan?: boolean;
  lineHeight?: number;
  style?: CSSProperties;
  exit?: 'lift' | 'collapse';
}) => {
  if (T < at - 0.05 || T > out + 1.2) return null;
  const lines = text.split('\n');
  let idx = 0;
  const total = text.replace(/\n/g, '').length;
  const scanP = k(T, [at, at + total * stagger + dur * 0.6], [0, 1], EASE.inOut);
  const scanO = k(T, [at, at + 0.12, at + total * stagger + dur * 0.5, at + total * stagger + dur * 1.1], [0, 1, 1, 0], EASE.out);
  return (
    <div style={{ position: 'relative', fontFamily: FONT, fontSize: size, fontWeight: weight, letterSpacing: `${tracking}em`, lineHeight, textAlign: align, color, whiteSpace: 'pre', ...style }}>
      {lines.map((line, li) => (
        <div key={li} style={{ position: 'relative' }}>
          {Array.from(line).map((ch, ci) => {
            const i = idx++;
            const p = clamp01((T - (at + i * stagger)) / dur);
            const e = EASE.out(p);
            const q = clamp01((T - (out + i * stagger * 0.5)) / 0.38);
            const qe = EASE.in(q);
            const hot = clamp01(1 - p * 1.6); // early frames glow ice-hot
            const sy = exit === 'collapse' ? lerp(0.05, 1, e) * (1 - qe * 0.95) : lerp(0.05, 1, e);
            return (
              <span
                key={ci}
                style={{
                  display: 'inline-block',
                  transformOrigin: '50% 62%',
                  transform: `translateY(${exit === 'lift' ? -qe * 0.28 : 0}em) scaleY(${sy})`,
                  opacity: Math.min(1, p * 4) * (1 - qe),
                  filter: `blur(${(1 - e) * (1 - e) * 12 + qe * 10}px)`,
                  color: hot > 0 ? mix(color, '#E9FDFF', hot) : color,
                  textShadow: hot > 0.02 ? `0 0 ${size * 0.25 * hot}px ${tint}` : undefined,
                  whiteSpace: ch === ' ' ? 'pre' : undefined,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      ))}
      {scan && scanO > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: size * 0.02,
            height: Math.max(2, size * 0.022),
            opacity: scanO,
            background: `linear-gradient(90deg, rgba(103,232,249,0) 0%, rgba(103,232,249,0.55) ${scanP * 100 - 14}%, #EFFFFF ${scanP * 100}%, rgba(0,200,255,0) ${scanP * 100 + 2}%)`,
            filter: `drop-shadow(0 0 ${size * 0.12}px ${C.neon})`,
          }}
        />
      )}
    </div>
  );
};

/** Scene title, e.g. "DAYLEN ORBIT": a neon rule draws, letters tighten from wide tracking. */
export const Label = ({ text, T, at, out = 1e9, size, align = 'center', sub, style }: { text: string; T: number; at: number; out?: number; size: number; align?: 'center' | 'left'; sub?: string; style?: CSSProperties }) => {
  if (T < at - 0.05 || T > out + 0.6) return null;
  const p = k(T, [at, at + 0.9], [0, 1], EASE.out);
  const rule = k(T, [at, at + 0.5], [0, 1], EASE.out);
  const o = k(T, [at, at + 0.35], [0, 1]) * k(T, [out, out + 0.45], [1, 0], EASE.in);
  const blur = k(T, [at, at + 0.5], [8, 0]) + k(T, [out, out + 0.45], [0, 8], EASE.in);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', gap: size * 0.32, opacity: o, filter: `blur(${blur}px)`, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.4 }}>
        <div style={{ width: size * 1.3 * rule, height: Math.max(2, size * 0.05), background: `linear-gradient(90deg, rgba(0,200,255,0), ${C.neon})`, boxShadow: `0 0 ${size * 0.3}px ${C.neon}` }} />
        <div
          style={{
            fontFamily: FONT,
            fontSize: size,
            fontWeight: 600,
            letterSpacing: `${lerp(0.9, 0.3, p)}em`,
            marginRight: `-${lerp(0.9, 0.3, p)}em`,
            backgroundImage: `linear-gradient(100deg, ${C.white} 0%, ${C.ice} 45%, ${C.neon} 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
        <div style={{ width: size * 1.3 * rule, height: Math.max(2, size * 0.05), background: `linear-gradient(270deg, rgba(0,200,255,0), ${C.neon})`, boxShadow: `0 0 ${size * 0.3}px ${C.neon}` }} />
      </div>
      {sub && (
        <div style={{ fontFamily: FONT, fontSize: size * 0.62, fontWeight: 400, color: 'rgba(245,249,255,0.7)', letterSpacing: '0.02em', opacity: k(T, [at + 0.35, at + 0.8], [0, 1]) }}>{sub}</div>
      )}
    </div>
  );
};

/** A big tracked wordmark with a brushed-metal fill and a single light sweep. */
export const Wordmark = ({ text, T, at, out = 1e9, size, tracking = 0.22, sweepAt, style, weight = 600 }: { text: string; T: number; at: number; out?: number; size: number; tracking?: number; sweepAt?: number; style?: CSSProperties; weight?: number }) => {
  if (T < at - 0.05 || T > out + 0.7) return null;
  const p = k(T, [at, at + 1.1], [0, 1], EASE.out);
  const open = k(T, [at, at + 0.7], [0, 50], EASE.out);
  const o = k(T, [out, out + 0.5], [1, 0], EASE.in);
  const sw = sweepAt ?? at + 0.6;
  const sp = k(T, [sw, sw + 0.9], [-30, 130], EASE.inOut);
  const tr = lerp(tracking + 0.35, tracking, p);
  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: size,
        fontWeight: weight,
        letterSpacing: `${tr}em`,
        marginRight: `-${tr}em`,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        clipPath: `inset(-20% ${50 - open}% -20% ${50 - open}%)`,
        opacity: o,
        backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) ${sp - 12}%, rgba(255,255,255,0.95) ${sp}%, rgba(255,255,255,0) ${sp + 12}%), linear-gradient(180deg, #FFFFFF 0%, #DDEBFA 38%, #9FB4CC 62%, #EAF6FF 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        filter: `drop-shadow(0 0 ${size * 0.16}px rgba(0,200,255,0.35))`,
        ...style,
      }}
    >
      {text}
    </div>
  );
};

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
