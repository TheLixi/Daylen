import * as THREE from 'three';

/**
 * Geometry of the original Daylen mark (64×64 SVG) in world units, shared by the logo and
 * the Orbit ring. The D's arc is centred on the logo centre (32,32): its radius (22 svg
 * units) is exactly the Orbit ring radius used for the match cut.
 */
export const S = 0.0782; // svg unit → world (D radius 22 → 1.72)
export const LX = (x: number) => (x - 32) * S;
export const LY = (y: number) => -(y - 32) * S;
export const RING_R = 22 * S; // 1.72

/** D outline: bottom bar → arc (via the right) → top bar; u ∈ [0,1] by arc length (approx). */
export function dPoint(u: number) {
  const bar = 12 * S;
  const arc = Math.PI * 21.75 * S;
  const total = bar * 2 + arc;
  const d = u * total;
  if (d < bar) return new THREE.Vector3(LX(20) + d, LY(53.5), 0);
  if (d < bar + arc) {
    const a = -Math.PI / 2 + ((d - bar) / arc) * Math.PI; // -90° (bottom) → +90° (top)
    return new THREE.Vector3(LX(32) + Math.cos(a) * 22 * S, Math.sin(a) * 21.5 * S, 0);
  }
  return new THREE.Vector3(LX(32) - (d - bar - arc), LY(10.5), 0);
}

/** Full circle with the same parametrisation: u=0 and u=1 meet on the left (−π). */
export function ringPoint(u: number, r = RING_R) {
  const a = -Math.PI + u * Math.PI * 2;
  // start on the left, go through the bottom (−π/2 → visual bottom), the right, the top, back left
  return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
}

export const neonMaterial = (intensity = 2.2) =>
  new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { uI: { value: intensity }, uO: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uI; uniform float uO;
      void main(){
        float t = clamp(((vP.x + 1.8) + (1.8 - vP.y)) / 7.2, 0.0, 1.0);
        vec3 ice = vec3(0.404, 0.910, 0.976);
        vec3 neon = vec3(0.0, 0.784, 1.0);
        vec3 ele = vec3(0.145, 0.388, 0.922);
        vec3 c = t < 0.5 ? mix(ice, neon, t * 2.0) : mix(neon, ele, (t - 0.5) * 2.0);
        gl_FragColor = vec4(c * uI, uO);
      }`,
  });
