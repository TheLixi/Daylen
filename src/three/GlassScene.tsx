import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Lightformer, MeshTransmissionMaterial, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';

/**
 * Daylen's signature object: a glass "time coil" orbiting a small sun.
 * The coil stands for repeating days; the sun for a new beginning.
 */
function makeCoilCurve() {
  const pts: THREE.Vector3[] = [];
  const turns = 2.15;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2 * turns + 0.6;
    // radius swells in the middle, like a breath
    const r = 1.05 + Math.sin(t * Math.PI) * 0.55;
    const y = (t - 0.5) * 4.4 + Math.sin(a * 0.5) * 0.12;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
}

function glowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,200,255,0.95)');
  grad.addColorStop(0.35, 'rgba(37,99,235,0.55)');
  grad.addColorStop(1, 'rgba(6,8,13,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Coil({ quality }: { quality: 'high' | 'medium' }) {
  const group = useRef<THREE.Group>(null);
  const curve = useMemo(makeCoilCurve, []);
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, quality === 'high' ? 360 : 200, 0.34, quality === 'high' ? 48 : 28, false), [curve, quality]);
  const capGeo = useMemo(() => new THREE.SphereGeometry(0.34, 32, 32), []);
  const ends = useMemo(() => [curve.getPoint(0), curve.getPoint(1)], [curve]);
  const { pointer } = useThree();

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.18;
    // gentle parallax toward the pointer
    const tx = pointer.y * 0.18 + 0.32;
    const tz = -pointer.x * 0.12 - 0.18;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, tx, 2.5, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, tz, 2.5, delta);
    g.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.06;
  });

  const material = (
    <MeshTransmissionMaterial
      backside
      backsideThickness={0.4}
      samples={quality === 'high' ? 6 : 3}
      resolution={quality === 'high' ? 512 : 256}
      transmission={1}
      thickness={0.7}
      roughness={0.02}
      ior={1.45}
      chromaticAberration={0.14}
      anisotropicBlur={0.12}
      distortion={0.22}
      distortionScale={0.35}
      temporalDistortion={0.06}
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
      {/* the sun core */}
      <mesh>
        <sphereGeometry args={[0.42, 48, 48]} />
        <meshStandardMaterial color="#9ff3ff" emissive="#00c8ff" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
      <pointLight color="#00c8ff" intensity={14} distance={6} decay={2} />
    </group>
  );
}

function Backdrop() {
  const tex = useMemo(glowTexture, []);
  return (
    <mesh position={[0.3, 0.1, -4]} scale={[8.5, 8.5, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#04070d']} />
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 5, -2]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.2} color="#67e8f9" position={[-5, 1, -1]} scale={[1, 8, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={3.2} color="#00c8ff" position={[5, -1, 0]} scale={[1, 6, 1]} rotation-y={-Math.PI / 2} />
      <Lightformer form="ring" intensity={2.4} color="#2563eb" position={[0, -2, 4]} scale={3} />
      <Lightformer form="circle" intensity={4} color="#e6fbff" position={[2, 3, 3]} scale={1.2} />
    </Environment>
  );
}

export default function GlassScene({ bloom = true, className }: { bloom?: boolean; className?: string }) {
  const [quality, setQuality] = useState<'high' | 'medium'>('high');
  const [dpr, setDpr] = useState(1.6);
  return (
    <Canvas
      className={className}
      dpr={dpr}
      camera={{ position: [0, 0, 10.2], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <PerformanceMonitor
        onDecline={() => {
          setQuality('medium');
          setDpr(1);
        }}
        onIncline={() => setDpr(1.6)}
      />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} color="#e6fbff" />
      <Backdrop />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
        <Coil quality={quality} />
      </Float>
      <Studio />
      {bloom && quality === 'high' ? (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.75} radius={0.7} />
        </EffectComposer>
      ) : (
        <></>
      )}
    </Canvas>
  );
}
