import { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { Cam, Stage, Studio, type V3 } from '../three/Stage';
import { Backdrop, Dust, GlassMat, Glow } from '../three/Light';
import { Phone } from '../three/Phone';
import { neonMaterial } from '../three/Mark';
import { useTextures } from '../assets';
import { Resolve } from '../components/Type';
import { clamp01, CUE, EASE, k, lerp, useAbs } from '../lib';

/**
 * 07 — THE MASTERPIECE (37–42 s)
 * The drop. Three devices carrying the three stories (Open Windows, Orbit, Replay) stand
 * among giant blue glass sculptures: a ring that echoes Orbit, and tall prisms. The camera
 * starts behind the hardware, threads the gap between two phones, and cranes out to the
 * hero composition where the line lands: "Daha Daylen."
 */
const SCR = ['evo/planner-saved.png', 'evo/today-orbit.png', 'evo/insights-replay.png'];
type Pose = { p: V3; r: V3 };
const PH: Pose[] = [
  { p: [-3.0, -0.6, -3.5], r: [0, 0.5, 0.02] },
  { p: [0, 0.05, 0], r: [0, 0, 0] },
  { p: [3.0, -0.6, -3.5], r: [0, -0.5, -0.02] },
];

// camera keyframes: [time, pos, target, fov]
// low between the planner phone and the Orbit phone, on the screens → swing right → crane out to the hero
const KEYS: Array<[number, V3, V3, number]> = [
  [37.0, [-2.3, -0.7, 2.3], [0.3, 0.6, -0.3], 40],
  [38.3, [-1.5, 0.5, 5.2], [0.2, 0.9, -0.5], 36],
  [39.4, [1.5, 1.2, 10.5], [0, 1.2, -1], 33],
  [40.6, [0.2, 1.7, 22.0], [0, 1.7, -1], 31],
  [42.0, [0, 1.75, 25.5], [0, 1.75, -1], 30],
];
// Catmull-Rom through the keys for one continuous move (no stops between beats)
const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal');

function camAt(T: number) {
  // piecewise time → curve parameter, eased per segment; a speed ramp at the drop
  const n = KEYS.length - 1;
  let i = 0;
  while (i < n - 1 && T >= KEYS[i + 1][0]) i++;
  const [t0] = KEYS[i];
  const [t1] = KEYS[i + 1];
  let s = clamp01((T - t0) / (t1 - t0));
  s = i === 0 ? EASE.out(s) : i === n - 1 ? EASE.out(s) : s;
  const u = (i + s) / n;
  const p = posCurve.getPoint(u);
  const t = tgtCurve.getPoint(u);
  const fov = lerp(KEYS[i][3], KEYS[i + 1][3], s);
  return { pos: [p.x, p.y, p.z] as V3, target: [t.x, t.y, t.z] as V3, fov };
}

export const E07Masterpiece = () => {
  const { T, u } = useAbs('masterpiece');
  const tex = useTextures(SCR);
  const neon = useMemo(() => neonMaterial(2.4), []);
  const torus = useMemo(() => new THREE.TorusGeometry(4.6, 0.3, 48, 220), []);
  const core = useMemo(() => new THREE.TorusGeometry(4.6, 0.035, 12, 220), []);
  const cam = camAt(T);
  const flash = Math.exp(-Math.max(0, T - 37) * 5.5);
  const out = k(T, [41.7, 42.0], [0, 1], EASE.in);
  const fan = EASE.inOut(clamp01((T - 39.4) / 1.4));
  const spin = (T - 37) * 0.05;

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Stage bloom={0.95} threshold={1.0} vignette={0.6} tone>
        <Cam pos={cam.pos} target={cam.target} fov={cam.fov} />
        <Studio intensity={1.15} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 6, 8]} intensity={1.2} color="#e8f8ff" />
        <pointLight position={[0, 2, -6]} color="#00c8ff" intensity={30 + 120 * flash} distance={16} decay={2} />
        <Backdrop position={[0, 1, -26]} scale={[70, 40]} opacity={0.42} />
        <Backdrop position={[0, 1, 26]} scale={[70, 40]} opacity={0.3} />
        <Dust time={T} count={520} box={[16, 12, 26]} center={[0, 0.5, -2]} opacity={0.42} size={0.03} seed={37} />

        {/* the ring sculpture: Orbit's halo, glass with a neon core */}
        <group position={[0, 2.0, -9]} rotation={[0.08, spin * 0.6, 0]}>
          <mesh geometry={core} material={neon} />
          <mesh geometry={torus}>
            <GlassMat thickness={1.2} env={1.6} roughness={0.03} />
          </mesh>
        </group>
        {/* prisms */}
        {(
          [
            [[-4.6, -1.0, -10.5], [0.1, 0.6, 0.14], [1.0, 13, 1.0]],
            [[4.8, 0.6, -11.5], [-0.12, -0.5, -0.12], [1.1, 14, 1.1]],
            [[4.0, -4.4, -2.0], [0.3, 0.4, 1.0], [0.5, 6, 0.5]],
            [[-4.3, 4.7, -6.0], [0.2, 0.2, -0.9], [0.5, 7, 0.5]],
          ] as Array<[V3, V3, V3]>
        ).map(([p, r, s], i) => (
          <group key={i} position={p} rotation={[r[0], r[1] + spin * (i % 2 ? -1 : 1), r[2]]}>
            <mesh scale={[0.06, s[1] * 0.96, 0.06]} material={neon}>
              <boxGeometry />
            </mesh>
            <mesh scale={s}>
              <cylinderGeometry args={[0.5, 0.5, 1, 6, 1]} />
              <GlassMat thickness={0.9} env={1.5} roughness={0.04} />
            </mesh>
          </group>
        ))}

        {/* the devices */}
        {tex &&
          PH.map((ph, i) => {
            const rot: V3 = [ph.r[0] + Math.sin(T * 0.8 + i) * 0.012, ph.r[1] * lerp(1, 0.8, fan), ph.r[2]];
            const pos: V3 = [ph.p[0], ph.p[1] + Math.sin(T * 0.9 + i * 2) * 0.05, ph.p[2]];
            return (
              <Phone
                key={i}
                map={tex[SCR[i]]}
                position={pos}
                rotation={rot}
                finish={i === 1 ? 'graphite' : 'silver'}
                glare={k(T, [39.6 + i * 0.12, 40.8 + i * 0.12], [-0.6, 1.6])}
                glareStrength={0.06}
                sheen={0.008}
              />
            );
          })}
        <Glow position={[0, -4.8, -0.6]} size={10} opacity={0.3} hdr={1.1} />
      </Stage>

      {/* readability: a soft scrim behind the lines */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.45) 18%, rgba(0,0,0,0) 30%)', opacity: k(T, [37.8, 38.2], [0, 1]) }} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 140 * u }}>
        <Resolve text="Daha akıcı." T={T} at={CUE.mpText[0]} out={41.6} size={84 * u} weight={500} color="#DCEBFA" />
        <div style={{ height: 6 * u }} />
        <Resolve text="Daha kişisel." T={T} at={CUE.mpText[1]} out={41.65} size={84 * u} weight={500} color="#DCEBFA" />
        <div style={{ height: 6 * u }} />
        <Resolve text="Daha Daylen." T={T} at={CUE.mpText[2]} out={41.7} size={104 * u} weight={700} color="#FFFFFF" tint="#00C8FF" />
      </AbsoluteFill>
      {/* the drop's flash, inherited from Replay's dive */}
      <AbsoluteFill style={{ background: `radial-gradient(70% 45% at 50% 50%, rgba(215,248,255,${flash}), rgba(0,200,255,${flash * 0.5}) 50%, rgba(0,0,0,0) 100%)` }} />
      <AbsoluteFill style={{ background: '#000', opacity: out }} />
    </AbsoluteFill>
  );
};
