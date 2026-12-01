import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CUE, EASE, k, rand, SCENE, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';

const T0 = SCENE.chaos[0];
const L = (abs: number) => abs - T0;

const TASKS = ['Reply to 14 emails', 'Quarterly report', 'Renew passport', 'Team sync', 'Pick up groceries', 'Fix login bug', 'Call the landlord', 'Book dentist', 'Pay rent', 'Update CV', 'Prepare slides', 'Water the plants', 'Gym?', 'Read contract', 'Plan the trip', 'Invoice #1042'];
const ALERTS = ['3 overdue', 'Meeting in 5 min', '12 unread', 'Due today', 'Reminder', '2 conflicts', 'Deadline moved', '9 new tasks'];
const TIMES = ['09:30', '10:15', '11:00', '13:45', '15:00', '16:30', '18:00', '21:00', '07:45'];
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

type Kind = 'task' | 'date' | 'grid' | 'note' | 'alert' | 'time' | 'bars';
const KINDS: Kind[] = ['task', 'task', 'task', 'alert', 'date', 'note', 'grid', 'time', 'task', 'alert', 'bars', 'date'];

const card: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,0.07), transparent 40%), #111722',
  border: '1px solid #202C3D',
  borderRadius: 22,
  boxShadow: '0 30px 60px -20px rgba(0,0,0,0.9)',
  fontFamily: FONT,
  color: C.white,
};

