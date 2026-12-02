import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Label } from '../components/Type';
import { clamp01, CUE, EASE, k, lerp, useAbs } from '../lib';

/**
 * 03b — ORBIT, the real thing (13–17 s)
 * Match cut: the 3D ring hands over to the real Orbit card at exactly the same size and
 * position (ring radius 98 pt × 2.6 = 255 px, centred in frame). The card materialises
 * around the ring, the day's plans land row by row, then the card settles back so the
 * next scene can take over.
 */
const S = 2.6; // card points → pixels at 1080 wide
const CARD_W = 358;
const CARD_H = 770;
const RING_C = { x: 179, y: 206 }; // ring centre inside the card (from the captured layout)
const ROWS = [367, 430, 493, 556, 619]; // row tops (pt), each 48 pt tall
const VIS_H = 686; // the card is shown down to its fifth plan

export const E03OrbitUi = () => {
  const { T, u } = useAbs('orbitUi');
  const s = S * u;
  const src = staticFile('evo/orbit-card.png');
  // the card materialises from the ring outwards
  const reveal = k(T, [13.0, 13.7], [262, 2200], EASE.inOut);
  // after the rows land, glide up so the plans sit in the middle of the frame
  const lift = k(T, [14.35, 15.3], [0, 1], EASE.inOut);
  const exit = k(T, [16.15, 16.68], [0, 1], EASE.in);
  const left = 540 * u - RING_C.x * s;
  const top = 960 * u - RING_C.y * s - lift * 360 * u - exit * 120 * u;
  const tiltX = lift * 7 - exit * 14;
  const tiltY = Math.sin((T - 13) * 0.9) * 3 * lift;
  const scale = lerp(1, 0.84, lift) - exit * 0.3;
  const fadeIn = k(T, [13.0, 13.1], [0, 1]);
  const sweep = k(T, [14.9, 15.8], [-40, 140], EASE.inOut);
  const piece = (y0: number, y1: number, i: number) => {
    const at = CUE.orbitRows + i * 0.125;
    const p = EASE.out(clamp01((T - at) / 0.45));
    return (
      <div
        key={y0}
        style={{
          position: 'absolute',
          left: 0,
          top: y0 * s,
          width: CARD_W * s,
          height: (y1 - y0) * s,
          backgroundImage: `url(${src})`,
          backgroundSize: `${CARD_W * s}px ${CARD_H * s}px`,
          backgroundPosition: `0px ${-y0 * s}px`,
          opacity: p,
          transform: `translateY(${(1 - p) * 60 * u}px) scale(${lerp(0.96, 1, p)})`,
          filter: `blur(${(1 - p) * 6}px)`,
        }}
      />
    );
  };
  return (
    <AbsoluteFill style={{ opacity: fadeIn * (1 - exit) }}>
      <AbsoluteFill style={{ background: 'radial-gradient(80% 50% at 50% 45%, #0b1a33 0%, #05070c 70%)', opacity: k(T, [13.0, 13.8], [0, 1]) }} />
      <AbsoluteFill style={{ perspective: 2400 * u }}>
        <div
          style={{
            position: 'absolute',
            left,
            top,
            width: CARD_W * s,
            height: VIS_H * s,
            transformOrigin: `${RING_C.x * s}px ${RING_C.y * s}px`,
            transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(${scale})`,
            clipPath: `circle(${reveal * u}px at ${RING_C.x * s}px ${RING_C.y * s}px)`,
            filter: 'drop-shadow(0 40px 80px rgba(0,0,0,0.6))',
          }}
        >
          {/* header + ring (the part that matches the 3D ring) */}
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${(VIS_H - 362) * s}px 0)` }}>
            <Img src={src} style={{ width: CARD_W * s, height: CARD_H * s }} />
          </div>
          {/* card body behind the rows */}
          <div style={{ position: 'absolute', left: 0, top: 362 * s, width: CARD_W * s, height: (VIS_H - 362) * s, borderRadius: `0 0 ${20 * s}px ${20 * s}px`, background: 'linear-gradient(180deg, rgba(17,23,34,0.96), rgba(17,23,34,0.98))', borderLeft: '1px solid rgba(32,44,61,0.9)', borderRight: '1px solid rgba(32,44,61,0.9)', borderBottom: '1px solid rgba(32,44,61,0.9)' }} />
          {ROWS.map((y, i) => piece(y - 1, y + 49, i))}
          {/* one light sweep across the card, clipped to it */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 20 * s, overflow: 'hidden', pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(115deg, rgba(255,255,255,0) ${sweep - 10}%, rgba(190,240,255,0.10) ${sweep}%, rgba(255,255,255,0) ${sweep + 10}%)` }} />
          </div>
        </div>
      </AbsoluteFill>
      {/* the hand-over flash */}
      <AbsoluteFill style={{ background: `radial-gradient(30% 18% at 50% 50%, rgba(190,245,255,${0.5 * k(T, [13.0, 13.04, 13.4], [0, 1, 0])}), transparent 70%)`, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 105 * u }}>
        <Label text="DAYLEN ORBIT" T={T} at={CUE.orbitLabel} out={16.05} size={52 * u} sub="Günün tamamı, tek bir halkada." />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
