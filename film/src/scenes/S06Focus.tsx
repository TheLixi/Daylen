import { AbsoluteFill, Img } from 'remotion';
import { CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';
import { Glow } from '../components/Atmosphere';
import { Kinetic } from '../components/Kinetic';
import { NavBar, Phone, phoneHeight, Screen, STATUS_H, useAssets } from '../components/Phone';
import { useCopy } from '../lib/lang';
import { mmss, TimerRing } from '../components/TimerRing';

const T0 = SCENE.focus[0];
const L = (abs: number) => abs - T0;

/** Port of the app's TaskCheck (ring fills neon, check draws, burst). */
const Check = ({ p, size = 22 }: { p: number; size?: number }) => (
  <div style={{ position: 'relative', width: size + 12, height: size + 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <span style={{ position: 'absolute', width: size, height: size, borderRadius: '50%', border: `1.5px solid ${p > 0 ? 'transparent' : '#FF6B81'}`, background: `rgba(0,200,255,${Math.min(1, p * 3)})`, boxShadow: `0 0 ${14 * Math.min(1, p * 3)}px rgba(0,200,255,0.65)` }} />
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'relative' }}>
      <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#02131c" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k(p, [0.15, 0.7], [0, 1])} />
    </svg>
    {p > 0 &&
      Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const b = k(p, [0, 0.8], [0, 1], EASE.out);
        return <span key={i} style={{ position: 'absolute', width: 4, height: 4, borderRadius: 2, background: '#67E8F9', left: '50%', top: '50%', translate: `calc(-50% + ${Math.cos(a) * 16 * b}px) calc(-50% + ${Math.sin(a) * 16 * b}px)`, opacity: 1 - b, scale: 1 - b * 0.6 }} />;
      })}
  </div>
);