const Fragment = ({ kind, i }: { kind: Kind; i: number }) => {
  const flag = ['#FF6B81', '#FBBF24', '#67E8F9'][i % 3];
  switch (kind) {
    case 'task':
      return (
        <div style={{ ...card, width: 430, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 18 }}>
          <span style={{ width: 30, height: 30, borderRadius: 15, border: `2.5px solid ${flag}`, flexShrink: 0 }} />
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 27, fontWeight: 500 }}>{TASKS[i % TASKS.length]}</span>
            <span style={{ display: 'block', fontSize: 19, color: i % 4 === 0 ? '#ff8a9b' : C.muted, marginTop: 4 }}>{i % 4 === 0 ? 'Overdue · ' : 'Today · '}{TIMES[i % TIMES.length]}</span>
          </span>
          <span style={{ width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderBottom: `16px solid ${flag}` }} />
        </div>
      );
    case 'date':
      return (
        <div style={{ ...card, width: 150, height: 170, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 22, color: C.muted, letterSpacing: '0.1em' }}>{DAYS[i % 7]}</span>
          <span style={{ fontSize: 76, fontWeight: 400, letterSpacing: '-0.04em' }}>{(i * 7) % 28 + 1}</span>
        </div>
      );
    case 'grid':
      return (
        <div style={{ ...card, width: 380, padding: 22, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
          {Array.from({ length: 35 }).map((_, j) => (
            <span key={j} style={{ height: 34, borderRadius: 9, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, background: rand(j, i) > 0.72 ? 'rgba(0,200,255,0.25)' : rand(j, i + 3) > 0.85 ? 'rgba(255,107,129,0.25)' : 'rgba(255,255,255,0.03)' }}>
              {(j % 31) + 1}
            </span>
          ))}
        </div>
      );
    case 'note':
      return (
        <div style={{ ...card, width: 330, padding: 24 }}>
          <div style={{ fontSize: 25, fontWeight: 600, marginBottom: 14 }}>{['Ideas', 'Meeting notes', 'To remember', 'Shopping'][i % 4]}</div>
          {[0.95, 0.8, 0.9, 0.55].map((w, j) => (
            <div key={j} style={{ height: 11, width: `${w * 100}%`, borderRadius: 6, background: 'rgba(137,150,170,0.28)', marginTop: 11 }} />
          ))}
        </div>
      );
    case 'alert':
      return (
        <div style={{ ...card, borderRadius: 999, padding: '16px 28px', display: 'flex', alignItems: 'center', gap: 14, fontSize: 25, fontWeight: 500, background: 'rgba(17,23,34,0.92)' }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, background: i % 2 ? '#ff6b81' : C.neon, boxShadow: `0 0 18px ${i % 2 ? '#ff6b81' : C.neon}` }} />
          {ALERTS[i % ALERTS.length]}
        </div>
      );
    case 'time':
      return <div style={{ fontFamily: FONT, fontSize: 120, fontWeight: 300, letterSpacing: '-0.05em', color: 'rgba(245,249,255,0.75)' }}>{TIMES[i % TIMES.length]}</div>;
    case 'bars':
      return (
        <div style={{ ...card, width: 300, height: 170, padding: 22, display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          {[0.4, 0.8, 0.55, 1, 0.3, 0.7, 0.9].map((h, j) => (
            <span key={j} style={{ flex: 1, height: `${h * 100}%`, borderRadius: 7, background: j === 3 ? C.neon : 'rgba(0,200,255,0.3)' }} />
          ))}
        </div>
      );
  }
};

const COUNT = 80;
const DEPTH = 4600;

/** SCENE 02 — THE CHAOS: the camera races through a tunnel of everyday noise, then everything stops. */
export const S02Chaos = () => {
  const { t, portrait, u } = useClock();
  const stop = L(CUE.chaosStop);
  const tt = Math.min(t, stop);
  // speed ramp: distance travelled = ∫ speed dt  (speed 700 → 4200 px/s)
  // the stream is already in motion when we cut in (offset), then accelerates
  const travel = 2400 + 600 * tt + 0.5 * ((3600 - 600) / stop) * tt * tt;
  const frozen = t >= stop;
  const blackout = k(t, [stop + 0.06, stop + 0.32], [0, 1], EASE.in);
  const shake = frozen ? 0 : Math.sin(t * 61) * (tt / stop) * 3;

  const phrases = [
    { text: 'Too many tasks.', at: L(CUE.chaosText1), until: L(CUE.chaosText2) },
    { text: 'Too many plans.', at: L(CUE.chaosText2), until: L(CUE.chaosText3) },
    { text: 'Too much noise.', at: L(CUE.chaosText3), until: stop + 1 },
  ];

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(60% 60% at 50% 50%, rgba(37,99,235,0.16), transparent 70%)' }} />
      <AbsoluteFill style={{ perspective: 1100 * u, perspectiveOrigin: '50% 50%', translate: `${shake}px ${shake * 0.6}px` }}>
        {Array.from({ length: COUNT }).map((_, i) => {
          const kind = KINDS[i % KINDS.length];
          const ang = rand(i, 1) * Math.PI * 2;
          const radius = (portrait ? 300 : 420) + rand(i, 2) * (portrait ? 520 : 760);
          const x = Math.cos(ang) * radius * (portrait ? 0.75 : 1.25);
          const y = Math.sin(ang) * radius * (portrait ? 1.3 : 0.75);
          const z0 = -rand(i, 3) * DEPTH;
          let z = ((z0 + travel) % DEPTH) - DEPTH + 400;
          if (z > 400) z -= DEPTH;
          const near = k(z, [-DEPTH, -DEPTH + 1100, -700, 320], [0, 1, 1, 0], EASE.inOut as never);
          const appear = k(t, [rand(i, 4) * 0.35, rand(i, 4) * 0.35 + 0.45], [0, 1]);
          // depth of field + speed smear near the lens
          const dof = Math.abs(z + 1500) / 900;
          const speed = 600 + ((3600 - 600) / stop) * tt;
          const smear = frozen ? 0 : Math.max(0, (z + 900) / 1100) * (speed / 3600) * 7;
          const rot = (rand(i, 5) - 0.5) * 50 + t * (rand(i, 6) - 0.5) * 30 * (frozen ? 0 : 1);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: `translate3d(${x * u}px, ${y * u}px, ${z * u}px) translate(-50%, -50%) rotateY(${rot}deg) rotateX(${rot * 0.4}deg) scale(${u})`,
                opacity: near * appear * (frozen ? 1 - blackout : 1),
                // blur only where it reads (quantized), it is the costliest part of this scene to rasterize
                filter: (() => {
                  const b = Math.round(Math.min(8, dof * 2.2 + smear) * 2) / 2;
                  const parts = [b >= 1 ? `blur(${b}px)` : '', frozen ? 'saturate(0.3) brightness(0.8)' : ''].join(' ').trim();
                  return parts || undefined;
                })(),
              }}
            >
              <Fragment kind={kind} i={i} />
            </div>
          );
        })}
      </AbsoluteFill>
      {/* kinetic phrases */}
      <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {phrases.map((p, i) => {
          if (t < p.at - 0.05 || t > p.until + 0.1) return null;
          const lt = t - p.at;
          const inP = k(lt, [0, 0.28], [0, 1], EASE.snap);
          const outP = i < 2 ? k(t, [p.until - 0.12, p.until + 0.02], [0, 1], EASE.in) : 0;
          const glitch = lt < 0.35 && !frozen ? Math.sin(lt * 90) * (1 - lt / 0.35) * 14 : 0;
          const size = (portrait ? 118 : 168) * u;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                fontFamily: FONT,
                fontWeight: 600,
                fontSize: size,
                letterSpacing: '-0.05em',
                color: C.white,
                whiteSpace: portrait ? 'normal' : 'nowrap',
                textAlign: 'center',
                width: portrait ? '80%' : undefined,
                lineHeight: 0.98,
                scale: 1.25 - inP * 0.25 + (frozen ? 0 : (t - p.at) * 0.03),
                opacity: inP * (1 - outP) * (1 - blackout),
                translate: `${glitch}px 0`,
                textShadow: `${-glitch * 0.6 - 3}px 0 rgba(255,60,90,${0.55 * (1 - inP * 0.6)}), ${glitch * 0.6 + 3}px 0 rgba(0,200,255,${0.65 * (1 - inP * 0.5)}), 0 0 ${40 * u}px rgba(0,0,0,0.9)`,
                filter: inP < 1 ? `blur(${(1 - inP) * 14}px)` : undefined,
              }}
            >
              {p.text}
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.black, opacity: blackout }} />
    </AbsoluteFill>
  );
};
