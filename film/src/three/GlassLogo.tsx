import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Daylen's glass "time coil" and its morph into the Daylen mark.
 * Everything is a pure function of the props (driven by useCurrentFrame upstream),
 * so renders are deterministic — no useFrame, no internal clocks.
 */

const N = 240;
const S = 0.1; // logo SVG unit -> world
// logo SVG (64×64): stem x=12, D from (20,10.5) → arc → (20,53.5), sun at (32,39) r 9.5, horizon y 43.5
const LX = (x: number) => (x - 33) * S;
const LY = (y: number) => -(y - 32) * S;

function coilPoint(u: number): THREE.Vector3 {
  const turns = 2.15;
  const a = u * Math.PI * 2 * turns + 0.6;
  const r = 1.05 + Math.sin(u * Math.PI) * 0.55;
  const y = (u - 0.5) * 4.4 + Math.sin(a * 0.5) * 0.12;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}

/** "D" outline: bottom bar → arc → top bar, resampled by arc length. */
const D_POINTS: THREE.Vector3[] = (() => {
  const raw: THREE.Vector3[] = [];
  for (let i = 0; i <= 30; i++) raw.push(new THREE.Vector3(LX(20 + (12 * i) / 30), LY(53.5), 0));
  for (let i = 1; i <= 120; i++) {
    const a = Math.PI / 2 - (Math.PI * i) / 120; // +90° (bottom) → -90° (top)
    raw.push(new THREE.Vector3(LX(32 + 22 * Math.cos(a)), LY(32 + 21.5 * Math.sin(a)), 0));
  }
  for (let i = 1; i <= 30; i++) raw.push(new THREE.Vector3(LX(32 - (12 * i) / 30), LY(10.5), 0));
  const curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal');
  return curve.getSpacedPoints(N - 1);
})();

const COIL_POINTS: THREE.Vector3[] = Array.from({ length: N }, (_, i) => coilPoint(i / (N - 1)));

const smooth = (x: number) => x * x * (3 - 2 * x);