/** SCENE 06 — FIND YOUR FOCUS: a giant focus ring; the camera passes through it into a real session. */
export const S06Focus = () => {
  const { t, width, height, portrait, u } = useClock();
  const { layout: LAYOUT, ui } = useAssets();
  const copy = useCopy();
  const H = Math.min(width, height);
  // ---- act 1: the ring
  const ringSize = H * (portrait ? 0.85 : 0.8);
  const born = k(t, [0, 0.9], [0, 1], EASE.out);
  const through = k(t, [L(CUE.focusThrough), L(CUE.focusThrough) + 1.3], [0, 1], EASE.in);
  const tilt = k(t, [0.2, 2.4, L(CUE.focusThrough)], [64, 20, 0], EASE.inOut);
  const ringX = portrait ? width / 2 : width * (0.7 - 0.2 * k(t, [2.7, L(CUE.focusThrough) + 0.3], [0, 1], EASE.inOut));
  const ringY = portrait ? height * 0.58 : height / 2;
  const elapsed = k(t, [1.0, 3.0], [0, 48], EASE.in); // speed-ramped seconds
  const ringScale = (0.04 + 0.96 * born) * (1 + through * through * 7);

  // ---- act 2: the session on the phone
  const pw = (portrait ? 560 : 440) * u;
  const ph = phoneHeight(pw);
  const phoneIn = k(t, [3.25, 4.6], [0, 1], EASE.out);
  const run = k(t, [4.6, L(CUE.focusComplete)], [0.28, 1], EASE.in);
  const done = t >= L(CUE.focusComplete);
  const left = Math.round(25 * 60 * (1 - run));
  const toast = k(t, [L(CUE.focusComplete) + 0.1, L(CUE.focusComplete) + 0.55], [0, 1], EASE.spring) * (1 - k(t, [7.4, 7.8], [0, 1]));
  const taskIn = k(t, [L(CUE.focusComplete) + 0.15, L(CUE.focusComplete) + 0.8], [0, 1], EASE.out);
  const check = k(t, [L(CUE.focusComplete) + 0.55, L(CUE.focusComplete) + 1.4], [0, 1], EASE.out);
  const exit = k(t, [7.55, 8.0], [0, 1], EASE.in);
  const ring = LAYOUT.focus.ring;
  const rowW = 358;
  const rowScale = (portrait ? 1.55 : 1.35) * u;

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <Glow x={ringX} y={ringY} size={H * 1.6} color={`rgba(0,90,220,${0.28 * born * (1 - through)})`} />
      {/* ACT 1 — giant ring */}
      {through < 1 && (
        <AbsoluteFill style={{ perspective: 1600 * u }}>
          <div
            style={{
              position: 'absolute',
              left: ringX - ringSize / 2,
              top: ringY - ringSize / 2,
              transform: `rotateX(${tilt}deg) rotateZ(${t * 6}deg) scale(${ringScale})`,
              opacity: 1 - k(through, [0.75, 1], [0, 1]),
              filter: through > 0.2 ? `blur(${(through - 0.2) * 10}px)` : undefined,
            }}
          >
            <TimerRing size={ringSize} progress={k(t, [0.6, 2.8], [0, 0.22], EASE.inOut)} ticksLit={k(t, [0.15, 1.5], [0, 1], EASE.inOut)} label={mmss(25 * 60 - elapsed)} glow={born} digits={false} />
          </div>
          <div
            style={{
              position: 'absolute',
              left: ringX,
              top: ringY,
              translate: '-50% -50%',
              fontFamily: FONT,
              fontWeight: 300,
              fontSize: ringSize * 0.15,
              letterSpacing: '-0.045em',
              fontVariantNumeric: 'tabular-nums',
              color: C.white,
              opacity: k(t, [0.7, 1.4], [0, 1]) * (1 - k(through, [0, 0.35], [0, 1])),
              scale: 1 + through * 2,
              textShadow: '0 0 40px rgba(0,200,255,0.35)',
            }}
          >
            {mmss(25 * 60 - elapsed)}
          </div>
        </AbsoluteFill>
      )}
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: portrait ? 'flex-start' : 'center',
          alignItems: portrait ? 'center' : 'flex-start',
          paddingLeft: portrait ? 0 : width * 0.075,
          paddingTop: portrait ? height * 0.08 : 0,
          gap: 18 * u,
        }}
      >
        <Kinetic text={copy.focus[0]} at={L(CUE.focusText1)} out={2.75} size={(portrait ? 100 : 104) * u} weight={500} align={portrait ? 'center' : 'left'} />
        <Kinetic text={copy.focus[1]} at={L(CUE.focusText2)} out={2.8} size={(portrait ? 100 : 104) * u} weight={500} align={portrait ? 'center' : 'left'} gradient={`linear-gradient(100deg, ${C.ice}, ${C.neon} 60%, ${C.electric})`} />
      </AbsoluteFill>

      {/* ACT 2 — the session */}
      {phoneIn > 0 && (
        <AbsoluteFill style={{ perspective: 2400 * u, opacity: 1 - exit }}>
          <div
            style={{
              position: 'absolute',
              left: width / 2 - pw / 2 + (portrait ? 0 : -width * 0.12 * k(t, [5.6, 6.4], [0, 1], EASE.inOut)),
              top: (portrait ? height * 0.42 : height / 2) - ph / 2,
              width: pw,
              height: ph,
              transformStyle: 'preserve-3d',
              transform: `translateZ(${(1 - phoneIn) * -1400 - exit * 300}px) rotateY(${k(t, [4.0, 8], [-6, 8]) - exit * 40}deg) rotateX(${(1 - phoneIn) * 10 + 4}deg)`,
              opacity: k(phoneIn, [0, 0.25], [0, 1]),
            }}
          >
            <Phone
              width={pw}
              glare={k(t, [3, 8], [0.1, 0.8])}
              screenGlow={0.4 + (done ? 0.5 * (1 - k(t, [6.0, 7.0], [0, 1])) : 0)}
              overlay={
                <div style={{ position: 'absolute', left: 0, top: STATUS_H + 10 + toast * 6, width: 390, display: 'flex', justifyContent: 'center', transform: 'translateZ(40px)', opacity: toast, translate: `0 ${(1 - toast) * -60}px` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 358, padding: '12px 16px', borderRadius: 16, background: 'rgba(13,18,27,0.92)', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 20px 50px -20px rgba(0,0,0,0.8)', fontFamily: FONT, color: C.white }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.ice} strokeWidth="2" strokeLinecap="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 16v-4M12 8h.01" />
                    </svg>
                    <span style={{ flex: 1, fontSize: 13.5 }}>{copy.toast}</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" stroke={C.muted} strokeWidth="2" strokeLinecap="round">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </div>
                </div>
              }
            >
              <Screen name="focus-base">
                <div style={{ position: 'absolute', left: ring.x, top: ring.y }}>
                  <TimerRing size={280} progress={run} ticksLit={1} label={done ? '00:00' : mmss(left)} glow={0.6 + 0.4 * Math.sin(t * 2.5)} />
                </div>
              </Screen>
              <NavBar />
            </Phone>
          </div>
          {/* the task being focused on, completed */}
          <div
            style={{
              position: 'absolute',
              left: portrait ? width / 2 - (rowW * rowScale) / 2 : width * 0.56,
              top: portrait ? height * 0.82 : height * 0.5 - 45 * rowScale,
              width: rowW,
              transformOrigin: '0 0',
              scale: rowScale,
              opacity: taskIn,
              translate: `${(1 - taskIn) * 120}px 0`,
              filter: `drop-shadow(0 24px 40px rgba(0,0,0,0.7)) drop-shadow(0 0 ${20 * check}px rgba(0,200,255,${0.4 * check}))`,
            }}
          >
            <Img src={ui('tasks-finalize-launch-keynote')} style={{ width: rowW, display: 'block' }} />
            <div style={{ position: 'absolute', left: 6, top: LAYOUT.tasks['finalize-launch-keynote'].h / 2 - 17, background: '#111722', borderRadius: 17 }}>
              <Check p={check} />
            </div>
            <div style={{ position: 'absolute', left: 46, top: 26, height: 1.2, width: 160 * k(check, [0.3, 0.9], [0, 1], EASE.out), background: C.muted }} />
          </div>
          {!portrait && (
            <div style={{ position: 'absolute', left: width * 0.56, top: height * 0.5 + 70 * u, opacity: k(t, [L(CUE.focusComplete) + 0.9, L(CUE.focusComplete) + 1.5], [0, 1]) * (1 - exit) }}>
              <div style={{ fontFamily: FONT, fontSize: 30 * u, color: C.muted, letterSpacing: '-0.01em' }}>
                {copy.focusToday[0]} <span style={{ color: C.white, fontWeight: 500, marginLeft: 12 * u }}>{copy.focusToday[1]}</span>
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
