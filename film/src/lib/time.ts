import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from '../timeline.json';

export const TL = timeline;
export const CUE = timeline.cues;
export const SCENE = timeline.scenes as Record<keyof typeof timeline.scenes, [number, number]>;
export const FPS = timeline.fps;
export const BEAT = 60 / timeline.bpm;

/** Frames from seconds. */
export const sec = (s: number) => Math.round(s * FPS);

// Easing vocabulary used across the film
export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // expo-like settle
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  glide: Easing.bezier(0.33, 0, 0.1, 1),
  snap: Easing.bezier(0.2, 0.9, 0.1, 1),
  spring: Easing.spring({ damping: 14, mass: 0.6, stiffness: 120 }),
  softSpring: Easing.spring({ damping: 200 }),
};

/** Clamped interpolation in seconds of the *local* timeline. */
export const k = (t: number, input: number[], output: number[], easing: ((x: number) => number) | ((x: number) => number)[] = EASE.out) =>
  interpolate(t, input, output, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easing as never });

/** Current time in seconds (relative to the enclosing Sequence) plus layout helpers. */
export const useClock = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const portrait = height > width;
  const u = Math.min(width, height) / 1080; // design unit: 1 at 1080p (either orientation)
  return { frame, t: frame / fps, fps, width, height, portrait, u };
};

/** Deterministic pseudo random in [0,1). */
export const rand = (i: number, seed = 1) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