function radialTexture(stops: Array<[number, string]>, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function rayTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(120,230,255,0)');
  grad.addColorStop(0.5, 'rgba(120,230,255,0.9)');
  grad.addColorStop(1, 'rgba(120,230,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 512);
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,1)');
  h.addColorStop(0.5, 'rgba(0,0,0,0)');
  h.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface GlassLogoProps {
  /** 0..1 — how much of the coil has been drawn */
  grow: number;
  /** 0..1 — coil → Daylen mark */
  morph: number;
  /** 0..1 — sun core brightness */
  sun: number;
  /** 0..1 — backdrop light & rays */
  light: number;
  /** object spin (radians) */
  spin: number;
  /** extra dispersion pulse 0..1 */
  pulse?: number;
  /** time in seconds for particle drift */
  time: number;
  particles?: number;
  scale?: number;
  position?: [number, number, number];
  tilt?: number;
}

export const GlassLogo = ({ grow, morph, sun, light, spin, pulse = 0, time, particles = 1, scale = 1, position = [0, 0, 0], tilt = 0.28 }: GlassLogoProps) => {
  const m = smooth(Math.min(1, Math.max(0, morph)));
  const geometry = useMemo(() => {
    const pts = COIL_POINTS.map((c, i) => c.clone().lerp(D_POINTS[i], m));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const radius = 0.34 + (0.26 - 0.34) * m;
    const g = new THREE.TubeGeometry(curve, 320, radius, 28, false);
    const total = g.index!.count;
    const segs = Math.max(1, Math.round(320 * Math.min(1, Math.max(0, grow))));
    g.setDrawRange(0, Math.min(total, segs * 28 * 6));
    return { g, curve, radius };
  }, [m, grow]);

  const glow = useMemo(() => radialTexture([[0, 'rgba(200,248,255,1)'], [0.18, 'rgba(0,200,255,0.7)'], [0.5, 'rgba(37,99,235,0.18)'], [1, 'rgba(0,0,0,0)']], 256), []);
  const backdropTex = useMemo(() => radialTexture([[0, '#0aa6f0'], [0.22, '#0b5fd6'], [0.5, '#0a2350'], [0.78, '#070c16'], [1, '#06080d']]), []);
  const rays = useMemo(rayTexture, []);
  const dust = useMemo(() => {
    const n = 420;
    const arr = new Float32Array(n * 3);
    const seeds = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const r = (k: number) => {
        const x = Math.sin((i + 1) * (12.9898 + k * 7.13)) * 43758.5453;
        return x - Math.floor(x);
      };
      seeds.set([r(1) * 2 - 1, r(2) * 2 - 1, r(3) * 2 - 1, r(4)], i * 4);
    }
    return { arr, seeds, n };
  }, []);
  const dustPositions = useMemo(() => {
    const { arr, seeds, n } = dust;
    for (let i = 0; i < n; i++) {
      const [x, y, z, s] = [seeds[i * 4], seeds[i * 4 + 1], seeds[i * 4 + 2], seeds[i * 4 + 3]];
      const a = time * (0.08 + s * 0.12) + s * 10;
      arr[i * 3] = x * 6 + Math.sin(a) * 0.4;
      arr[i * 3 + 1] = y * 3.6 + ((time * (0.05 + s * 0.08)) % 1) * 0.6;
      arr[i * 3 + 2] = z * 3 - 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr.slice(), 3));
    return g;
  }, [dust, time]);
  const dustSprite = useMemo(() => radialTexture([[0, 'rgba(210,250,255,1)'], [0.4, 'rgba(103,232,249,0.5)'], [1, 'rgba(0,0,0,0)']], 64), []);

  const tip = geometry.curve.getPoint(Math.min(1, Math.max(0.0001, grow)));
  const start = geometry.curve.getPoint(0);
  // sun: coil core (origin) → logo sun (32,39) as the mark forms
  const sunPos = new THREE.Vector3(0, 0, 0).lerp(new THREE.Vector3(LX(32), LY(39), 0), m);
  const sunR = 0.42 + (0.95 - 0.42) * m;
  const glass = (
    <meshPhysicalMaterial
      transmission={1}
      thickness={0.9}
      roughness={0.035}
      ior={1.5}
      dispersion={2.5 + pulse * 6}
      clearcoat={1}
      clearcoatRoughness={0.03}
      attenuationDistance={1.8}
      attenuationColor="#2b8cff"
      color="#d9f6ff"
      envMapIntensity={1.7}
      iridescence={0.25}
      iridescenceIOR={1.3}
      specularIntensity={1}
    />
  );
  const stemLen = Math.min(1, Math.max(0, (m - 0.25) / 0.6));
  const horizon = Math.min(1, Math.max(0, (m - 0.55) / 0.45));
  // once formed, the mark keeps breathing so the glass keeps catching light
  const rot = spin * (1 - m) + m * Math.sin(time * 0.7) * 0.26;

  return (
    <group position={position} scale={scale}>
      {/* opaque light wall the glass refracts */}
      <mesh position={[0.3, 0.1, -4]} scale={[18, 18, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={backdropTex} color={new THREE.Color(light, light, light)} toneMapped={false} />
      </mesh>
      {/* volumetric rays */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 0, -2.5]} rotation={[0, 0, i * 0.63 + time * 0.05 * (i % 2 ? 1 : -1)]} scale={[0.9 + i * 0.25, 9, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={rays} transparent opacity={0.07 * light} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <group rotation={[tilt * (1 - m), rot, -0.12 * (1 - m)]}>
        <mesh geometry={geometry.g}>{glass}</mesh>
        {grow > 0.01 && (
          <>
            <mesh position={start}>
              <sphereGeometry args={[geometry.radius, 28, 20]} />
              {glass}
            </mesh>
            <mesh position={tip}>
              <sphereGeometry args={[geometry.radius, 28, 20]} />
              {glass}
            </mesh>
          </>
        )}
        {/* stem of the mark */}
        {stemLen > 0 && (
          <mesh position={[LX(12), LY(32), 0]} scale={[1, stemLen, 1]}>
            <capsuleGeometry args={[0.26, 4.3 - 0.52, 12, 24]} />
            {glass}
          </mesh>
        )}
        {/* sun core: full sphere inside the coil, becoming the rising half-sun */}
        <mesh position={sunPos} scale={sunR * Math.min(1, Math.max(0.001, (sun - 0.2) / 0.5))}>
          <sphereGeometry args={[1, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2 + (1 - m) * (Math.PI / 2)]} />
          <meshBasicMaterial color="#d6f8ff" transparent opacity={Math.min(1, Math.max(0, (sun - 0.2) / 0.4))} toneMapped={false} />
        </mesh>
        <sprite position={sunPos} scale={[3.4 * sun + 0.01, 3.4 * sun + 0.01, 1]}>
          <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.9 * sun} toneMapped={false} />
        </sprite>
        <pointLight position={sunPos} color="#00c8ff" intensity={18 * sun} distance={7} decay={2} />
        {/* horizon line */}
        {horizon > 0 && (
          <mesh position={[LX(32), LY(43.5), 0.05]} rotation={[0, 0, Math.PI / 2]} scale={[1, horizon, 1]}>
            <capsuleGeometry args={[0.13, 2.4 - 0.26, 8, 16]} />
            <meshBasicMaterial color="#9ef0ff" toneMapped={false} />
          </mesh>
        )}
      </group>
      {/* tip spark while drawing */}
      {grow > 0.001 && grow < 0.999 && (
        <sprite position={tip.clone().applyEuler(new THREE.Euler(tilt * (1 - m), rot, -0.12 * (1 - m)))} scale={[1.6, 1.6, 1]}>
          <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.85} toneMapped={false} />
        </sprite>
      )}
      <points geometry={dustPositions}>
        <pointsMaterial map={dustSprite} size={0.06} transparent opacity={0.7 * particles * light} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation toneMapped={false} />
      </points>
    </group>
  );
};

export const Studio = () => (
  <Environment resolution={256} frames={1}>
    <color attach="background" args={['#04070d']} />
    <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 5, -2]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
    <Lightformer form="rect" intensity={2.2} color="#67e8f9" position={[-5, 1, -1]} scale={[1, 8, 1]} rotation-y={Math.PI / 2} />
    <Lightformer form="rect" intensity={3.2} color="#00c8ff" position={[5, -1, 0]} scale={[1, 6, 1]} rotation-y={-Math.PI / 2} />
    <Lightformer form="ring" intensity={2.4} color="#2563eb" position={[0, -2, 4]} scale={3} />
    <Lightformer form="circle" intensity={4} color="#e6fbff" position={[2, 3, 3]} scale={1.2} />
  </Environment>
);
