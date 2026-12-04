import { AbsoluteFill, Img } from 'remotion';
import { BEAT, CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C } from '../lib/theme';
import { Glow } from '../components/Atmosphere';
import { Kinetic } from '../components/Kinetic';
import { useAssets } from '../components/Phone';
import { useCopy } from '../lib/lang';

const T0 = SCENE.steps[0];
const L = (abs: number) => abs - T0;

// real cards from the app; `wipe` = charts that draw themselves when they reach the front
const CARDS: Array<{ img: string; screen: string; name: string; wipe?: boolean }> = [
  { img: 'habits-summary', screen: 'habits', name: 'summary' },
  { img: 'project-progress', screen: 'project', name: 'progress' },
  { img: 'insights-activity', screen: 'insights', name: 'activity', wipe: true },
  { img: 'habits-morning-walk', screen: 'habits', name: 'morning-walk' },
  { img: 'today-goals', screen: 'today', name: 'goals' },
  { img: 'project-milestones', screen: 'project', name: 'milestones' },
  { img: 'today-weekly', screen: 'today', name: 'weekly', wipe: true },
  { img: 'habits-meditate', screen: 'habits', name: 'meditate' },
];
const STEP_DEG = 360 / CARDS.length;

/** SCENE 07 — SMALL STEPS, BIG CHANGE: real habit, goal and insight cards on a beat-driven carousel. */
export const S07Steps = () => {
  const { t, width, height, portrait, u } = useClock();
  const { layout: LAYOUT, ui } = useAssets();
  const copy = useCopy();
  // one snap per beat, each settling with a spring — the carousel *is* the rhythm
  const beats = Math.min(11, Math.max(0, t / BEAT));
  const whole = Math.floor(beats);
  const frac = beats - whole;
  const step = whole + k(frac, [0, 0.62], [0, 1], EASE.spring);
  const exit = k(t, [5.45, 6.0], [0, 1], EASE.in);
  const radius = (portrait ? 700 : 820) * u * (1 + exit * 2.2);
  const cardScale = (portrait ? 1.6 : 1.58) * u;
  const cx = portrait ? width / 2 : width * 0.68;
  const cy = portrait ? height * 0.62 : height * 0.52;
  const intro = k(t, [0, 0.6], [0, 1], EASE.out);
  const flash = k(t, [5.7, 6.0], [0, 1], EASE.in);

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <Glow x={cx} y={cy} size={1500 * u} color="rgba(0,110,255,0.3)" />
      <AbsoluteFill style={{ perspective: 1700 * u, perspectiveOrigin: `${(cx / width) * 100}% ${(cy / height) * 100}%` }}>
        <div style={{ position: 'absolute', left: cx, top: cy, transformStyle: 'preserve-3d', transform: `translateZ(${-radius + 120 * u}px) rotateX(-6deg)` }}>
          {CARDS.map((c, i) => {
            const b = LAYOUT[c.screen][c.name];
            // wrap around the ring so the carousel never runs out of cards
            const n = CARDS.length;
            let d = (((i - step) % n) + n) % n;
            if (d > n / 2) d -= n;
            const ang = d * STEP_DEG * 0.62 - 18;
            const norm = ((((ang + 180) % 360) + 360) % 360) - 180; // -180..180
            const front = 1 - Math.min(1, Math.abs(norm + 18) / (STEP_DEG * 0.62));
            const wipe = c.wipe ? k(front, [0.55, 1], [0, 1], EASE.inOut) : 1;
            const sweep = k(front, [0.6, 1], [-40, 140]);
            return (
              <div
                key={c.img}
                style={{
                  position: 'absolute',
                  width: b.w,
                  height: b.h,
                  left: -b.w / 2,
                  top: -b.h / 2,
                  transform: `rotateY(${ang}deg) translateZ(${radius}px) scale(${cardScale * (0.9 + 0.12 * front)})`,
                  opacity: intro * k(Math.abs(norm + 18), [40, 85], [1, 0]),
                  filter: `brightness(${0.4 + 0.6 * front}) blur(${(1 - front) * 2.5}px) drop-shadow(0 30px 40px rgba(0,0,0,0.75)) drop-shadow(0 0 ${28 * front}px rgba(0,200,255,${0.4 * front}))`,
                }}
              >
                <Img src={ui(c.img)} style={{ width: b.w, height: b.h, display: 'block' }} />
                {c.wipe && (
                  // the chart (lower part of the card) draws in from the left
                  <div style={{ position: 'absolute', left: 16 + (b.w - 32) * wipe, right: 16, top: b.h * 0.3, bottom: 14, background: '#111722' }} />
                )}
                <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: `linear-gradient(105deg, transparent ${sweep - 18}%, rgba(255,255,255,0.13) ${sweep}%, transparent ${sweep + 18}%)`, mixBlendMode: 'screen' }} />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: portrait ? 'flex-start' : 'center',
          alignItems: portrait ? 'center' : 'flex-start',
          paddingLeft: portrait ? 0 : width * 0.075,
          paddingTop: portrait ? height * 0.08 : 0,
          gap: 8 * u,
          opacity: 1 - exit,
        }}
      >
        <Kinetic text={copy.steps[0]} at={L(CUE.stepsText1)} size={(portrait ? 104 : 112) * u} weight={500} align={portrait ? 'center' : 'left'} />
        <Kinetic text={copy.steps[1]} at={L(CUE.stepsText2)} size={(portrait ? 104 : 112) * u} weight={500} align={portrait ? 'center' : 'left'} />
        <Kinetic text={copy.steps[2]} at={L(CUE.stepsText3)} size={(portrait ? 104 : 112) * u} weight={500} align={portrait ? 'center' : 'left'} gradient={`linear-gradient(100deg, ${C.ice}, ${C.neon} 55%, ${C.electric})`} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 50%, rgba(220,250,255,${flash}), rgba(0,160,255,${flash * 0.9}) 60%, rgba(6,8,13,${flash}))` }} />
    </AbsoluteFill>
  );
};
