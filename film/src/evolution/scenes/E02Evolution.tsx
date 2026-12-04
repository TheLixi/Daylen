import { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Cam, Stage, Studio, type V3 } from '../three/Stage';
import { Backdrop, Dust, GlassMat, Glow } from '../three/Light';
import { dPoint, LX, LY, neonMaterial, RING_R, ringPoint, S } from '../three/Mark';
import { flatRRect } from '../three/Phone';
import { useTextures } from '../assets';
import { Resolve, Wordmark } from '../components/Type';
import { clamp01, CUE, EASE, FONT, k, lerp, springAt, useAbs } from '../lib';
import ui from '../ui-evo.json';

/**
 * 02 — THE EVOLUTION (3.7–13 s)
 * The Daylen mark exists as four sheets of glass — stem, D, sun, horizon — seen from the
 * side while real Daylen components gather in the depth behind. The sheets fuse into the
 * mark (DAYLEN · THE NEXT EVOLUTION). Then the D's arc unrolls into a full circle: the
 * 24-hour Orbit ring, a 3D twin of the real card's ring. The camera dives through it,
 * turns, and orbits it once while the day's plans lock on; it lands exactly on the real
 * card's framing for the match cut.
 */

// ---------- Orbit data from the real card (SVG captured from the app) ----------
const ARCS = (() => {
  const out: Array<{ a1: number; a2: number; color: string }> = [];
  const re = /<path d="M ([\d.]+) ([\d.]+) A 98 98 0 0 1 ([\d.]+) ([\d.]+)"[^>]*stroke="(#[0-9A-Fa-f]{6})"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(ui.orbitSvg))) {
    const ang = (x: number, y: number) => Math.atan2(-(y - 140), x - 140); // world angle (ccw from +x)
    out.push({ a1: ang(+m[1], +m[2]), a2: ang(+m[3], +m[4]), color: m[5] });
  }
  return out;
})();
const NOW_ANGLE = Math.PI / 2 - ((10 + 41 / 60) / 24) * Math.PI * 2;

// ---------- camera ----------
function camera(T: number): { pos: V3; target: V3; fov: number; roll: number } {
  const sph = (az: number, el: number, d: number): V3 => [d * Math.sin(az) * Math.cos(el), d * Math.sin(el), d * Math.cos(az) * Math.cos(el)];
  if (T < 7) {
    const p = EASE.inOut(clamp01((T - 3.7) / 3.3));
    return { pos: sph(lerp(1.12, 0, p), lerp(0.34, 0.02, p), lerp(24, 20, p)), target: [0, lerp(-0.4, 0, p), 0], fov: 30, roll: lerp(-0.05, 0, p) };
  }
  if (T < 8.5) return { pos: [0, 0.4 * 0.02 * 20, lerp(20, 18.6, EASE.out(clamp01((T - 7) / 1.5)))], target: [0, 0, 0], fov: 30, roll: 0 };
  if (T < 9.0) return { pos: [0, 0, lerp(18.6, 12.5, EASE.in(clamp01((T - 8.5) / 0.5)))], target: [0, 0, 0], fov: 30, roll: 0 };
  if (T < 10.45) {
    const p = (T - 9.0) / 1.45;
    const z = lerp(12.5, -0.7, EASE.in(p) * 0.85 + p * 0.15);
    return { pos: [Math.sin(p * 3) * 0.12, Math.sin(p * 2) * 0.08, z], target: [0, 0, z - 30], fov: lerp(30, 46, EASE.in(p)), roll: p * 0.08 };
  }
  if (T < 11.25) {
    const p = EASE.inOut(clamp01((T - 10.45) / 0.8));
    const z = lerp(-0.7, -6.6, EASE.out(clamp01((T - 10.45) / 0.8)));
    const yaw = Math.PI * p;
    const pos: V3 = [Math.sin(p * Math.PI) * 0.9, 0.25 * p * 6.6 * 0.22, z];
    return { pos, target: [pos[0] - Math.sin(yaw) * 10, pos[1], pos[2] - Math.cos(yaw) * 10], fov: lerp(46, 32, p), roll: 0.08 + Math.sin(p * Math.PI) * 0.16 };
  }
  const p = EASE.inOut(clamp01((T - 11.25) / 1.7));
  const phi = Math.PI + Math.PI * p;
  const r = lerp(6.6, 24, p);
  const el = lerp(0.22, 0, p);
  return { pos: [r * Math.sin(phi) * Math.cos(el), r * Math.sin(el), -r * Math.cos(phi + Math.PI) * Math.cos(el)], target: [0, 0, 0], fov: lerp(32, 30, p), roll: 0 };
}

