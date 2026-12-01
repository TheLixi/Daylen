import { AbsoluteFill } from 'remotion';
import { CUE, EASE, k, SCENE, useClock } from '../lib/time';
import { C, FONT } from '../lib/theme';
import { LogoMark } from '../components/LogoMark';
import { useCopy } from '../lib/lang';

const T0 = SCENE.signature[0];
const L = (abs: number) => abs - T0;

/** SCENE 09 — THE SIGNATURE: daylen. / Make every day yours. / Designed and developed by LIXI DEVELOPMENT */
export const S09Signature = () => {
  const { t, portrait, u } = useClock();
  const copy = useCopy();
  const lixi = L(CUE.signatureLixi);
  const settle = k(t, [0, 1.1], [0, 1], EASE.inOut);
  const up = k(t, [lixi - 0.3, lixi + 0.7], [0, 1], EASE.inOut);
  const rule = k(t, [0.45, 1.4], [0, 1], EASE.out);
  const end = k(t, [3.35, 3.95], [0, 1], EASE.inOut);
  const lockupY = (-20 - up * (portrait ? 170 : 120)) * u;
  return (
    <AbsoluteFill style={{ background: C.black, opacity: 1 - end }}>
      <AbsoluteFill style={{ background: `radial-gradient(40% 35% at 50% ${45 - up * 6}%, rgba(0,90,210,0.16), transparent 70%)` }} />
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', translate: `0 ${lockupY}px` }}>
        <div style={{ display: 'flex', flexDirection: portrait ? 'column' : 'row', alignItems: 'center', gap: (portrait ? 22 : 34) * u, scale: 1 - settle * 0.12 }}>
          <LogoMark size={(portrait ? 170 : 150) * u} p={1} glow={0.8} />
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: (portrait ? 110 : 124) * u, letterSpacing: '-0.05em', color: C.white, lineHeight: 1 }}>
            daylen<span style={{ color: C.neon }}>.</span>
          </div>
        </div>
        <div style={{ marginTop: 34 * u, width: 520 * u * rule, height: 2 * u, borderRadius: 2, background: `linear-gradient(90deg, transparent, ${C.neon}, ${C.ice}, ${C.neon}, transparent)`, boxShadow: `0 0 ${18 * u}px ${C.neon}` }} />
        <div style={{ marginTop: 30 * u, fontFamily: FONT, fontWeight: 400, fontSize: (portrait ? 46 : 44) * u, letterSpacing: '-0.02em', color: 'rgba(245,249,255,0.82)', opacity: k(t, [0.75, 1.4], [0, 1]), filter: `blur(${(1 - k(t, [0.75, 1.5], [0, 1])) * 8}px)` }}>
          {copy.slogan}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: (portrait ? 330 : 150) * u, gap: 18 * u }}>
        <div style={{ fontFamily: FONT, fontSize: 22 * u, letterSpacing: '0.28em', textTransform: 'uppercase', color: C.muted, opacity: k(t, [lixi, lixi + 0.6], [0, 1]) }}>{copy.designedBy}</div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 600,
            fontSize: (portrait ? 54 : 58) * u,
            letterSpacing: `${0.5 - 0.14 * k(t, [lixi + 0.1, lixi + 1.3], [0, 1], EASE.out)}em`,
            paddingLeft: '0.36em',
            color: C.white,
            opacity: k(t, [lixi + 0.1, lixi + 0.8], [0, 1]),
            filter: `blur(${(1 - k(t, [lixi + 0.1, lixi + 0.9], [0, 1])) * 10}px)`,
            textShadow: `0 0 ${30 * u}px rgba(0,200,255,0.35)`,
          }}
        >
          LIXI DEVELOPMENT
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
