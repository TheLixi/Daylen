import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Lightformer, MeshTransmissionMaterial, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Daylen's signature object: a glass "time coil" orbiting a small sun.
 *
 * Performance notes (phones were dropping to ~15 fps):
 * - no post-processing: the bloom is faked with an additive glow sprite
 * - single-sided transmission (no backside pass = one FBO render per frame, not two)
 * - transmission buffer, samples, geometry and DPR scale down on touch devices
 * - PerformanceMonitor lowers the pixel ratio further if frames still drop
 */

export interface SceneQuality {
  mobile: boolean;
}

function makeCoilCurve() {
  const pts: THREE.Vector3[] = [];
  const turns = 2.15;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2 * turns + 0.6;
    const r = 1.05 + Math.sin(t * Math.PI) * 0.55;
    const y = (t - 0.5) * 4.4 + Math.sin(a * 0.5) * 0.12;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
}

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

function Coil({ mobile, lite }: SceneQuality & { lite: boolean }) {
  const group = useRef<THREE.Group>(null);
  const curve = useMemo(makeCoilCurve, []);
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, mobile ? 170 : 260, 0.34, mobile ? 20 : 30, false), [curve, mobile]);
  const capGeo = useMemo(() => new THREE.SphereGeometry(0.34, mobile ? 16 : 24, mobile ? 12 : 18), [mobile]);
  const ends = useMemo(() => [curve.getPoint(0), curve.getPoint(1)], [curve]);
  const glow = useMemo(() => radialTexture([[0, 'rgba(160,240,255,0.95)'], [0.25, 'rgba(0,200,255,0.55)'], [0.6, 'rgba(37,99,235,0.12)'], [1, 'rgba(0,0,0,0)']], 128), []);
  const { pointer } = useThree();

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20); // avoid jumps after a hitch
    g.rotation.y += dt * 0.18;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointer.y * 0.18 + 0.32, 2.5, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -pointer.x * 0.12 - 0.18, 2.5, dt);
    g.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.06;
  });

  // `lite`: three's built-in transmission (one shared buffer, no multi-sample blur),
  // used when even the lowest pixel ratio cannot hold the frame rate.
  const material = lite ? (
    <meshPhysicalMaterial
      transmission={1}
      thickness={0.9}
      roughness={0.04}
      ior={1.45}
      clearcoat={1}
      clearcoatRoughness={0.04}
      attenuationDistance={1.6}
      attenuationColor="#2b8cff"
      color="#d4f4ff"
      envMapIntensity={1.6}
    />
  ) : (
    <MeshTransmissionMaterial
      samples={mobile ? 3 : 5}
      resolution={mobile ? 256 : 512}
      transmission={1}
      thickness={0.7}
      roughness={0.03}
      ior={1.45}
      chromaticAberration={mobile ? 0.06 : 0.12}
      anisotropicBlur={0.05}
      distortion={0.12}
      distortionScale={0.3}
      temporalDistortion={0}
      clearcoat={1}
      clearcoatRoughness={0.05}
      attenuationDistance={2.6}
      attenuationColor="#4fd8ff"
      color="#eafcff"
      envMapIntensity={1.7}
    />
  );

  return (
    <group ref={group}>
      <mesh geometry={geometry}>{material}</mesh>
      {ends.map((p, i) => (
        <mesh key={i} geometry={capGeo} position={p}>
          {material}
        </mesh>
      ))}
      {/* the sun core + a cheap additive halo instead of a bloom pass */}
      <mesh>
        <sphereGeometry args={[0.42, 32, 24]} />
        <meshBasicMaterial color="#c6f6ff" toneMapped={false} />
      </mesh>
      <sprite scale={[2.8, 2.8, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
      </sprite>
      <pointLight color="#00c8ff" intensity={14} distance={6} decay={2} />
    </group>
  );
}

/**
 * Opaque glow wall behind the coil: being opaque, it is what both glass modes refract
 * (three's transmission pass skips transparent objects). It fades to the page colour
 * and the canvas edges are feathered by a CSS mask, so it never shows as a rectangle.
 */
function Backdrop() {
  const tex = useMemo(() => radialTexture([[0, '#0aa6f0'], [0.22, '#0b5fd6'], [0.5, '#0a2350'], [0.78, '#070c16'], [1, '#06080d']]), []);
  return (
    <mesh position={[0.3, 0.1, -4]} scale={[16, 16, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Studio() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={['#04070d']} />
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 5, -2]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.2} color="#67e8f9" position={[-5, 1, -1]} scale={[1, 8, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={3.2} color="#00c8ff" position={[5, -1, 0]} scale={[1, 6, 1]} rotation-y={-Math.PI / 2} />
      <Lightformer form="ring" intensity={2.4} color="#2563eb" position={[0, -2, 4]} scale={3} />
      <Lightformer form="circle" intensity={4} color="#e6fbff" position={[2, 3, 3]} scale={1.2} />
    </Environment>
  );
}

/** Reports once a few frames have actually been drawn, so the canvas can fade in. */
function FirstFrames({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    n.current += 1;
    if (n.current >= 3) {
      done.current = true;
      onReady();
    }
  });
  return null;
}

export default function GlassScene({ className, mobile, onReady }: { className?: string; mobile: boolean; onReady?: () => void }) {
  const maxDpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, mobile ? 1.5 : 1.75);
  const [dpr, setDpr] = useState(maxDpr);
  // Phones start on the built-in transmission material (~3x faster, near-identical look);
  // desktops start on the richer MeshTransmissionMaterial. `?glass=full|lite` overrides for QA.
  const [lite, setLite] = useState(() => {
    const forced = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('glass') : null;
    return forced === 'lite' ? true : forced === 'full' ? false : mobile;
  });
  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  return (
    <Canvas
      className={className}
      dpr={dpr}
      camera={{ position: [0, 0, 10.2], fov: 34 }}
      gl={{ antialias: !mobile || maxDpr < 1.5, alpha: true, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(0x000000, 0);
        // Built-in transmission renders the scene behind the glass into its own buffer;
        // on phones half resolution is visually identical through blurry glass.
        if (mobile && 'transmissionResolutionScale' in gl) (gl as THREE.WebGLRenderer & { transmissionResolutionScale: number }).transmissionResolutionScale = 0.5;
      }}
    >
      <PerformanceMonitor
        ms={250}
        iterations={6}
        bounds={() => [45, 58]}
        onDecline={() => setDpr((d) => Math.max(1, +(d * 0.8).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, +(d * 1.1).toFixed(2)))}
        flipflops={3}
        onFallback={() => {
          setDpr(1);
          setLite(true);
        }}
      />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} color="#e6fbff" />
      <Backdrop />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
        <Coil mobile={mobile} lite={lite} />
      </Float>
      <Studio />
      <FirstFrames onReady={() => readyRef.current?.()} />
    </Canvas>
  );
}