// ---------- numerals (canvas sprites in the app's typeface) ----------
function useNumerals() {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  const [h] = useState(() => delayRender('orbit numerals'));
  useEffect(() => {
    document.fonts.load('500 44px Geist').then(() => {
      const list = ['00', '03', '06', '09', '12', '15', '18', '21'].map((n) => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 64;
        const g = c.getContext('2d')!;
        g.font = '500 44px Geist';
        g.fillStyle = '#8996AA';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(n, 64, 34);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      });
      setTex(list);
      continueRender(h);
    });
  }, [h]);
  return tex;
}

const tube = (pts: THREE.Vector3[], r: number, seg = 160) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, 18, false);

export const E02Evolution = () => {
  const { T, u } = useAbs('evolution');
  const tex = useTextures(['evo/orbit-card.png', 'evo/replay-card.png', 'evo/planner-now.png', 'evo/today-1041.png']);
  const numerals = useNumerals();
  const neon = useMemo(() => neonMaterial(2.4), []);
  const cardGeo = useMemo(() => ({ card: flatRRect(3.58, 7.7, 0.32), replay: flatRRect(3.58, 3.22, 0.32), screen: flatRRect(3.9, 8.44, 0.32) }), []);
  const neonSun = useMemo(() => neonMaterial(2.6), []);

  // morph D → ring (8.5 → 9.1), ring grows its dial (9.0 → 9.9)
  const m = EASE.inOut(clamp01((T - 8.55) / 0.6));
  const dial = clamp01((T - 9.0) / 0.9);
  const logoFade = k(T, [8.45, 8.85], [1, 0], EASE.in);

  // draw-in of the mark's strokes
  const draw = (at: number, dur = 0.9) => EASE.inOut(clamp01((T - at) / dur));
  const dDraw = Math.max(draw(4.35, 1.1), m > 0 ? 1 : 0);
  const dGeo = useMemo(() => {
    const n = 200;
    const pts = Array.from({ length: n }, (_, i) => {
      const uu = i / (n - 1);
      return dPoint(uu).lerp(ringPoint(uu), m);
    });
    const coreR = lerp(0.075, 0.045, m);
    const sleeveR = lerp(0.19, 0.113, m);
    const core = tube(pts, coreR, 260);
    const sleeve = tube(pts, sleeveR, 260);
    const cut = (g: THREE.TubeGeometry) => g.setDrawRange(0, Math.round(260 * dDraw) * 18 * 6);
    cut(core);
    cut(sleeve);
    return { core, sleeve };
  }, [m, dDraw]);
  const stemGeo = useMemo(() => {
    const g = tube([new THREE.Vector3(LX(12), LY(10.5), 0), new THREE.Vector3(LX(12), LY(53.5), 0)], 0.075, 40);
    g.setDrawRange(0, Math.round(40 * draw(4.15)) * 18 * 6);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.round(draw(4.15) * 60)]);
  const horGeo = useMemo(() => {
    const g = tube([new THREE.Vector3(LX(20), LY(43.5), 0), new THREE.Vector3(LX(44), LY(43.5), 0)], 0.045, 30);
    g.setDrawRange(0, Math.round(30 * draw(5.15, 0.6)) * 18 * 6);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.round(draw(5.15, 0.6) * 60)]);
  const sunGeo = useMemo(() => new THREE.CircleGeometry(9.5 * S, 64, 0, Math.PI), []);
  const sunRise = springAt(T - 4.9, 1.6, 0.55);

  // glass sheets: exploded → fused (spring lock on CUE.evoLock)
  const fuse = T < CUE.evoFuse ? 0 : springAt(T - CUE.evoFuse, 1.15, 0.58);
  const gap = lerp(1.55, 0.13, fuse);
  const layerZ = (i: number) => (i - 1.5) * gap;
  const flyIn = (i: number) => {
    const p = EASE.out(clamp01((T - 3.72 - i * 0.07) / 0.95));
    return { x: (1 - p) * (i % 2 ? 9 : -9), y: (1 - p) * (i < 2 ? 7 : -7), z: (1 - p) * 10, r: (1 - p) * (i % 2 ? 1.2 : -1.2), o: p };
  };
  const lock = T > CUE.evoLock ? Math.exp(-(T - CUE.evoLock) * 4) : 0;

  const cam = camera(T);
  const inO = k(T, [3.7, 4.0], [0, 1]);
  const uiO = k(T, [4.3, 5.6], [0, 1]) * k(T, [6.95, 7.45], [1, 0]);
  const uiP = EASE.out(clamp01((T - 4.0) / 3.4));

  // arcs locking onto the ring
  const arcState = ARCS.map((a, i) => {
    const at = CUE.arcs[Math.min(i, CUE.arcs.length - 1)];
    const s = T < at - 0.5 ? 0 : springAt(T - (at - 0.5), 1.7, 0.62);
    return { ...a, s, flash: T > at ? Math.exp(-(T - at) * 7) : 0, vis: T > at - 0.5 };
  });
  const nowOn = T > CUE.nowDot ? springAt(T - CUE.nowDot, 2.2, 0.5) : 0;
  const ringGlowPass = k(T, [10.2, 10.42, 10.8], [0, 1, 0]);

  return (
    <AbsoluteFill style={{ background: '#000', opacity: inO }}>
      <Stage tone bloom={0.95} threshold={0.95} vignette={0.62} bg="#020409">
        <Cam pos={cam.pos} target={cam.target} fov={cam.fov} roll={cam.roll} />
        <Studio intensity={0.75} />
        <ambientLight intensity={0.08} />
        <pointLight position={[0, -0.5, 2.5]} color="#5fdcff" intensity={18 + 50 * lock} distance={9} decay={2} />
        <Backdrop position={[0, 0, -40]} scale={[70, 120]} opacity={0.16} />
        <Dust time={T} count={360} box={[16, 22, 26]} center={[0, 0, -4]} opacity={0.4} size={0.04} seed={3} />

        {/* real Daylen components gathering in the depth */}
        {tex &&
          uiO > 0.001 &&
          ([
            ['evo/orbit-card.png', 'card', [-3.6, 1.0, -9.5], 0.32, 0],
            ['evo/replay-card.png', 'replay', [3.7, 2.9, -10.5], -0.34, 1],
            ['evo/planner-now.png', 'screen', [4.1, -3.0, -12.5], -0.3, 2],
            ['evo/today-1041.png', 'screen', [-4.4, -3.6, -13.5], 0.36, 3],
          ] as const).map(([src, geo, pos, ry, i]) => {
            const d = 1 - clamp01(uiP * 1.15 - i * 0.05);
            return (
              <mesh key={src} geometry={cardGeo[geo]} position={[pos[0] * (1 + d * 1.6), pos[1] * (1 + d * 1.2), pos[2] - d * 22]} rotation={[0, ry + d * 0.6, 0]}>
                <meshBasicMaterial map={tex[src]} transparent opacity={uiO * 0.62} toneMapped={false} color={new THREE.Color(0.8, 0.85, 0.95)} depthWrite={false} />
              </mesh>
            );
          })}

        {/* ---------------- the mark, as four sheets of glass ---------------- */}
        <group position={[0, 0.22 * logoFade * (1 - m), 0]}>
          {[0, 1, 2, 3].map((i) => {
            const fi = flyIn(i);
            const o = fi.o * logoFade;
            if (o <= 0.002) return null;
            return (
              <group key={i} position={[fi.x, fi.y, layerZ(i) + fi.z]} rotation={[0, fi.r, fi.r * 0.3]}>
                <RoundedBox args={[4.1, 4.1, 0.1]} radius={0.05} smoothness={4}>
                  <GlassMat thickness={0.28} roughness={0.06} dispersion={5} env={0.9 + lock * 2} opacity={o} />
                </RoundedBox>
                <group position={[0, 0, 0.1]}>
                  {i === 0 && <mesh geometry={stemGeo} material={neon} />}
                  {i === 2 && (
                    <group position={[LX(32), LY(39) - (1 - Math.min(1, sunRise)) * 9.5 * S, 0]}>
                      <mesh geometry={sunGeo} material={neonSun} />
                      <Glow position={[0, 0.3, 0.05]} size={1.5} opacity={0.35 * Math.min(1, sunRise) * o} hdr={1.3} depthTest={false} />
                    </group>
                  )}
                  {i === 3 && <mesh geometry={horGeo} material={neon} />}
                </group>
              </group>
            );
          })}
        </group>

        {/* the D (layer 1) — becomes the Orbit ring */}
        {(() => {
          const fi = flyIn(1);
          const z = (layerZ(1) + fi.z + 0.1) * (1 - m);
          return (
            <group position={[fi.x * (1 - m), fi.y * (1 - m), z]} rotation={[0, fi.r * (1 - m), fi.r * 0.3 * (1 - m)]}>
              <mesh geometry={dGeo.core} material={neon} />
              {m > 0.02 && (
                <mesh geometry={dGeo.sleeve}>
                  <GlassMat thickness={0.18} roughness={0.03} dispersion={6} env={1.6} attenuation="#2f6fd6" />
                </mesh>
              )}
            </group>
          );
        })()}

        {/* ---------------- Orbit dial ---------------- */}
        {dial > 0 && (
          <group>
            {/* hour ticks (48, majors every 3 h) */}
            {Array.from({ length: 48 }, (_, i) => {
              const vis = clamp01(dial * 48 - i);
              if (vis <= 0) return null;
              const a = Math.PI / 2 - (i / 48) * Math.PI * 2;
              const major = i % 6 === 0;
              const len = (major ? 6 : 3) * (RING_R / 98);
              const r0 = 112 * (RING_R / 98) + len / 2;
              return (
                <mesh key={i} position={[Math.cos(a) * r0, Math.sin(a) * r0, 0]} rotation={[0, 0, a]} scale={[len, 0.016, 0.016 * vis]}>
                  <boxGeometry />
                  <meshBasicMaterial color={major ? new THREE.Color(0.9, 1.0, 1.1) : new THREE.Color(0.45, 0.52, 0.62)} toneMapped={false} transparent opacity={vis} />
                </mesh>
              );
            })}
            {numerals?.map((t, i) => {
              const a = Math.PI / 2 - (i / 8) * Math.PI * 2;
              const r = 130 * (RING_R / 98);
              const o = clamp01(dial * 8 - i) * k(T, [9.3, 9.5, 11.0, 11.4], [1, 0, 0, 1]); // clear the headline while the camera dives
              return (
                <sprite key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} scale={[0.36, 0.18, 1]}>
                  <spriteMaterial map={t} transparent opacity={o} toneMapped={false} depthWrite={false} />
                </sprite>
              );
            })}
            {/* inner guide circle */}
            <mesh scale={[1, 1, 1]}>
              <torusGeometry args={[77 * (RING_R / 98), 0.006, 6, 160, Math.PI * 2 * dial]} />
              <meshBasicMaterial color={new THREE.Color(0.2, 0.27, 0.36)} toneMapped={false} />
            </mesh>
            {/* the day's plans, locking onto the ring on the beat */}
            {arcState.map((a, i) => {
              if (!a.vis) return null;
              let span = a.a1 - a.a2;
              if (span < 0) span += Math.PI * 2;
              const s = a.s;
              const rr = RING_R * lerp(2.6, 1, s);
              const z = lerp(5, 0.02, s);
              const twist = (1 - s) * (i % 2 ? 1.6 : -1.6);
              const col = new THREE.Color(a.color).multiplyScalar(1.6 + a.flash * 3);
              const mid = a.a2 + span / 2;
              return (
                <group key={i}>
                  <mesh position={[0, 0, z]} rotation={[twist * 0.4, twist * 0.3, a.a2]} scale={[rr / RING_R, rr / RING_R, 1]}>
                    <torusGeometry args={[RING_R, 0.07, 10, 64, span]} />
                    <meshBasicMaterial color={col} toneMapped={false} transparent opacity={Math.min(1, s * 1.5)} />
                  </mesh>
                  {a.flash > 0.01 && <Glow position={[Math.cos(mid) * RING_R, Math.sin(mid) * RING_R, 0.1]} size={1.4} opacity={a.flash} hdr={2} color={a.color} />}
                </group>
              );
            })}
            {nowOn > 0 && (
              <group position={[Math.cos(NOW_ANGLE) * RING_R, Math.sin(NOW_ANGLE) * RING_R, 0.05]} scale={Math.max(0.001, nowOn)}>
                <mesh>
                  <sphereGeometry args={[0.075, 24, 16]} />
                  <meshBasicMaterial color={new THREE.Color(0.2, 2.2, 3)} toneMapped={false} />
                </mesh>
                <Glow position={[0, 0, 0]} size={0.9} opacity={0.8} hdr={1.6} />
              </group>
            )}
          </group>
        )}
        {ringGlowPass > 0 && <Glow position={[0, 0, -0.5]} size={6} opacity={ringGlowPass * 0.5} hdr={1.4} />}
      </Stage>

      {/* ---------------- typography ---------------- */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 300 * u }}>
        <Resolve text={'Tanıdığın Daylen.'} T={T} at={CUE.evoText1} out={6.55} size={88 * u} weight={500} />
        <div style={{ height: 14 * u }} />
        <Resolve text={'Yeniden düşünüldü.'} T={T} at={CUE.evoText2} out={6.6} size={88 * u} weight={500} color="#BFEFFF" />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1405 * u, gap: 40 * u }}>
        <Wordmark text="DAYLEN" T={T} at={CUE.evoTitle} out={8.4} size={150 * u} tracking={0.2} />
        <div style={{ fontFamily: FONT, fontSize: 40 * u, fontWeight: 500, color: '#8EEBFF', letterSpacing: `${lerp(0.9, 0.46, k(T, [7.45, 8.3], [0, 1]))}em`, marginRight: '-0.46em', opacity: k(T, [7.45, 7.9], [0, 1]) * k(T, [8.35, 8.6], [1, 0]), filter: `blur(${k(T, [7.45, 7.9], [6, 0]) + k(T, [8.35, 8.6], [0, 6])}px)` }}>THE NEXT EVOLUTION</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 250 * u }}>
        <Resolve text="24 saat." T={T} at={CUE.orbitText1} out={12.45} size={112 * u} weight={600} />
        <div style={{ height: 6 * u }} />
        <Resolve text="Tek bir bakış." T={T} at={CUE.orbitText2} out={12.5} size={84 * u} weight={400} color="#BFEFFF" />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
