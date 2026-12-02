import { useMemo } from 'react';
import * as THREE from 'three';
import { radial } from '../assets';

/** A light thread travelling along a curve: bright head, fading tail (additive, HDR so it blooms). */
export const Thread = ({ curve, head, length = 0.18, radius = 0.025, intensity = 4, color = '#00c8ff', hot = '#e8fdff', segments = 600 }: { curve: THREE.Curve<THREE.Vector3>; head: number; length?: number; radius?: number; intensity?: number; color?: string; hot?: string; segments?: number }) => {
  const geo = useMemo(() => {
    const g = new THREE.TubeGeometry(curve, segments, radius, 10, false);
    const n = g.attributes.position.count;
    const u = new Float32Array(n);
    // TubeGeometry lays vertices out ring by ring: (segments+1) rings × (radialSegments+1)
    for (let i = 0; i < n; i++) u[i] = Math.floor(i / 11) / segments;
    g.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    return g;
  }, [curve, radius, segments]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uHead: { value: 0 }, uLen: { value: length }, uI: { value: intensity }, uC: { value: new THREE.Color(color) }, uH: { value: new THREE.Color(hot) } },
        vertexShader: 'attribute float aU; varying float vU; void main(){ vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `varying float vU; uniform float uHead; uniform float uLen; uniform float uI; uniform vec3 uC; uniform vec3 uH;
          void main(){
            float tail = smoothstep(uHead - uLen, uHead, vU) * step(vU, uHead + 0.0015);
            float tip = exp(-pow((uHead - vU) / (uLen * 0.08), 2.0));
            vec3 c = mix(uC, uH, tip) * (tail * tail * 0.9 + tip * 1.6) * uI;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [color, hot],
  );
  mat.uniforms.uHead.value = head;
  mat.uniforms.uLen.value = length;
  mat.uniforms.uI.value = intensity;
  return <mesh geometry={geo} material={mat} />;
};

let glowTex: THREE.Texture | null = null;
export const glowTexture = () =>
  (glowTex ??= radial([
    [0, 'rgba(235,252,255,1)'],
    [0.12, 'rgba(120,230,255,0.75)'],
    [0.38, 'rgba(0,160,255,0.2)'],
    [1, 'rgba(0,0,0,0)'],
  ]));

/** Additive glow billboard. `hdr` > 1 pushes it over the bloom threshold. */
export const Glow = ({ position, size, opacity = 1, hdr = 1.4, color = '#ffffff', depthTest = true }: { position: [number, number, number] | THREE.Vector3; size: number; opacity?: number; hdr?: number; color?: string; depthTest?: boolean }) => {
  const c = new THREE.Color(color).multiplyScalar(hdr);
  if (opacity <= 0.001) return null;
  return (
    <sprite position={position as never} scale={[size, size, 1]}>
      <spriteMaterial map={glowTexture()} color={c} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={depthTest} transparent opacity={opacity} toneMapped={false} />
    </sprite>
  );
};

let dotTex: THREE.Texture | null = null;
const dotTexture = () => (dotTex ??= radial([[0, 'rgba(230,252,255,1)'], [0.35, 'rgba(103,232,249,0.55)'], [1, 'rgba(0,0,0,0)']], 64));

