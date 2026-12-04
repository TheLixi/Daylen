import { AbsoluteFill, Img } from 'remotion';
import { CUE, EASE, k, rand, SCENE, useClock } from '../lib/time';
import { C } from '../lib/theme';
import { Glow } from '../components/Atmosphere';
import { Kinetic } from '../components/Kinetic';
import { NavBar, Phone, phoneHeight, Screen, SCREEN_H, STATUS_H, useAssets } from '../components/Phone';
import { useCopy } from '../lib/lang';

const T0 = SCENE.day[0];
const L = (abs: number) => abs - T0;

// dashboard layers in the order they land, with their exploded-view depth
const CARDS: Array<{ name: string; depth: number }> = [
  { name: 'header', depth: 70 },
  { name: 'focus', depth: 190 },
  { name: 'current', depth: 130 },
  { name: 'progress', depth: 160 },
  { name: 'completed', depth: 150 },
  { name: 'next', depth: 110 },
];

/** SCENE 04 — YOUR DAY, REIMAGINED: the real dashboard assembles itself, separates into layers and locks back together. */
export const S04Day = () => {
  const { t, width, height, portrait, u } = useClock();
  const { layout: LAYOUT, ui } = useAssets();
  const copy = useCopy();
  const pw = (portrait ? 520 : 452) * u;
  const ph = phoneHeight(pw);
  const explode = k(t, [L(CUE.dayExplode), L(CUE.dayExplode) + 1.1], [0, 1], EASE.inOut) * (1 - k(t, [L(CUE.dayRecombine), L(CUE.dayRecombine) + 0.9], [0, 1], EASE.snap));
  const enter = k(t, [0, 1.3], [0, 1], EASE.out);
  const rotY = k(t, [0, 1.5, L(CUE.dayExplode), L(CUE.dayExplode) + 1.2, L(CUE.dayRecombine), L(CUE.dayRecombine) + 1.2, 8], [-42, -16, -16, -34, -34, -12, -8], EASE.inOut) * (portrait ? 0.7 : 1);
  const rotX = k(t, [0, 1.5, L(CUE.dayExplode) + 1.2, L(CUE.dayRecombine) + 1.2], [14, 6, 12, 4], EASE.inOut);
  // exit: push into the screen (handoff to the planner)
  const push = k(t, [7.25, 8.0], [0, 1], EASE.in);
  const cx = portrait ? width / 2 : width * 0.64;
  const cy = portrait ? height * 0.6 : height / 2;
  const float = Math.sin(t * 1.1) * 8 * u;
  const flashIn = k(t, [0, 0.5], [1, 0], EASE.out);

  const overlay = (
    <>
      {CARDS.map((c, i) => {
        const b = LAYOUT.today[c.name];
        const land = L(CUE.dayCards) + i * 0.25;
        const p = k(t, [land - 0.55, land + 0.35], [0, 1], EASE.out);
        const fromX = (rand(i, 3) - 0.5) * 900;
        const fromY = (rand(i, 4) - 0.6) * 700;
        const z = (1 - p) * 900 + explode * c.depth;
        const bottom = b.y + STATUS_H + b.h;
        const clip = Math.max(0, bottom - (SCREEN_H - 6));
        return (
          <Img
            key={c.name}
            src={ui(`today-${c.name}`)}
            style={{
              position: 'absolute',
              left: b.x,
              top: b.y + STATUS_H,
              width: b.w,
              height: b.h,
              transform: `translate3d(${fromX * (1 - p)}px, ${fromY * (1 - p)}px, ${z}px) rotateY(${(1 - p) * (rand(i, 5) - 0.5) * 70}deg) rotateX(${(1 - p) * 30}deg)`,
              opacity: k(p, [0, 0.3], [0, 1]),
              clipPath: clip ? `inset(0 0 ${clip}px 0 round 0 0 22px 22px)` : undefined,
              filter: explode > 0.01 ? `drop-shadow(0 ${30 * explode}px ${40 * explode}px rgba(0,0,0,0.8)) drop-shadow(0 0 ${22 * explode}px rgba(0,200,255,${0.35 * explode}))` : undefined,
            }}
          />
        );
      })}
      <div style={{ position: 'absolute', inset: 0, transform: `translateZ(${explode * 230}px)` }}>
        <NavBar style={{ opacity: k(t, [L(CUE.dayCards) + 1.6, L(CUE.dayCards) + 2.1], [0, 1]), translate: `0 ${(1 - k(t, [L(CUE.dayCards) + 1.6, L(CUE.dayCards) + 2.3], [0, 1], EASE.out)) * 60}px` }} />
      </div>
    </>
  );

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <Glow x={cx} y={cy} size={1400 * u} color="rgba(0,120,255,0.32)" />
      <Glow x={cx + 200 * u} y={cy - 260 * u} size={700 * u} color="rgba(0,200,255,0.18)" />
      <AbsoluteFill style={{ perspective: 2400 * u, perspectiveOrigin: `${(cx / width) * 100}% 50%` }}>
        <div
          style={{
            position: 'absolute',
            left: cx - pw / 2,
            top: cy - ph / 2 + float,
            width: pw,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateZ(${(1 - enter) * -500 + push * 2100}px) rotateY(${rotY * (1 - push)}deg) rotateX(${rotX * (1 - push)}deg)`,
            opacity: k(t, [0, 0.35], [0, 1]),
          }}
        >
          <Phone width={pw} glare={k(t, [0, 8], [0, 1])} screenGlow={0.4 + explode * 0.6} overlay={overlay}>
            <Screen name="today-full-base" />
          </Phone>
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: portrait ? 'flex-start' : 'center',
          alignItems: portrait ? 'center' : 'flex-start',
          paddingLeft: portrait ? 0 : width * 0.085,
          paddingTop: portrait ? height * 0.08 : 0,
          gap: 18 * u,
          opacity: 1 - push,
        }}
      >
        <Kinetic text={copy.day[0]} at={L(CUE.dayText1)} out={7.0} size={(portrait ? 112 : 132) * u} weight={500} align={portrait ? 'center' : 'left'} />
        <Kinetic text={copy.day[1]} at={L(CUE.dayText2)} out={7.05} size={(portrait ? 64 : 72) * u} weight={400} color={C.ice} tracking={-0.035} align={portrait ? 'center' : 'left'} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(70% 70% at 50% 50%, rgba(210,248,255,${flashIn}), rgba(0,160,255,${flashIn * 0.8}) 55%, rgba(6,8,13,${flashIn}))` }} />
      <AbsoluteFill style={{ background: C.black, opacity: k(t, [7.6, 8.0], [0, 1], EASE.in) }} />
    </AbsoluteFill>
  );
};
