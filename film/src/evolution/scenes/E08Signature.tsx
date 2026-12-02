import { AbsoluteFill } from 'remotion';
import { LogoMark } from '../../components/LogoMark';
import { Resolve, Wordmark } from '../components/Type';
import { C, CUE, EASE, FONT, k, lerp, useAbs } from '../lib';

/**
 * 08 — THE SIGNATURE (42–45 s)
 * Black. The original Daylen mark builds itself, the wordmark resolves, then the line
 * "Her gün, senin." Lixi Development signs the film as a brand in its own right, not a
 * watermark, and the address holds to the last frame.
 */
export const E08Signature = () => {
  const { T, u } = useAbs('signature');
  const build = k(T, [CUE.signature, CUE.signature + 0.75], [0, 1], EASE.out);
  const halo = k(T, [CUE.signature, CUE.signature + 0.3, CUE.signature + 1.4], [0, 1, 0.45], EASE.out);
  const lift = k(T, [CUE.signature, CUE.signature + 0.9], [40, 0], EASE.out);
  const scale = lerp(0.92, 1, k(T, [CUE.signature, CUE.signature + 3], [0, 1], EASE.out));
  const rule = k(T, [CUE.sigLixi - 0.15, CUE.sigLixi + 0.5], [0, 1], EASE.inOut);
  const by = k(T, [CUE.sigLixi - 0.1, CUE.sigLixi + 0.35], [0, 1]);
  const url = k(T, [CUE.sigUrl, CUE.sigUrl + 0.45], [0, 1], EASE.out);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ background: `radial-gradient(42% 24% at 50% 31%, rgba(0,140,255,${0.2 * halo}), rgba(0,0,0,0) 100%)` }} />
      <AbsoluteFill style={{ alignItems: 'center', transform: `scale(${scale})` }}>
        <div style={{ position: 'absolute', top: 360 * u, transform: `translateY(${lift * u}px)` }}>
          <LogoMark size={300 * u} p={build} glow={0.6 + halo * 0.6} />
        </div>
        <div style={{ position: 'absolute', top: 760 * u }}>
          <Wordmark text="DAYLEN" T={T} at={CUE.sigWord} size={132 * u} tracking={0.24} sweepAt={CUE.sigWord + 0.5} />
        </div>
        <div style={{ position: 'absolute', top: 935 * u }}>
          <Resolve text="Her gün, senin." T={T} at={CUE.sigSlogan} size={64 * u} weight={400} color="#CFE9FF" />
        </div>
        {/* Lixi Development — the studio's signature */}
        <div style={{ position: 'absolute', top: 1265 * u, width: 1080 * u, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ width: 520 * u * rule, height: 2 * u, background: `linear-gradient(90deg, rgba(0,200,255,0), ${C.neon}, rgba(0,200,255,0))`, boxShadow: `0 0 ${14 * u}px ${C.neon}` }} />
          <div style={{ marginTop: 44 * u, fontFamily: FONT, fontSize: 26 * u, fontWeight: 500, letterSpacing: '0.42em', marginRight: '-0.42em', color: 'rgba(200,220,240,0.75)', opacity: by, whiteSpace: 'nowrap' }}>DESIGNED &amp; DEVELOPED BY</div>
          <div style={{ marginTop: 26 * u }}>
            <Wordmark text="LIXI DEVELOPMENT" T={T} at={CUE.sigLixi} size={74 * u} tracking={0.16} sweepAt={CUE.sigLixi + 0.45} />
          </div>
        </div>
        <div style={{ position: 'absolute', top: 1660 * u, opacity: url, transform: `translateY(${(1 - url) * 16 * u}px)`, fontFamily: FONT, fontSize: 38 * u, fontWeight: 500, letterSpacing: '0.06em', color: C.ice }}>daylen.pages.dev</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