/** Deterministic floating dust lit by the scene (procedural particles). */
export const Dust = ({ count = 500, box = [14, 24, 20], center = [0, 0, 0], time, opacity = 0.6, size = 0.05, seed = 1 }: { count?: number; box?: [number, number, number]; center?: [number, number, number]; time: number; opacity?: number; size?: number; seed?: number }) => {
  const seeds = useMemo(() => {
    const r = (i: number, k: number) => {
      const x = Math.sin((i + 1) * (12.9898 + k * 7.13) + seed * 3.7) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: count }, (_, i) => [r(i, 1), r(i, 2), r(i, 3), r(i, 4)]);
  }, [count, seed]);
  const geo = useMemo(() => {
    const arr = new Float32Array(count * 3);
    seeds.forEach(([a, b, c, s], i) => {
      const ph = time * (0.05 + s * 0.09) + s * 20;
      arr[i * 3] = center[0] + (a - 0.5) * box[0] + Math.sin(ph) * 0.25;
      arr[i * 3 + 1] = center[1] + (((b + time * (0.006 + s * 0.012)) % 1) - 0.5) * box[1];
      arr[i * 3 + 2] = center[2] + (c - 0.5) * box[2] + Math.cos(ph * 0.7) * 0.25;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [seeds, time, box, center, count]);
  if (opacity <= 0.001) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial map={dotTexture()} size={size} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation toneMapped={false} color={new THREE.Color(1.3, 1.5, 1.6)} />
    </points>
  );
};

/** Glass used across the film: clear, faintly blue, real transmission + dispersion. */
export const GlassMat = ({ tint = '#d6f2ff', thickness = 0.4, roughness = 0.04, dispersion = 3, env = 1.4, opacity = 1, attenuation = '#4aa8ff' }: { tint?: string; thickness?: number; roughness?: number; dispersion?: number; env?: number; opacity?: number; attenuation?: string }) => (
  <meshPhysicalMaterial
    transmission={1}
    thickness={thickness}
    roughness={roughness}
    ior={1.5}
    dispersion={dispersion}
    clearcoat={1}
    clearcoatRoughness={0.03}
    attenuationDistance={2.4}
    attenuationColor={attenuation}
    color={tint}
    envMapIntensity={env}
    specularIntensity={1}
    transparent={opacity < 1}
    opacity={opacity}
  />
);

let streakTex: THREE.Texture | null = null;
/** Far backdrop of soft light streaks and bokeh: gives glass something to refract. */
export const streakTexture = () => {
  if (streakTex) return streakTex;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 2048;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, 2048);
  bg.addColorStop(0, '#02040a');
  bg.addColorStop(0.5, '#06142c');
  bg.addColorStop(1, '#02040a');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 2048);
  const r = (i: number, k: number) => {
    const x = Math.sin((i + 1) * (12.9898 + k * 7.13)) * 43758.5453;
    return x - Math.floor(x);
  };
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const x = r(i, 1) * 1024;
    const w = 2 + r(i, 2) * 14;
    const a = 0.05 + r(i, 3) * 0.22;
    const col = r(i, 4) > 0.6 ? '103,232,249' : r(i, 4) > 0.25 ? '0,170,255' : '60,110,255';
    const grd = g.createLinearGradient(0, 0, 0, 2048);
    const y0 = r(i, 5);
    grd.addColorStop(0, `rgba(${col},0)`);
    grd.addColorStop(Math.max(0.05, y0 * 0.6), `rgba(${col},${a})`);
    grd.addColorStop(Math.min(0.95, 0.4 + y0 * 0.6), `rgba(${col},${a * 0.6})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.filter = `blur(${2 + r(i, 6) * 6}px)`;
    g.fillRect(x, 0, w, 2048);
  }
  for (let i = 0; i < 70; i++) {
    const x = r(i, 7) * 1024;
    const y = r(i, 8) * 2048;
    const rad = 6 + r(i, 9) * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(120,220,255,${0.08 + r(i, 10) * 0.18})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.filter = 'none';
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  streakTex = new THREE.CanvasTexture(c);
  streakTex.colorSpace = THREE.SRGBColorSpace;
  return streakTex;
};

export const Backdrop = ({ position, scale, opacity = 1, color = 1 }: { position: [number, number, number]; scale: [number, number]; opacity?: number; color?: number }) => (
  <mesh position={position} scale={[scale[0], scale[1], 1]}>
    <planeGeometry />
    <meshBasicMaterial map={streakTexture()} transparent opacity={opacity} color={new THREE.Color(color, color, color)} toneMapped={false} depthWrite={false} />
  </mesh>
);
