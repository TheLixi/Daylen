import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from 'remotion';

/** Animated film grain: one tile, re-offset every frame (deterministic). */
export const Grain = ({ opacity = 0.055 }: { opacity?: number }) => {
  const frame = useCurrentFrame();
  const x = Math.floor(random(`gx${frame}`) * 512);
  const y = Math.floor(random(`gy${frame}`) * 512);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile('textures/grain.png')})`,
        backgroundPosition: `${x}px ${y}px`,
        opacity,
        mixBlendMode: 'overlay',
        pointerEvents: 'none',
      }}
    />
  );
};

export const Vignette = ({ strength = 0.62 }: { strength?: number }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(120% 95% at 50% 45%, transparent 55%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: 'none',
    }}
  />
);

/** Soft volumetric light pool. */
export const Glow = ({ x, y, size, color, opacity = 1, blur = 0 }: { x: string | number; y: string | number; size: number; color: string; opacity?: number; blur?: number }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: size,
      height: size,
      translate: '-50% -50%',
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
      opacity,
      filter: blur ? `blur(${blur}px)` : undefined,
      pointerEvents: 'none',
    }}
  />
);

export const DaylenLogoImg = ({ size, style }: { size: number; style?: React.CSSProperties }) => (
  <Img src={staticFile('textures/daylen-logo.svg')} style={{ width: size, height: size, ...style }} />
);
