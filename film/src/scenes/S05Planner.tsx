import { AbsoluteFill, Img } from 'remotion';
import { CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';
import { Glow } from '../components/Atmosphere';
import { Kinetic } from '../components/Kinetic';
import { APP_H, NavBar, Phone, phoneHeight, SCREEN_W, STATUS_H, useAssets } from '../components/Phone';
import { useCopy } from '../lib/lang';

const T0 = SCENE.planner[0];
const L = (abs: number) => abs - T0;

const HEADER_H = 240; // header + tabs + date strip, cropped from the real planner
const NOW = 10 + 41 / 60;
const EVENTS = ['daily-standup', 'meeting-with-product-team', 'lunch-with-elif', 'finalize-launch-keynote', 'design-review'];

/** Ported DateStrip (same metrics & styles as the app): 46px days, 6px gap, sliding neon pill. */
const DateStrip = ({ t, locale }: { t: number; locale: string }) => {
  const days = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(2026, 10, 19 + i); // from Nov 19
    return { wd: d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', ''), n: d.getDate(), key: i };
  });
  const sel = 14; // Thu Dec 3
  const from = 7; // Thu Nov 26
  const step = 52;
  const slide = k(t, [L(CUE.plannerDays), L(CUE.plannerDays) + 1.1], [0, 1], EASE.inOut);
  const pick = k(t, [L(CUE.plannerDays) + 0.75, L(CUE.plannerDays) + 1.35], [0, 1], EASE.spring);
  const centerIdx = from + (sel - from) * slide;
  const pillIdx = from + (sel - from) * pick;
  const x0 = SCREEN_W / 2 - 23 - centerIdx * step;
  const marks = new Set([10, 11, 12, 13, 14, 15, 16, 21]);
  return (
    <div style={{ position: 'absolute', left: 0, top: STATUS_H + 157.5, width: SCREEN_W, height: 74, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: x0 + pillIdx * step, top: 4, width: 46, height: 66, borderRadius: 16, background: 'linear-gradient(180deg,#3ad8ff,#00c8ff)', boxShadow: '0 8px 26px -6px rgba(0,200,255,0.8), inset 0 1px 0 rgba(255,255,255,0.5)' }} />
      {days.map((d, i) => {
        const on = Math.abs(i - pillIdx) < 0.5;
        return (
          <div key={d.key} style={{ position: 'absolute', left: x0 + i * step, top: 4, width: 46, height: 66, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontFamily: FONT }}>
            <span style={{ fontSize: 10.5, color: on ? '#032033' : C.muted, fontWeight: on ? 500 : 400 }}>{d.wd}</span>
            <span style={{ fontSize: 17, fontWeight: 500, color: on ? '#021018' : i === sel ? C.neon : C.white }}>{d.n}</span>
            <span style={{ width: 4, height: 4, borderRadius: 2, background: marks.has(i) ? (on ? 'rgba(2,16,24,0.6)' : 'rgba(0,200,255,0.8)') : 'transparent' }} />
          </div>
        );
      })}
    </div>
  );
};

