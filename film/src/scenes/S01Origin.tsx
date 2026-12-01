import { useLayoutEffect, useMemo, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { CUE, EASE, k, rand, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';
import { useCopy } from '../lib/lang';

const WORD = 'LIXI DEVELOPMENT';

/** Samples the pixels of the typeset wordmark to get particle targets. */
function sampleText(width: number, height: number, size: number, tracking: number) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.font = `600 ${size}px Geist`;
  g.textBaseline = 'middle';
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking * size}px`;
  const m = g.measureText(WORD);
  const tw = m.width - tracking * size; // trailing spacing
  g.fillText(WORD, (width - tw) / 2, height / 2);
  const data = g.getImageData(0, 0, width, height).data;
  const pts: Array<[number, number]> = [];
  const step = Math.max(2, Math.round(size / 26));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 140) pts.push([x, y]);
    }
  }
  return pts;
}

function spriteCanvas(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

/** SCENE 01 — THE ORIGIN: light particles condense into the Lixi Development signature. */
export const S01Origin = () => {
  const { t, width, height, portrait, u } = useClock();
  const copy = useCopy();
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = (portrait ? 50 : 76) * u;
  const tracking = 0.36;
  const textY = height * 0.47;
  const targets = useMemo(() => sampleText(width, height, size, tracking).map(([x, y]) => [x, y - height / 2 + textY] as [number, number]), [width, height, size, textY]);
  const sprite = useMemo(() => spriteCanvas('rgba(0,200,255,0.65)'), []);
  const spriteIce = useMemo(() => spriteCanvas('rgba(103,232,249,0.8)'), []);

  const form = CUE.originForm;
  const crisp = k(t, [form - 0.15, form + 0.6], [0, 1], EASE.out);
  const exit = k(t, [4.35, 5.0], [0, 1], EASE.in);

  useLayoutEffect(() => {
    const g = canvas.current!.getContext('2d')!;
    g.clearRect(0, 0, width, height);
    g.globalCompositeOperation = 'lighter';
    const cx = width / 2;
    const cy = height / 2;
    const n = targets.length;
    // ambient dust that never forms the word
    const dust = 520;
    for (let i = 0; i < dust; i++) {
      const z = 0.25 + rand(i, 9) * 1.2;
      const x = cx + (rand(i, 1) - 0.5) * width * 1.3 + Math.sin(t * 0.3 + i) * 20 * z;
      const y = cy + (rand(i, 2) - 0.5) * height * 1.2 - t * 14 * z;
      const a = k(t, [0.2 + rand(i, 3), 1.2 + rand(i, 3)], [0, 0.35 + 0.4 * rand(i, 4)]) * (1 - exit) * (0.6 + 0.4 * Math.sin(t * 3 + i));
      const s = 3 + 5 * z;
      g.globalAlpha = a;
      g.drawImage(sprite, x - s / 2, y - s / 2, s, s);
    }
    for (let i = 0; i < n; i++) {
      const [tx, ty] = targets[i];
      // start: scattered in depth, converging in a left-to-right sweep
      const z = 0.4 + rand(i, 11) * 2.4;
      const sx = cx + (rand(i, 12) - 0.5) * width * 1.6;
      const sy = cy + (rand(i, 13) - 0.5) * height * 1.5;
      const start = CUE.originParticles + 0.25 + (tx / width) * 0.9 + rand(i, 14) * 0.55;
      const p = k(t, [start, start + 1.35], [0, 1], EASE.inOut);
      const drift = (1 - p) * 30;
      let x = sx + (tx - sx) * p + Math.sin(t * 0.9 + i * 0.7) * drift;
      let y = sy + (ty - sy) * p + Math.cos(t * 0.8 + i) * drift;
      // exit: the word streams toward the camera
      if (exit > 0) {
        const dx = x - cx;
        const dy = y - cy;
        const warp = 1 + exit * exit * (2.5 + rand(i, 15) * 3);
        x = cx + dx * warp;
        y = cy + dy * warp;
      }
      const vis = k(t, [CUE.originParticles + rand(i, 16) * 0.8, CUE.originParticles + 0.6 + rand(i, 16) * 0.8], [0, 1]);
      const settled = p >= 1 ? 1 - crisp * 0.85 : 1;
      const s = (p < 1 ? 2.2 + 4.5 / z : 3.2) * u * (1 + exit * 2);
      g.globalAlpha = Math.min(1, vis * settled * (0.55 + 0.45 * (1 - p) + 0.2)) * (1 - exit * 0.6);
      g.drawImage(p > 0.9 ? spriteIce : sprite, x - s / 2, y - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }, [t, targets, width, height, sprite, spriteIce, crisp, exit, u]);

  const sweep = k(t, [form + 0.3, form + 1.6], [-30, 130], EASE.inOut);
  const line = k(t, [form + 0.35, form + 1.3], [0, 1], EASE.out);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ background: `radial-gradient(45% 35% at 50% 48%, rgba(0,90,200,${0.18 * crisp * (1 - exit)}), transparent 70%)` }} />
      <canvas ref={canvas} width={width} height={height} style={{ position: 'absolute', inset: 0, scale: 1 + exit * 0.4 }} />
      <AbsoluteFill style={{ opacity: 1 - exit, scale: 1 + exit * 0.6, filter: exit > 0 ? `blur(${exit * 12}px)` : undefined }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: textY,
            translate: '0 -50%',
            textAlign: 'center',
            fontFamily: FONT,
            fontWeight: 600,
            fontSize: size,
            letterSpacing: `${tracking}em`,
            paddingLeft: `${tracking}em`,
            lineHeight: 1,
            color: 'transparent',
            backgroundImage: `linear-gradient(100deg, ${C.white} ${sweep - 22}%, #ffffff ${sweep - 4}%, ${C.ice} ${sweep}%, ${C.white} ${sweep + 8}%)`,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            opacity: crisp,
            textShadow: `0 0 ${30 * u}px rgba(0,200,255,${0.35 * crisp})`,
          }}
        >
          {WORD}
        </div>
        {/* neon rule */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: textY + size * 0.95,
            width: (portrait ? 620 : 760) * u * line,
            height: 2 * u,
            translate: '-50% 0',
            borderRadius: 2,
            background: `linear-gradient(90deg, transparent, ${C.neon}, ${C.ice}, ${C.neon}, transparent)`,
            boxShadow: `0 0 ${18 * u}px ${C.neon}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: textY + size * 1.55,
            textAlign: 'center',
            fontFamily: FONT,
            fontWeight: 400,
            fontSize: 26 * u,
            letterSpacing: `${0.9 - 0.3 * k(t, [CUE.originPresents, CUE.originPresents + 1.2], [0, 1])}em`,
            paddingLeft: '0.6em',
            color: C.muted,
            opacity: k(t, [CUE.originPresents, CUE.originPresents + 0.8], [0, 1]),
            filter: `blur(${(1 - k(t, [CUE.originPresents, CUE.originPresents + 0.9], [0, 1])) * 6}px)`,
          }}
        >
          {copy.presents}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
