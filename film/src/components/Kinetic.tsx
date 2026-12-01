import React from 'react';
import { EASE, k, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';

/**
 * Masked kinetic typography. Each word rises out of its own clip box with a
 * de-blur, staggered; on exit the line drifts up and dissolves. Times in seconds
 * relative to the enclosing Sequence.
 */
export const Kinetic = ({
  text,
  at,
  out,
  size,
  weight = 500,
  color = C.white,
  tracking = -0.045,
  stagger = 0.06,
  style,
  gradient,
  align = 'left',
  exit = 'rise',
}: {
  text: string;
  at: number;
  out?: number;
  size: number;
  weight?: number;
  color?: string;
  tracking?: number;
  stagger?: number;
  style?: React.CSSProperties;
  gradient?: string;
  align?: 'left' | 'center' | 'right';
  exit?: 'rise' | 'blur' | 'none';
}) => {
  const { t } = useClock();
  const words = text.split(' ');
  const exitP = out === undefined ? 0 : k(t, [out, out + 0.45], [0, 1], EASE.in);
  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: size,
        fontWeight: weight,
        letterSpacing: `${tracking}em`,
        lineHeight: 1.02,
        color,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        gap: `0 ${size * 0.24}px`,
        opacity: 1 - exitP,
        translate: exit === 'rise' ? `0 ${-exitP * size * 0.35}px` : undefined,
        filter: exit === 'blur' && exitP > 0 ? `blur(${exitP * 18}px)` : undefined,
        ...style,
      }}
    >
      {words.map((w, i) => {
        const s = at + i * stagger;
        const p = k(t, [s, s + 0.75], [0, 1], EASE.out);
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em' }}>
            <span
              style={{
                display: 'inline-block',
                translate: `0 ${(1 - p) * 105}%`,
                rotate: `${(1 - p) * 4}deg`,
                filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined,
                opacity: k(t, [s, s + 0.25], [0, 1]),
                background: gradient,
                WebkitBackgroundClip: gradient ? 'text' : undefined,
                backgroundClip: gradient ? 'text' : undefined,
                color: gradient ? 'transparent' : undefined,
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Wide-tracked small caps label that "decodes" in (letter spacing collapses). */
export const Label = ({ text, at, out, size, color = C.muted, style }: { text: string; at: number; out?: number; size: number; color?: string; style?: React.CSSProperties }) => {
  const { t } = useClock();
  const p = k(t, [at, at + 1.2], [0, 1], EASE.out);
  const o = out === undefined ? 1 : k(t, [out, out + 0.4], [1, 0], EASE.in);
  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: size,
        fontWeight: 500,
        letterSpacing: `${0.55 - 0.2 * p}em`,
        textTransform: 'uppercase',
        color,
        opacity: k(t, [at, at + 0.6], [0, 1]) * o,
        filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {text}
    </div>
  );
};
