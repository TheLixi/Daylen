import { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Cam, Stage, Studio } from '../three/Stage';
import { Backdrop, Dust, GlassMat, Glow, Thread } from '../three/Light';
import { Resolve, Wordmark } from '../components/Type';
import { C, CUE, EASE, FONT, k, lerp, rand, useAbs } from '../lib';

/**
 * 01 — THE AWAKENING (0–4 s)
 * Darkness. A single thread of blue light is born and races through a corridor of glass;
 * the camera chases it and passes *through* a crystal pane. On the other side the light
 * signs the maker's name. Silence. Impact: "Her şey değişiyor." — the glass bursts.
 */

// path of the light thread (s: 0 → 1)
const threadPoint = (s: number) => new THREE.Vector3(Math.sin(s * 7.2) * 1.5, Math.sin(s * 5.1 + 1.2) * 0.75, 4 - 44 * s);
const PANE_Z = -25;
const camZ = (T: number) =>
  T < 1.32 ? lerp(9, -26.6, EASE.in(Math.min(1, Math.max(0, (T - 0.15) / 1.17))) * 0.92 + Math.max(0, (T - 0.15) / 1.17) * 0.08) : lerp(-26.6, -31.2, EASE.out(Math.min(1, (T - 1.32) / 1.6)));

const SHARDS = Array.from({ length: 16 }, (_, i) => {
  const s = 0.05 + i * 0.038;
  const p = threadPoint(s);
  const side = i % 2 ? 1 : -1;
  return {
    pos: [p.x + side * (0.9 + rand(i, 3) * 1.6), p.y + (rand(i, 4) - 0.5) * 2.6, p.z] as [number, number, number],
    rot: [(rand(i, 5) - 0.5) * 0.5, side * (0.35 + rand(i, 6) * 0.5), (rand(i, 7) - 0.5) * 0.7] as [number, number, number],
    size: [0.28 + rand(i, 8) * 0.45, 2.4 + rand(i, 9) * 3.2, 0.06] as [number, number, number],
  };
});

const BURST = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2 + rand(i, 11) * 0.4;
  // fragments are thin glass blades thrown out of the centre
  const el = (rand(i, 12) - 0.5) * 1.6;
  return {
    dir: new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) * 1.6 + Math.sin(a) * 0.5, 0.35 + rand(i, 13) * 0.9).normalize(),
    speed: 4 + rand(i, 14) * 6,
    spin: [(rand(i, 15) - 0.5) * 6, (rand(i, 16) - 0.5) * 6, (rand(i, 17) - 0.5) * 4] as [number, number, number],
    size: [0.15 + rand(i, 18) * 0.5, 0.35 + rand(i, 19) * 1.0, 0.04] as [number, number, number],
  };
});