/** SCENE 05 — PLAN WITH CLARITY: the real planner, days gliding and events landing on the beat. */
export const S05Planner = () => {
  const { t, width, height, portrait, u } = useClock();
  const { layout: LAYOUT, ui } = useAssets();
  const copy = useCopy();
  const SCROLL = LAYOUT.plannerScroll;
  // timeline geometry recovered from the real layout: 09:30 standup sits at 9.5h·64px + 2px
  const TIMELINE_TOP = LAYOUT.planner['daily-standup'].y - (9.5 * 64 + 2);
  const yOfHour = (h: number) => HEADER_H + (TIMELINE_TOP + h * 64 - SCROLL);
  const pw = (portrait ? 540 : 470) * u;
  const ph = phoneHeight(pw);
  const bezel = pw * 0.035;
  const s = (pw - bezel * 2) / SCREEN_W;
  const cx = portrait ? width / 2 : width * 0.36;
  const cy = portrait ? height * 0.6 : height / 2;

  // camera: pull out of the screen (handoff from the dashboard) → orbit → dive into the "now" dot
  const pull = k(t, [0, 1.3], [0, 1], EASE.inOut);
  const face = k(t, [6.75, 7.25], [0, 1], EASE.inOut);
  const dive = k(t, [7.2, 8.0], [0, 1], EASE.in);
  const rotY = k(t, [0, 1.3, 6.7], [0, 17, 11], EASE.inOut) * (1 - face) * (portrait ? 0.6 : 1);
  const rotX = k(t, [0, 1.3, 6.7], [0, 7, 3], EASE.inOut) * (1 - face);
  const scaleIn = 1 + (1 - pull) * 2.6;
  // the now dot in screen space (phone facing the camera)
  const dotLX = 46 + 5;
  const dotLY = STATUS_H + yOfHour(NOW);
  const dotX = cx - pw / 2 + bezel + dotLX * s;
  const dotY = cy - ph / 2 + bezel + dotLY * s;
  const diveScale = 1 + dive * dive * 26;
  const shiftX = (width / 2 - dotX) * dive;
  const shiftY = (height / 2 - dotY) * dive;

  const nowDraw = k(t, [4.3, 5.1], [0, 1], EASE.out);
  const lift = (i: number) => k(t, [5.2 + i * 0.12, 5.6 + i * 0.12, 6.1 + i * 0.12], [0, 1, 0], EASE.inOut);

  const overlay = (
    <>
      {EVENTS.map((name, i) => {
        const b = LAYOUT.planner[name];
        const land = L(CUE.plannerEvents) + i * 0.5;
        const p = k(t, [land - 0.35, land + 0.25], [0, 1], EASE.out);
        const flash = k(t, [land + 0.1, land + 0.2, land + 0.9], [0, 1, 0]);
        const top = STATUS_H + HEADER_H + (b.y - SCROLL);
        const clip = Math.max(0, top + b.h - (STATUS_H + APP_H - 70));
        return (
          <Img
            key={name}
            src={ui(`planner-${name}`)}
            style={{
              position: 'absolute',
              left: b.x,
              top,
              width: b.w,
              height: b.h,
              transform: `translate3d(${(1 - p) * 60}px, ${(1 - p) * -40}px, ${(1 - p) * 420 + lift(i) * 70}px)`,
              opacity: k(p, [0, 0.35], [0, 1]),
              clipPath: clip ? `inset(0 0 ${clip}px 0)` : undefined,
              filter: `drop-shadow(0 0 ${18 * flash + 10 * lift(i)}px rgba(0,200,255,${0.6 * flash + 0.3 * lift(i)}))`,
            }}
          />
        );
      })}
      {/* ported "now" line */}
      <div style={{ position: 'absolute', left: 46, right: 0, top: STATUS_H + yOfHour(NOW), height: 0, transform: 'translateZ(2px)', opacity: k(t, [4.2, 4.4], [0, 1]) }}>
        <div style={{ position: 'absolute', left: 10, top: -1, height: 2, width: (SCREEN_W - 56) * nowDraw, background: 'linear-gradient(90deg,#00c8ff,#00c8ff 70%,rgba(0,200,255,0.1))', boxShadow: '0 0 12px rgba(0,200,255,0.9)' }} />
        <div style={{ position: 'absolute', left: 0, top: -5, width: 10, height: 10, borderRadius: 5, background: C.neon, boxShadow: `0 0 0 ${6 * ((t * 1.2) % 1)}px rgba(0,200,255,${0.6 * (1 - ((t * 1.2) % 1))}), 0 0 14px ${C.neon}` }} />
        <div style={{ position: 'absolute', left: 12, top: -21, padding: '1px 6px', borderRadius: 999, background: C.neon, color: '#021018', fontFamily: FONT, fontSize: 10, fontWeight: 600, scale: k(t, [4.6, 5.0], [0, 1], EASE.spring), transformOrigin: 'left center' }}>10:41</div>
      </div>
    </>
  );

  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <Glow x={cx} y={cy} size={1500 * u} color="rgba(0,110,255,0.3)" />
      <AbsoluteFill style={{ translate: `${shiftX}px ${shiftY}px` }}>
        <AbsoluteFill style={{ perspective: 2400 * u, perspectiveOrigin: `${(cx / width) * 100}% 50%`, transformOrigin: `${dotX}px ${dotY}px`, scale: diveScale }}>
          <div
            style={{
              position: 'absolute',
              left: cx - pw / 2,
              top: cy - ph / 2,
              width: pw,
              height: ph,
              transformStyle: 'preserve-3d',
              transformOrigin: `${(dotX - (cx - pw / 2))}px ${(dotY - (cy - ph / 2))}px`,
              transform: `scale(${scaleIn}) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            }}
          >
            <Phone width={pw} glare={k(t, [0, 8], [0.2, 0.9])} screenGlow={0.5} overlay={overlay}>
              <div style={{ position: 'absolute', left: 0, top: STATUS_H, width: SCREEN_W, height: APP_H, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, width: SCREEN_W, height: HEADER_H, overflow: 'hidden' }}>
                  <Img src={ui('planner-top-nostrip')} style={{ width: SCREEN_W }} />
                </div>
                <div style={{ position: 'absolute', left: 0, top: HEADER_H, width: SCREEN_W, height: APP_H - HEADER_H, overflow: 'hidden' }}>
                  <Img src={ui('planner-base')} style={{ width: SCREEN_W }} />
                </div>
              </div>
              <DateStrip t={t} locale={copy.locale} />
              <NavBar style={{ zIndex: 12 }} />
            </Phone>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: portrait ? 'flex-start' : 'center',
          alignItems: portrait ? 'center' : 'flex-start',
          paddingLeft: portrait ? 0 : width * 0.6,
          paddingTop: portrait ? height * 0.08 : 0,
          gap: 18 * u,
          opacity: 1 - face,
        }}
      >
        <Kinetic text={copy.planner[0]} at={L(CUE.plannerText1)} out={6.6} size={(portrait ? 112 : 128) * u} weight={500} align={portrait ? 'center' : 'left'} />
        <Kinetic text={copy.planner[1]} at={L(CUE.plannerText2)} out={6.65} size={(portrait ? 112 : 128) * u} weight={500} align={portrait ? 'center' : 'left'} gradient={`linear-gradient(100deg, ${C.ice}, ${C.neon} 60%, ${C.electric})`} />
      </AbsoluteFill>
      {/* the dive: everything but the light goes dark */}
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, rgba(6,8,13,0) ${4 + dive * 2}%, rgba(6,8,13,${dive}) ${10 + dive * 6}%)` }} />
    </AbsoluteFill>
  );
};
