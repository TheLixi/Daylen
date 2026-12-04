import { AbsoluteFill } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C } from '../lib/theme';
import { GlassLogo, Studio } from '../three/GlassLogo';
import { Kinetic } from '../components/Kinetic';
import { useCopy } from '../lib/lang';

const T0 = SCENE.reveal[0];
const L = (abs: number) => abs - T0;

/** SCENE 03 — THE REVEAL: a glass coil is drawn out of light and unwinds into the Daylen mark. */
export const S03Reveal = () => {
  const { t, width, height, portrait, u } = useClock();
  const copy = useCopy();
  const grow = k(t, [L(CUE.revealGrow), L(CUE.revealGrow) + 2.3], [0, 1], EASE.inOut);
  const seed = k(t, [0, 0.7], [0, 0.32]);
  const ignite = k(t, [L(CUE.revealSun), L(CUE.revealSun) + 0.7], [0, 1], EASE.out);
  const sun = Math.max(seed * k(t, [1.2, 2.0], [1, 0.55]), ignite);
  const light = k(t, [0.4, 2.8], [0, 1], EASE.inOut);
  const morph = k(t, [L(CUE.revealMorph), L(CUE.revealImpact)], [0, 1], EASE.inOut);
  const impact = L(CUE.revealImpact);
  const pulse = k(t, [impact - 0.05, impact + 0.06, impact + 1.4], [0, 1, 0], EASE.out);
  const spin = t * 0.62;
  // the mark glides aside to make room for the line
  const side = k(t, [impact + 0.35, impact + 1.5], [0, 1], EASE.inOut);
  const pos: [number, number, number] = portrait ? [0, 1.55 * side, 0] : [-2.35 * side, 0, 0];
  // a 9:16 frame has a much narrower horizontal field of view: pull the camera back
  const camZ = k(t, [0, impact, impact + 2.5, 7.3, 8.0], [13, 9.4, 8.9, 8.6, 1.2], [EASE.inOut, EASE.out, EASE.inOut, EASE.in]) * (portrait ? 1.85 : 1);
  const camX = k(t, [0, impact], [1.6, 0], EASE.inOut);
  const scale = portrait ? 0.9 : 1;

  const flash = k(t, [impact - 0.04, impact + 0.05, impact + 0.9], [0, 1, 0], EASE.out);
  const exitFlash = k(t, [7.45, 7.95], [0, 1], EASE.in);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [camX, 0, camZ], fov: 34 }} gl={{ antialias: true, alpha: false }} dpr={[1, 2]}>
        <color attach="background" args={['#06080d']} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[3, 5, 4]} intensity={1.4} color="#e6fbff" />
        <GlassLogo grow={grow} morph={morph} sun={sun} light={light} spin={spin} pulse={pulse} time={t} scale={scale} position={pos} />
        <Studio />
      </ThreeCanvas>
      {/* impact flash */}
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 50%, rgba(170,240,255,${0.55 * flash}), rgba(0,120,255,${0.25 * flash}) 45%, transparent 75%)`, mixBlendMode: 'screen' }} />
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: portrait ? 'flex-end' : 'center',
          alignItems: portrait ? 'center' : 'flex-start',
          paddingLeft: portrait ? 0 : width * 0.5,
          paddingBottom: portrait ? height * 0.17 : 0,
          gap: 26 * u,
        }}
      >
        <Kinetic text={copy.meet} at={impact + 0.75} out={7.2} size={(portrait ? 128 : 150) * u} weight={500} align={portrait ? 'center' : 'left'} gradient={`linear-gradient(100deg, ${C.white} 30%, ${C.ice} 75%, ${C.neon})`} exit="blur" />
        <Kinetic text={copy.slogan} at={L(CUE.revealTagline)} out={7.1} size={(portrait ? 52 : 54) * u} weight={400} color="rgba(245,249,255,0.78)" tracking={-0.02} align={portrait ? 'center' : 'left'} stagger={0.05} exit="blur" />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(50% 50% at 50% 50%, rgba(220,250,255,${exitFlash}), rgba(0,170,255,${exitFlash * 0.9}) 60%, rgba(6,8,13,${exitFlash}))` }} />
    </AbsoluteFill>
  );
};
