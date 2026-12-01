import { AbsoluteFill } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';
import { Kinetic, Label } from '../components/Kinetic';
import { LogoMark } from '../components/LogoMark';
import { Phone, phoneHeight, Screen } from '../components/Phone';
import { GlassLogo, Studio } from '../three/GlassLogo';
import { useCopy } from '../lib/lang';

const T0 = SCENE.hero[0];
const L = (abs: number) => abs - T0;

/** SCENE 08 — THE HERO MOMENT: three real screens, the glass coil, "Think less. Live more." */
export const S08Hero = () => {
  const { t, width, height, portrait, u } = useClock();
  const copy = useCopy();
  const think = L(CUE.heroText1);
  const logoAt = L(CUE.heroLogo);
  const dim = k(t, [think - 0.2, think + 0.5], [0, 1], EASE.inOut) * (1 - k(t, [logoAt - 0.4, logoAt], [0, 1]));
  const apart = k(t, [logoAt - 0.55, logoAt + 0.2], [0, 1], EASE.in);
  const flashIn = k(t, [0, 0.45], [1, 0], EASE.out);
  const logoP = k(t, [logoAt, logoAt + 1.3], [0, 1]);
  const logoFlash = k(t, [logoAt - 0.03, logoAt + 0.05, logoAt + 0.9], [0, 0.9, 0], EASE.out);
  const toBlack = k(t, [6.4, 7.0], [0, 1], EASE.inOut);
  const drift = k(t, [0, 7], [-7, 7], EASE.inOut);

  const center = (portrait ? 500 : 430) * u;
  const side = (portrait ? 400 : 380) * u;
  const phones = [
    { screen: 'planner', w: side, x: -(portrait ? 330 : 560) * u, z: -260, ry: 26, at: 0.3, out: -1 },
    { screen: 'focus', w: side, x: (portrait ? 330 : 560) * u, z: -260, ry: -26, at: 0.55, out: 1 },
    { screen: 'today', w: center, x: 0, z: 0, ry: 0, at: 0.05, out: 0 },
  ];
  const cy = portrait ? height * 0.54 : height * 0.53;

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      {/* the glass coil, large and slow, behind everything */}
      <AbsoluteFill style={{ opacity: (1 - toBlack) * (1 - 0.62 * k(t, [logoAt - 0.45, logoAt + 0.5], [0, 1], EASE.inOut)) }}>
        <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, portrait ? 12.5 : 9.2], fov: 34 }} gl={{ antialias: true, alpha: false }} dpr={[1, 2]}>
          <color attach="background" args={['#06080d']} />
          <ambientLight intensity={0.25} />
          <directionalLight position={[3, 5, 4]} intensity={1.4} color="#e6fbff" />
          <GlassLogo grow={1} morph={0} sun={0.9 * (1 - k(t, [logoAt - 0.5, logoAt], [0, 1]))} light={0.75 - 0.3 * k(t, [logoAt - 0.5, logoAt + 0.4], [0, 1])} spin={0.9 + t * 0.32} time={t + 30} scale={portrait ? 1.05 : 1.25} position={[portrait ? 0 : 0.3, portrait ? 0.5 : 0.1, -1.8]} tilt={0.42} />
          <Studio />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(6,8,13,${0.35 + dim * 0.35 + 0.25 * k(t, [logoAt - 0.4, logoAt + 0.4], [0, 1])})` }} />

      {/* phones */}
      <AbsoluteFill style={{ perspective: 2600 * u }}>
        <div style={{ position: 'absolute', left: width / 2, top: cy, transformStyle: 'preserve-3d', transform: `rotateY(${drift}deg) translateZ(${-dim * 380}px)` }}>
          {phones.map((p) => {
            const land = k(t, [p.at, p.at + 1.0], [0, 1], EASE.spring);
            const h = phoneHeight(p.w);
            const away = apart * (p.out === 0 ? 1 : 1);
            return (
              <div
                key={p.screen}
                style={{
                  position: 'absolute',
                  left: p.x - p.w / 2 + p.out * away * width * 0.5,
                  top: -h / 2 + (1 - land) * height * 0.9 + (p.out === 0 ? away * height * 0.8 : 0),
                  width: p.w,
                  height: h,
                  transformStyle: 'preserve-3d',
                  transform: `translateZ(${p.z * u}px) rotateY(${p.ry}deg) rotateX(${(1 - land) * 32}deg)`,
                  opacity: k(land, [0, 0.2], [0, 1]) * (1 - k(apart, [0.6, 1], [0, 1])),
                  filter: `brightness(${1 - dim * 0.62})`,
                }}
              >
                <Phone width={p.w} glare={k(t, [p.at + 0.6, 2.6], [0, 1], EASE.inOut)} screenGlow={0.6}>
                  <Screen name={p.screen} />
                </Phone>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Think less. Live more. */}
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 * u }}>
        <Kinetic text={copy.hero[0]} at={think} out={logoAt - 0.5} size={(portrait ? 150 : 196) * u} weight={500} align="center" exit="blur" style={{ textShadow: '0 10px 60px rgba(0,0,0,0.6)' }} />
        <Kinetic text={copy.hero[1]} at={L(CUE.heroText2)} out={logoAt - 0.45} size={(portrait ? 150 : 196) * u} weight={500} align="center" exit="blur" gradient={`linear-gradient(100deg, ${C.white} 10%, ${C.ice} 50%, ${C.neon} 80%)`} />
      </AbsoluteFill>

      {/* the Daylen lockup */}
      {t >= logoAt - 0.05 && (
        <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 * u, translate: `0 ${-20 * u}px` }}>
          <div style={{ scale: 1.15 - 0.15 * k(t, [logoAt, logoAt + 1.2], [0, 1], EASE.out) }}>
            <LogoMark size={(portrait ? 220 : 210) * u} p={logoP} glow={1 + logoFlash} />
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: (portrait ? 104 : 110) * u, letterSpacing: '-0.045em', color: C.white, opacity: k(t, [logoAt + 0.35, logoAt + 0.9], [0, 1]), filter: `blur(${(1 - k(t, [logoAt + 0.35, logoAt + 1.0], [0, 1])) * 10}px)` }}>Daylen</div>
          <Label text={copy.product} at={logoAt + 0.9} size={24 * u} color="rgba(190,205,225,0.92)" />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 45%, rgba(190,245,255,${logoFlash * 0.6}), transparent 70%)`, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: `radial-gradient(70% 70% at 50% 50%, rgba(220,250,255,${flashIn}), rgba(0,160,255,${flashIn * 0.8}) 55%, rgba(6,8,13,${flashIn}))` }} />
    </AbsoluteFill>
  );
};
