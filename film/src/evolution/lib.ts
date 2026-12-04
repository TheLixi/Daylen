import { useCurrentFrame, useVideoConfig } from 'remotion';
import tl from './timeline.json';
export { k, EASE, rand } from '../lib/time';
export { C, FONT } from '../lib/theme';

/** "The Next Evolution" — every picture and sound cue lives in timeline.json (shared with audio/evolution.py). */
export const EVO = tl;
export const CUE = tl.cues;
export type SceneKey = keyof typeof tl.scenes;
export const SCN = tl.scenes as Record<SceneKey, [number, number]>;
export const FPS = tl.fps;
export const BEAT = 60 / tl.bpm;
export const f = (s: number) => Math.round(s * FPS);

/**
 * Absolute film time (seconds) inside a scene Sequence: scenes are written against the
 * film clock so cues read exactly like the timeline.
 */
export const useAbs = (scene: SceneKey) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return { T: SCN[scene][0] + frame / FPS, frame, width, height, u: width / 1080 };
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** Critically damped-ish spring response 0→1 (overshoot ~4%) for t seconds after start. */
export const springAt = (t: number, freq = 2.2, damp = 0.62) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * freq;
  const wd = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * t) * (Math.cos(wd * t) + ((damp * w) / wd) * Math.sin(wd * t));
};
/** Short decaying pulse (0..1) peaking at t=0. */
export const pulse = (t: number, len = 0.5) => (t < 0 ? 0 : Math.exp(-t / (len / 3)));