export const E01Awakening = () => {
  const { T, u } = useAbs('awakening');
  const curve = useMemo(() => new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => threadPoint(i / 59)), false, 'centripetal'), []);

  // thread: born at CUE.thread, accelerates ahead of the camera
  const born = k(T, [CUE.thread, CUE.thread + 0.25], [0, 1]);
  const head = T < CUE.thread ? 0 : lerp(0.02, 0.92, EASE.in(Math.min(1, (T - CUE.thread) / 1.35)) * 0.85 + Math.min(1, (T - CUE.thread) / 1.35) * 0.15);
  const threadI = 5.5 * born * k(T, [1.3, 1.6], [1, 0]);
  const headPt = curve.getPoint(Math.min(1, head));

  const cz = camZ(T);
  const sCam = (4 - cz) / 44;
  const cp = threadPoint(Math.max(0, Math.min(1, sCam)));
  const follow = k(T, [0.2, 1.2], [0, 1], EASE.inOut) * k(T, [1.2, 1.6], [1, 0.15]);
  const camPos: [number, number, number] = [cp.x * follow * 0.55, cp.y * follow * 0.5 + 0.1, cz];
  const look: [number, number, number] = [lerp(0, headPt.x, follow * 0.6), lerp(0, headPt.y, follow * 0.6), cz - 12];
  const roll = Math.sin(T * 2.1) * 0.06 * follow;
  const fov = 38 + 10 * k(T, [0.8, 1.3, 1.6], [0, 1, 0], EASE.inOut); // speed ramp: FOV breathes at the pass-through

  // impact burst (3.0 → 4.0)
  const bt = T - CUE.impact;
  const burstOn = bt >= 0;

  // DOM timings
  const passFlash = k(T, [CUE.passThrough - 0.06, CUE.passThrough + 0.02, CUE.passThrough + 0.35], [0, 1, 0], EASE.out);
  const black = T >= CUE.silence && T < CUE.impact ? 1 : 0;
  const impactFlash = burstOn ? k(bt, [0, 0.03, 0.55], [0, 1, 0], EASE.out) : 0;
  const streak = burstOn ? k(bt, [0, 0.5], [0, 1], EASE.out) : 0;
  const out = k(T, [3.72, 4.0], [1, 0], EASE.in);

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ opacity: out }}>
        <Stage tone bloom={1.05} threshold={0.9} vignette={0.7} bg="#010204">
          <Cam pos={camPos} target={look} fov={fov} roll={roll} />
          <Studio intensity={0.28} />
          <ambientLight intensity={0.05} />
          {/* light carried by the thread: lights the glass as it passes */}
          <pointLight position={headPt} color="#38d4ff" intensity={60 * born * (burstOn ? 0 : 1)} distance={9} decay={2} />
          {!burstOn && (
            <>
              <Thread curve={curve} head={head} length={0.22} radius={0.022} intensity={threadI} />
              <Glow position={headPt} size={1.6} opacity={born * k(T, [1.3, 1.6], [1, 0])} hdr={2.2} />
              {SHARDS.map((s, i) => (
                <RoundedBox key={i} args={s.size} radius={0.03} smoothness={3} position={s.pos} rotation={s.rot}>
                  <GlassMat thickness={0.35} roughness={0.07} dispersion={5} env={1.1} />
                </RoundedBox>
              ))}
              {/* the crystal pane the camera passes through */}
              <RoundedBox args={[16, 26, 0.32]} radius={0.12} smoothness={4} position={[0.3, 0, PANE_Z]} rotation={[0.04, -0.05, 0.02]}>
                <GlassMat thickness={1.1} roughness={0.02} dispersion={7} env={0.3} />
              </RoundedBox>
              {/* the light's destination: a soft dawn behind the signature */}
              <Glow position={[0, -0.2, -46]} size={13} opacity={k(T, [1.2, 2.2], [0, 0.22]) * k(T, [2.5, 2.8], [1, 0.4])} hdr={0.7} color="#2f6fe0" />
            </>
          )}
          {burstOn &&
            BURST.map((b, i) => {
              const d = b.speed * (1 - Math.exp(-bt * 2.4)) / 2.4 + bt * 0.6;
              const p = b.dir.clone().multiplyScalar(d).add(new THREE.Vector3(0, 0, -45));
              return (
                <RoundedBox key={i} args={b.size} radius={0.02} smoothness={2} position={p} rotation={[b.spin[0] * bt, b.spin[1] * bt, b.spin[2] * bt]}>
                  <GlassMat thickness={0.2} dispersion={6} env={3} />
                </RoundedBox>
              );
            })}
          {burstOn && <pointLight position={[0, 0, -43]} color="#7fe6ff" intensity={220 * Math.exp(-bt * 1.6) + 40} distance={22} decay={2} />}
          {burstOn && <Glow position={[0, 0, -46]} size={6} opacity={Math.exp(-bt * 3.5)} hdr={2.5} />}
          <Backdrop position={[0, 0, burstOn ? -95 : -70]} scale={[110, 190]} opacity={burstOn ? 0.5 : 0.3} color={burstOn ? 1.3 : 1} />
          <Dust time={T} count={420} box={[12, 14, 46]} center={[0, 0, -18]} opacity={0.45 * born} size={0.045} />
        </Stage>
      </AbsoluteFill>

      {/* pass-through flash: the crystal surface */}
      <AbsoluteFill style={{ background: `radial-gradient(70% 45% at 50% 50%, rgba(220,250,255,${0.55 * passFlash}), rgba(0,150,255,${0.25 * passFlash}) 50%, transparent 80%)`, mixBlendMode: 'screen' }} />

      {/* LIXI DEVELOPMENT — SUNAR */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 34 * u, opacity: T < CUE.silence ? 1 : 0 }}>
        <Wordmark text="LIXI DEVELOPMENT" T={T} at={CUE.lixi} size={74 * u} tracking={0.16} sweepAt={CUE.lixi + 0.5} />
        <div style={{ width: 640 * u * k(T, [CUE.lixi + 0.1, CUE.lixi + 0.8], [0, 1], EASE.out), height: 2 * u, background: 'linear-gradient(90deg, rgba(0,200,255,0), #8EF0FF 50%, rgba(0,200,255,0))', boxShadow: `0 0 ${18 * u}px ${C.neon}` }} />
        <div style={{ fontFamily: FONT, fontSize: 46 * u, fontWeight: 500, letterSpacing: `${lerp(1.1, 0.62, k(T, [CUE.presents, CUE.presents + 0.8], [0, 1]))}em`, marginRight: '-0.62em', color: C.ice, opacity: k(T, [CUE.presents, CUE.presents + 0.45], [0, 0.9]), filter: `blur(${k(T, [CUE.presents, CUE.presents + 0.45], [8, 0])}px)` }}>SUNAR</div>
      </AbsoluteFill>

      {/* controlled silence */}
      <AbsoluteFill style={{ background: '#000', opacity: black }} />

      {/* IMPACT — anamorphic flare + line */}
      {burstOn && (
        <>
          <AbsoluteFill style={{ background: `radial-gradient(60% 22% at 50% 50%, rgba(210,248,255,${0.55 * impactFlash}), rgba(0,140,255,${0.2 * impactFlash}) 55%, transparent 80%)`, mixBlendMode: 'screen' }} />
          <div style={{ position: 'absolute', left: '50%', top: '50%', width: 1080 * u * 1.4 * streak, height: 3 * u, transform: 'translate(-50%,-50%)', opacity: (1 - streak * 0.7) * out, background: 'linear-gradient(90deg, rgba(0,200,255,0), #EFFFFF 50%, rgba(0,200,255,0))', boxShadow: `0 0 ${30 * u}px ${C.neon}` }} />
          <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
            <Resolve text="Her şey değişiyor." T={T} at={CUE.impact + 0.02} size={104 * u} weight={500} stagger={0.022} dur={0.42} />
          </AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
};
