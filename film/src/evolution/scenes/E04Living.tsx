import { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { Cam, Stage, Studio } from '../three/Stage';
import { Dust, Glow } from '../three/Light';
import { FRONT_Z, Phone, SCREEN_H, SCREEN_W } from '../three/Phone';
import { beam, useTextures } from '../assets';
import { Label, Resolve } from '../components/Type';
import { C, clamp01, CUE, EASE, FONT, k, lerp, useAbs } from '../lib';

/**
 * 04 — LIVING UI (16.7–23.2 s)
 * One Daylen screen, four moments of one day. The phone barely moves; the world around it
 * does — sun position, colour temperature, rays, reflections on the glass. The screen
 * changes with the light (the app's own Living UI: greeting, ambient, the Orbit "now").
 * Ends with a tap on Planlayıcı and a dolly into the screen.
 */
const PH = [
  { name: 'SABAH', time: '08:05', top: '#071833', bot: '#1d5a86', sun: [0.12, 0.33], sunC: '#ffe0b8', sunS: 1.0, rays: 0.5, glare: 0.22, glareS: 0.1, stars: 0 },
  { name: 'ÖĞLE', time: '13:20', top: '#0c3063', bot: '#2c7fd0', sun: [0.56, 0.95], sunC: '#eef9ff', sunS: 1.25, rays: 0.32, glare: 0.7, glareS: 0.13, stars: 0 },
  { name: 'AKŞAM', time: '19:30', top: '#0b0d2e', bot: '#3d2a86', sun: [0.9, 0.3], sunC: '#9c8cff', sunS: 0.95, rays: 0.45, glare: 1.12, glareS: 0.08, stars: 0.25 },
  { name: 'GECE', time: '23:15', top: '#010309', bot: '#071226', sun: [0.78, 0.86], sunC: '#a9ccff', sunS: 0.32, rays: 0, glare: 0.5, glareS: 0.03, stars: 1 },
];
const SHOTS = ['evo/today-morning.png', 'evo/today-day.png', 'evo/today-evening.png', 'evo/today-night.png', 'evo/planner-now.png'];

const mixHex = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

const skyMat = () =>
  new THREE.ShaderMaterial({
    toneMapped: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color() },
      uBot: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector2() },
      uSunC: { value: new THREE.Color() },
      uSunS: { value: 1 },
      uStars: { value: 0 },
      uT: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uTop; uniform vec3 uBot; uniform vec2 uSun; uniform vec3 uSunC; uniform float uSunS; uniform float uStars; uniform float uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        vec3 c = mix(uBot, uTop, smoothstep(0.05, 0.95, uv.y));
        vec2 d = (uv - uSun) * vec2(1.0, 1.75);
        float r2 = dot(d, d);
        c += uSunC * (exp(-r2 / 0.0012) * 1.4 + exp(-r2 / 0.02) * 0.55 + exp(-r2 / 0.18) * 0.28) * uSunS;
        // haze band on the horizon on the sun's side
        c += uSunC * exp(-pow((uv.y - 0.25) / 0.09, 2.0)) * 0.12 * uSunS * (1.0 - abs(uv.x - uSun.x));
        // stars
        vec2 g = floor(uv * vec2(180.0, 330.0));
        float s = step(0.9965, h(g)) * (0.6 + 0.4 * sin(uT * 3.0 + h(g + 3.1) * 40.0));
        c += vec3(0.75, 0.88, 1.0) * s * uStars * smoothstep(0.35, 0.8, uv.y);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

export const E04Living = () => {
  const { T, u } = useAbs('living');
  const tex = useTextures(SHOTS);
  const sky = useMemo(skyMat, []);
  const beamTex = useMemo(beam, []);

  // continuous phase 0..3, each change a 0.6 s light transition centred on its cue
  const pf = CUE.phases.reduce((acc, c, i) => (i === 0 ? 0 : acc + EASE.inOut(clamp01((T - (c - 0.3)) / 0.6))), 0);
  const i0 = Math.min(2, Math.floor(pf));
  const fr = pf - i0;
  const A = PH[i0];
  const B = PH[Math.min(3, i0 + 1)];
  const L = (a: number, b: number) => lerp(a, b, fr);
  sky.uniforms.uTop.value.copy(mixHex(A.top, B.top, fr));
  sky.uniforms.uBot.value.copy(mixHex(A.bot, B.bot, fr));
  sky.uniforms.uSun.value.set(L(A.sun[0], B.sun[0]), L(A.sun[1], B.sun[1]));
  sky.uniforms.uSunC.value.copy(mixHex(A.sunC, B.sunC, fr));
  sky.uniforms.uSunS.value = L(A.sunS, B.sunS);
  sky.uniforms.uStars.value = L(A.stars, B.stars);
  sky.uniforms.uT.value = T;
  const sunC = mixHex(A.sunC, B.sunC, fr);
  const rays = L(A.rays, B.rays);

  // screen: which capture, and the light wipe between phases
  let map = 0;
  let map2 = -1;
  let mix = 0;
  for (let i = 1; i < 4; i++) {
    const c = CUE.phases[i];
    if (T >= c - 0.3) {
      map = i - 1;
      map2 = i;
      mix = EASE.inOut(clamp01((T - (c - 0.3)) / 0.6));
      if (mix >= 1) {
        map = i;
        map2 = -1;
      }
    }
  }
  const tapT = 22.3;
  if (T >= tapT + 0.12) {
    map = 3;
    map2 = 4;
    mix = EASE.inOut(clamp01((T - (tapT + 0.12)) / 0.3));
  }
  const wipe: [number, number] = map2 === 4 ? [0.15, -1] : [1, 0.35];

  // world positions (sky plane: 64 × 112 units at z = -40)
  const sunWorld: [number, number, number] = [(sky.uniforms.uSun.value.x - 0.5) * 64, (sky.uniforms.uSun.value.y - 0.5) * 112, -38];
  const phoneY = -1.45;
  const dolly = EASE.in(clamp01((T - 22.55) / 0.65));
  const settle = EASE.inOut(clamp01((T - 22.2) / 0.7));
  const rotY = lerp(lerp(-0.2, 0.16, EASE.inOut(clamp01((T - 16.7) / 5.6))), 0, settle);
  const rotX = lerp(0.04, 0, settle);
  const gapPt = { x: 0.42, y: phoneY + (0.5 - 336 / 844) * SCREEN_H };
  const camZ = lerp(lerp(25.5, 23.8, EASE.out(clamp01((T - 16.7) / 5.6))), FRONT_Z + 2.6, dolly);
  const camPos: [number, number, number] = [lerp(0.2, gapPt.x, dolly), lerp(0.35, gapPt.y, dolly), camZ];
  const target: [number, number, number] = [lerp(0, gapPt.x, dolly), lerp(-0.2, gapPt.y, dolly), 0];
  const fadeIn = k(T, [16.7, 17.15], [0, 1]);
  const tap = T > tapT ? clamp01((T - tapT) / 0.45) : 0;
  const lightDir: [number, number, number] = [sunWorld[0] * 0.4, sunWorld[1] * 0.3 + 4, 10];

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Stage bloom={0.7} threshold={1.0} vignette={0.5}>
        <Cam pos={camPos} target={target} fov={30} />
        <Studio intensity={0.7} />
        <directionalLight position={lightDir} color={sunC} intensity={2.4 * L(A.sunS, B.sunS)} />
        <ambientLight intensity={0.1} />
        <mesh position={[0, 0, -40]} scale={[64, 112, 1]} material={sky}>
          <planeGeometry />
        </mesh>
        {/* volumetric rays from the sun, behind the device */}
        {rays > 0.01 &&
          Array.from({ length: 7 }, (_, i) => {
            const ang = Math.atan2(-sunWorld[1] - 6, -sunWorld[0]) + (i - 3) * 0.13 + Math.sin(T * 0.4 + i) * 0.03;
            const len = 70;
            return (
              <mesh key={i} position={[sunWorld[0] + Math.cos(ang) * len * 0.5, sunWorld[1] + Math.sin(ang) * len * 0.5, -30 + i * 0.1]} rotation={[0, 0, ang - Math.PI / 2]} scale={[3 + (i % 3) * 2.5, len, 1]}>
                <planeGeometry />
                <meshBasicMaterial map={beamTex} color={sunC} transparent opacity={rays * (0.1 + (i % 2) * 0.06)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
              </mesh>
            );
          })}
        <Dust time={T} count={380} box={[22, 30, 16]} center={[0, 0, -10]} opacity={0.35 + L(A.stars, B.stars) * 0.2} size={0.06} seed={7} />
        {/* soft pool of light under the device */}
        <Glow position={[0, phoneY - 5.2, -1]} size={10} opacity={0.18} hdr={0.6} color={'#' + sunC.getHexString()} />
        <Phone
          map={tex ? tex[SHOTS[map]] : null}
          map2={tex && map2 >= 0 ? tex[SHOTS[map2]] : null}
          mix={mix}
          wipeDir={wipe}
          position={[0, phoneY, 0]}
          rotation={[rotX, rotY, 0]}
          glare={L(A.glare, B.glare) + (T - 16.7) * 0.03}
          glareStrength={L(A.glareS, B.glareS)}
        >
          {tap > 0 && tap < 1 && (
            <mesh position={[(124 / 390 - 0.5) * SCREEN_W, (0.5 - 797 / 844) * SCREEN_H, 0.004]}>
              <ringGeometry args={[0.05 + tap * 0.42, 0.09 + tap * 0.44, 48]} />
              <meshBasicMaterial color={new THREE.Color(1.2, 1.8, 2)} transparent opacity={(1 - tap) * 0.6} toneMapped={false} depthWrite={false} />
            </mesh>
          )}
        </Phone>
      </Stage>

      {/* copy */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 * u }}>
        <Resolve text={'Gününle birlikte değişen\nbir deneyim.'} T={T} at={CUE.livingText} out={20.35} size={78 * u} weight={500} lineHeight={1.12} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 175 * u }}>
        <Label text="LIVING UI" T={T} at={CUE.livingLabel} out={22.2} size={56 * u} sub="Sabahtan geceye, ışıkla birlikte." />
      </AbsoluteFill>
      {/* phase chip */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 405 * u }}>
        {(() => {
          const idx = Math.round(pf);
          const p = PH[idx];
          const swap = Math.abs(pf - idx); // 0 at a phase, 0.5 mid-transition
          const o = k(T, [17.15, 17.5], [0, 1]) * k(T, [22.1, 22.4], [1, 0]) * (1 - swap * 2);
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 * u, padding: `${12 * u}px ${26 * u}px`, borderRadius: 999, border: '1px solid rgba(103,232,249,0.35)', background: 'rgba(6,8,13,0.45)', backdropFilter: 'blur(10px)', fontFamily: FONT, fontSize: 40 * u, opacity: o, transform: `translateY(${swap * 30 * u}px)` }}>
              <span style={{ color: C.white, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{p.time}</span>
              <span style={{ width: 6 * u, height: 6 * u, borderRadius: 9, background: C.neon, boxShadow: `0 0 ${12 * u}px ${C.neon}` }} />
              <span style={{ color: C.ice, fontWeight: 500, letterSpacing: '0.24em' }}>{p.name}</span>
            </div>
          );
        })()}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#000', opacity: 1 - fadeIn, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
