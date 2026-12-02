import { useMemo, type ReactNode } from 'react';
import * as THREE from 'three';

/**
 * A premium handset built from real proportions (390×844 pt screen, 1 unit = 100 pt):
 * graphite-titanium frame, black front glass, inset OLED screen showing a real Daylen
 * capture, Dynamic Island, side keys and a triple-camera plateau on the back.
 */
export const SCREEN_W = 3.9;
export const SCREEN_H = 8.44;
const BODY_W = 4.2;
const BODY_H = 8.74;
const DEPTH = 0.2;
const BEVEL = 0.075;
export const FRONT_Z = DEPTH / 2 + BEVEL + 0.002;

function rrect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** ShapeGeometry with 0..1 UVs over its bounding box (so a full-screen texture maps 1:1). */
export function flatRRect(w: number, h: number, r: number, seg = 24) {
  const g = new THREE.ShapeGeometry(rrect(w, h, r), seg);
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const glareMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: { uSweep: { value: -1 }, uStrength: { value: 0 }, uSheen: { value: 0.035 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uSweep; uniform float uStrength; uniform float uSheen;
      void main(){
        float d = (vUv.x * 0.55 + vUv.y * 0.85) - uSweep;
        float band = exp(-d*d/0.0035) + exp(-d*d/0.04) * 0.12;
        float sheen = uSheen * smoothstep(0.35, 1.0, vUv.y) * (1.0 - vUv.x * 0.6);
        vec3 c = vec3(0.78, 0.94, 1.0) * (band * uStrength + sheen);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

const screenMat = () =>
  new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { map1: { value: null }, map2: { value: null }, uMix: { value: 0 }, uDir: { value: new THREE.Vector2(1, 0.4) }, uB: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map1; uniform sampler2D map2; uniform float uMix; uniform vec2 uDir; uniform float uB;
      void main(){
        vec4 a = texture2D(map1, vUv);
        vec4 b = texture2D(map2, vUv);
        // a soft diagonal wipe in the direction the light travels
        float d = dot(vUv - 0.5, normalize(uDir)) * 0.9 + 0.5;
        float w = smoothstep(d - 0.18, d + 0.18, uMix * 1.36 - 0.18);
        vec3 c = mix(a.rgb, b.rgb, w) * uB;
        // the wipe's leading edge carries a faint light
        float edge = exp(-pow((uMix * 1.36 - 0.18 - d) / 0.05, 2.0)) * step(0.001, uMix) * step(uMix, 0.999);
        gl_FragColor = vec4(c + vec3(0.25, 0.6, 0.8) * edge * 0.08, 1.0);
      }`,
  });

export const Phone = ({
  map,
  map2,
  mix = 0,
  wipeDir = [1, 0.4],
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  glare = -1,
  glareStrength = 0,
  sheen = 0.012,
  brightness = 1,
  finish = 'graphite',
  children,
}: {
  map: THREE.Texture | null;
  /** optional second screen, revealed by a light wipe as `mix` goes 0 → 1 */
  map2?: THREE.Texture | null;
  mix?: number;
  wipeDir?: [number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  glare?: number;
  glareStrength?: number;
  sheen?: number;
  brightness?: number;
  finish?: 'graphite' | 'silver';
  children?: ReactNode;
}) => {
  const geo = useMemo(() => {
    const body = new THREE.ExtrudeGeometry(rrect(BODY_W - BEVEL * 2, BODY_H - BEVEL * 2, 0.6), { depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 8, curveSegments: 40 });
    body.translate(0, 0, -DEPTH / 2);
    return {
      body,
      front: flatRRect(BODY_W - 0.05, BODY_H - 0.05, 0.62, 40),
      screen: flatRRect(SCREEN_W, SCREEN_H, 0.5, 40),
      island: flatRRect(1.22, 0.36, 0.18, 16),
      plateau: (() => {
        const g = new THREE.ExtrudeGeometry(rrect(1.75, 1.85, 0.48), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 });
        return g;
      })(),
    };
  }, []);
  const glareM = useMemo(glareMat, []);
  const scrM = useMemo(screenMat, []);
  if (map2 && map) {
    scrM.uniforms.map1.value = map;
    scrM.uniforms.map2.value = map2;
    scrM.uniforms.uMix.value = mix;
    scrM.uniforms.uDir.value.set(wipeDir[0], wipeDir[1]);
    scrM.uniforms.uB.value = brightness;
  }
  glareM.uniforms.uSweep.value = glare;
  glareM.uniforms.uStrength.value = glareStrength;
  glareM.uniforms.uSheen.value = sheen;
  const frameColor = finish === 'graphite' ? '#4a5260' : '#b9c3cf';
  const b = brightness;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* titanium frame */}
      <mesh geometry={geo.body}>
        <meshPhysicalMaterial color={frameColor} metalness={1} roughness={0.26} clearcoat={0.4} clearcoatRoughness={0.2} envMapIntensity={1.5} />
      </mesh>
      {/* front cover glass (black border) */}
      <mesh geometry={geo.front} position={[0, 0, FRONT_Z - 0.001]}>
        <meshPhysicalMaterial color="#020306" roughness={0.06} metalness={0} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={0.9} />
      </mesh>
      {/* OLED screen with the real capture */}
      <mesh geometry={geo.screen} position={[0, 0, FRONT_Z + 0.001]}>
        {map && map2 ? <primitive object={scrM} attach="material" /> : map ? <meshBasicMaterial map={map} toneMapped={false} color={new THREE.Color(b, b, b)} /> : <meshBasicMaterial color="#06080d" toneMapped={false} />}
      </mesh>
      <group position={[0, 0, FRONT_Z + 0.002]}>{children}</group>
      <mesh geometry={geo.island} position={[0, SCREEN_H / 2 - 0.29, FRONT_Z + 0.006]}>
        <meshBasicMaterial color="#000000" toneMapped={false} />
      </mesh>
      {/* glass reflection sweep */}
      <mesh geometry={geo.screen} position={[0, 0, FRONT_Z + 0.008]} material={glareM} />
      {/* keys */}
      {[
        [-1, 2.45, 0.32],
        [-1, 1.62, 0.62],
        [-1, 0.82, 0.62],
        [1, 1.35, 1.0],
      ].map(([side, y, len], i) => (
        <mesh key={i} position={[side * (BODY_W / 2 + 0.012), y, 0]}>
          <boxGeometry args={[0.05, len, 0.14]} />
          <meshPhysicalMaterial color={frameColor} metalness={1} roughness={0.3} envMapIntensity={1.4} />
        </mesh>
      ))}
      {/* back glass + camera plateau */}
      <mesh geometry={geo.front} position={[0, 0, -FRONT_Z + 0.001]} rotation={[0, Math.PI, 0]}>
        <meshPhysicalMaterial color="#1a1f27" roughness={0.42} metalness={0.1} clearcoat={0.6} envMapIntensity={0.8} />
      </mesh>
      <group position={[-BODY_W / 2 + 1.13, BODY_H / 2 - 1.2, -FRONT_Z]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={geo.plateau}>
          <meshPhysicalMaterial color="#232933" roughness={0.18} metalness={0.2} clearcoat={1} envMapIntensity={1} />
        </mesh>
        {[
          [-0.38, 0.42],
          [-0.38, -0.42],
          [0.4, 0],
        ].map(([x, y], i) => (
          <group key={i} position={[x, y, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.34, 0.36, 0.12, 40]} />
              <meshPhysicalMaterial color="#5a6270" metalness={1} roughness={0.25} envMapIntensity={1.4} />
            </mesh>
            <mesh position={[0, 0.065, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.01, 40]} />
              <meshPhysicalMaterial color="#05070c" roughness={0.02} clearcoat={1} envMapIntensity={2} iridescence={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
