import { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Cam, Stage, Studio, type V3 } from '../three/Stage';
import { Backdrop, Dust, GlassMat, Glow } from '../three/Light';
import { cropPlane, useCanvasTexture, useFontReady, useImages } from '../assets';
import { Label, Resolve } from '../components/Type';
import { clamp01, CUE, EASE, k, lerp, springAt, useAbs } from '../lib';
import ui from '../ui-evo.json';

/**
 * 06 — REPLAY (30–37 s)
 * The real Replay card, lying like an object on a table. Its layers (header, totals, days,
 * detail) fall into place on the beat; then each day raises a glass column — its height is
 * that day's completed tasks — while the card itself switches to that day. The camera
 * circles the chart once, rises to the real UI head-on for a tap, and dives into the drop.
 * Sample data only (the fictional seed week).
 */
const PX = 3;
const CW = 358; // card (pt)
const CH = 1239 / PX;
const P = 0.012; // world units per pt
const W = CW * P;
const H = CH * P;
const CARD = ui.replayCard;
const DAYS = ui.replayDays.map((d) => ({ x: d.x - CARD.x, y: d.y - CARD.y, w: d.w, h: d.h }));
const TASKS = [6, 9, 7, 2];
const FOCUS = ['25dk', '50dk', '1sa 15dk', '50dk'];
const IMGS = [0, 1, 2, 3].map((i) => `evo/replay-card-d${i}.png`);
/** card-local pt → world (card lies in the XZ plane, face up, its top edge away from camera) */
const wx = (x: number) => x * P - W / 2;
const wz = (y: number) => y * P - H / 2;
const LAYERS = [
  { y0: 6, y1: 120, lift: 1.25, at: 0 },
  { y0: 129, y1: 235, lift: 1.7, at: 1 },
  { y0: 246, y1: 308, lift: 2.15, at: 2 },
  { y0: 314, y1: 397, lift: 1.5, at: 3 },
];

function camAt(T: number): { pos: V3; target: V3; up: V3; fov: number } {
  // spherical orbit around the card: azimuth (deg), elevation above the card plane (deg), distance
  let az: number;
  let el: number;
  let d: number;
  let tg: V3;
  let fov = 30;
  if (T < 31.1) {
    const p = EASE.out(clamp01((T - 30) / 1.1));
    az = lerp(-58, -24, p);
    el = lerp(14, 38, p);
    d = lerp(10.5, 10.8, p);
    tg = [0, lerp(1.0, 0.45, p), lerp(-0.2, 0.35, p)];
  } else if (T < 33.95) {
    const p = EASE.inOut(clamp01((T - 31.1) / 2.85));
    az = lerp(-24, 24, p);
    el = lerp(38, 42, p);
    d = lerp(10.8, 10.4, p);
    tg = [lerp(0, 0.1, p), 0.45, 0.35];
  } else if (T < 35.3) {
    const p = EASE.inOut(clamp01((T - 33.95) / 1.35));
    az = lerp(24, 0, p);
    el = lerp(42, 90, p);
    d = lerp(10.4, 15.2, p);
    tg = [lerp(0.1, 0, p), lerp(0.45, 0, p), lerp(0.35, 0.28, p)];
  } else {
    // hold head-on, then dive into the day detail (speed ramp into the drop)
    const p = EASE.in(clamp01((T - 36.25) / 0.75));
    az = 0;
    el = 90;
    d = lerp(15.2, 1.2, p);
    fov = lerp(30, 52, p);
    tg = [0, 0, lerp(0.28, wz(355), p)];
  }
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  const pos: V3 = [tg[0] + d * Math.sin(a) * Math.cos(e), tg[1] + d * Math.sin(e), tg[2] + d * Math.cos(a) * Math.cos(e)];
  const up = new THREE.Vector3(0, Math.cos(e), 0).add(new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)).multiplyScalar(Math.sin(e))).normalize();
  return { pos, target: tg, up: [up.x, up.y, up.z], fov };
}

/** Day shown on the card at time T (index into the captures). */
function dayAt(T: number): { a: number; b: number; m: number } {
  const seq: Array<[number, number]> = [
    [-1, 3],
    [CUE.bars[0], 0],
    [CUE.bars[1], 1],
    [CUE.bars[2], 2],
    [CUE.bars[3], 3],
    [CUE.replayTap, 1],
  ];
  let i = 0;
  while (i + 1 < seq.length && T >= seq[i + 1][0]) i++;
  const prev = i > 0 ? seq[i - 1][1] : seq[0][1];
  const m = i > 0 ? EASE.out(clamp01((T - seq[i][0]) / 0.16)) : 1;
  return { a: prev, b: seq[i][1], m };
}

const coreMat = () =>
  new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { uI: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uI;
      void main(){
        float y = vU.y;
        vec3 ele = vec3(0.145, 0.388, 0.922);
        vec3 neon = vec3(0.0, 0.784, 1.0);
        vec3 ice = vec3(0.70, 0.96, 1.0);
        vec3 c = mix(ele * 0.10, neon * 0.55, smoothstep(0.0, 0.85, y));
        c = mix(c, ice * 2.2, smoothstep(0.9, 1.0, y));
        gl_FragColor = vec4(c * uI, 1.0);
      }`,
  });

export const E06Replay = () => {
  const { T, u } = useAbs('replay');
  const imgs = useImages(IMGS);
  const fontOk = useFontReady();
  const { ctx, tex } = useCanvasTexture(1074, 1239);
  const labels = useMemo(
    () =>
      [0, 1, 2, 3].map(() => {
        const c = document.createElement('canvas');
        c.width = 384;
        c.height = 224;
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return { c, g: c.getContext('2d')!, t };
      }),
    [],
  );
  const geo = useMemo(
    () => ({
      base: cropPlane(W, H, 0, 0, 1, 1),
      layers: LAYERS.map((l) => cropPlane(W - 0.02, (l.y1 - l.y0) * P, 0.005, 1 - l.y1 / CH, 0.995, 1 - l.y0 / CH)),
    }),
    [],
  );
  const cores = useMemo(() => [0, 1, 2, 3].map(coreMat), []);
  const slabMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#0d1522', roughness: 0.3, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.3 }), []);
  const layerEdge = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#13233a', roughness: 0.2, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.4, emissive: new THREE.Color('#00c8ff'), emissiveIntensity: 0.12 }), []);

  // ---------- card face: the real capture of the day being shown ----------
  if (imgs) {
    const { a, b, m } = dayAt(T);
    ctx.globalAlpha = 1;
    ctx.drawImage(imgs[IMGS[a]], 0, 0);
    if (m < 1 || a !== b) {
      ctx.globalAlpha = m;
      ctx.drawImage(imgs[IMGS[b]], 0, 0);
      ctx.globalAlpha = 1;
    }
    // tap on "Sal"
    const tp = clamp01((T - CUE.replayTap) / 0.42);
    if (T >= CUE.replayTap && tp < 1) {
      const d = DAYS[1];
      ctx.beginPath();
      ctx.arc((d.x + d.w / 2) * PX, (d.y + d.h / 2) * PX, (10 + tp * 30) * PX, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(160,235,255,${(1 - tp) * 0.9})`;
      ctx.lineWidth = 2.2 * PX;
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  // ---------- floating labels above the columns ----------
  const barH = (i: number) => (TASKS[i] / 9) * 1.35;
  const rise = (i: number) => (T < CUE.bars[i] ? 0 : springAt(T - CUE.bars[i], 1.6, 0.58));
  const sink = EASE.inOut(clamp01((T - 34.35) / 0.9));
  if (fontOk) {
    labels.forEach(({ c, g, t }, i) => {
      const r = clamp01(rise(i));
      g.clearRect(0, 0, c.width, c.height);
      // a dark glass pill behind the numbers so they stay readable over the bright columns
      g.fillStyle = 'rgba(6,10,18,0.78)';
      g.strokeStyle = 'rgba(103,232,249,0.45)';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(14, 8, 356, 212, 36);
      g.fill();
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.font = '600 112px Geist';
      g.fillStyle = '#F3F7FC';
      g.fillText(String(Math.round(TASKS[i] * EASE.out(clamp01((T - CUE.bars[i]) / 0.5)))), 192, 112);
      g.font = '500 40px Geist';
      g.fillStyle = '#9fb3c8';
      g.fillText('görev', 192, 162);
      g.font = '500 38px Geist';
      g.fillStyle = '#00C8FF';
      g.fillText(`${FOCUS[i]} odak`, 192, 210);
      t.needsUpdate = true;
      void r;
    });
  }

  const cam = camAt(T);
  const flash = k(T, [36.72, 37.0], [0, 1], EASE.in);
  const fadeIn = k(T, [30.0, 30.08], [0, 1]);
  const lands = LAYERS.map((l, i) => (T < CUE.replayLayers[i] - 0.5 ? 0 : springAt(T - (CUE.replayLayers[i] - 0.5), 1.9, 0.55)));
  const assembled = T > CUE.replayLayers[3] + 0.6;

  return (
    <AbsoluteFill style={{ background: '#000', opacity: fadeIn }}>
      <Stage bloom={0.8} threshold={1.0} vignette={0.6}>
        <Cam pos={cam.pos} target={cam.target} up={cam.up} fov={cam.fov} />
        <Studio intensity={0.9} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[-3, 6, 4]} intensity={1.4} color="#e6f6ff" />
        <pointLight position={[0, 2.2, 1.6]} color="#00c8ff" intensity={6 * clamp01(rise(1))} distance={6} decay={2} />
        <Backdrop position={[0, 2, -9]} scale={[26, 14]} opacity={0.22} />
        <Dust time={T} count={260} box={[10, 5, 10]} center={[0, 1.5, 0]} opacity={0.28} size={0.025} seed={23} />

        {/* the card: a dark metal slab carrying the real UI */}
        <group>
          <RoundedBox args={[W + 0.08, 0.12, H + 0.08]} radius={0.05} smoothness={4} position={[0, -0.065, 0]} material={slabMat} />
          {imgs && (
            <mesh geometry={geo.base} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
              <meshBasicMaterial map={tex} toneMapped={false} color={assembled ? '#ffffff' : new THREE.Color(0.22, 0.25, 0.3)} />
            </mesh>
          )}
          {/* the layers, falling into place */}
          {imgs &&
            !assembled &&
            LAYERS.map((l, i) => {
              const s = lands[i];
              const y = (1 - Math.min(1.06, s)) * l.lift + 0.004 + i * 0.0005;
              const zc = wz((l.y0 + l.y1) / 2);
              const hh = (l.y1 - l.y0) * P;
              const tilt = (1 - Math.min(1, s)) * (i % 2 ? 0.16 : -0.12);
              return (
                <group key={i} position={[0, y, zc]} rotation={[tilt, 0, tilt * 0.6]}>
                  <mesh position={[0, -0.03, 0]} material={layerEdge}>
                    <boxGeometry args={[W - 0.02, 0.05, hh]} />
                  </mesh>
                  <mesh geometry={geo.layers[i]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]}>
                    <meshBasicMaterial map={tex} toneMapped={false} />
                  </mesh>
                </group>
              );
            })}
        </group>

        {/* glass columns: one per day, height = completed tasks */}
        {DAYS.map((d, i) => {
          const r = rise(i) * (1 - sink);
          if (r <= 0.002) return null;
          const h = Math.max(0.01, barH(i) * r);
          const x = wx(d.x + d.w / 2);
          const z = wz(d.y + d.h / 2);
          const fw = d.w * P * 0.74;
          const fd = d.h * P * 0.62;
          const land = T > CUE.bars[i] ? Math.exp(-(T - CUE.bars[i]) * 5) : 0;
          return (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, h / 2 + 0.002, 0]} material={cores[i]}>
                <boxGeometry args={[fw * 0.56, h, fd * 0.5]} />
              </mesh>
              <RoundedBox args={[fw, h + 0.04, fd]} radius={Math.min(0.06, h / 2)} smoothness={4} position={[0, h / 2 + 0.02, 0]}>
                <GlassMat thickness={0.5} env={1.3} roughness={0.05} />
              </RoundedBox>
              <Glow position={[0, h + 0.02, 0]} size={0.9 + land * 0.8} opacity={0.35 + land * 0.5} hdr={1.5} />
              {fontOk && (
                <sprite position={[0, h + 0.58, 0]} scale={[0.86, 0.5, 1]}>
                  <spriteMaterial map={labels[i].t} transparent opacity={clamp01((T - CUE.bars[i] - 0.1) / 0.25) * (1 - sink)} toneMapped={false} depthWrite={false} />
                </sprite>
              )}
            </group>
          );
        })}
      </Stage>

      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 175 * u }}>
        <Resolve text="Küçük adımlar." T={T} at={CUE.replayText1} out={33.85} size={96 * u} weight={600} />
        <div style={{ height: 8 * u }} />
        <Resolve text="Anlamlı ilerleme." T={T} at={CUE.replayText2} out={33.9} size={84 * u} weight={400} color="#BFEFFF" />
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 150 * u }}>
        <Label text="DAYLEN REPLAY" T={T} at={CUE.replayLabel} out={36.3} size={54 * u} sub="Haftan, gün gün; kendi kayıtlarınla." />
      </AbsoluteFill>
      {/* sample-data note: the week shown is fictional */}
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 56 * u, opacity: 0.55 * k(T, [30.4, 30.8, 36.3, 36.5], [0, 1, 1, 0]) }}>
        <div style={{ fontFamily: 'Geist', fontSize: 24 * u, letterSpacing: '0.12em', color: '#7d8da3' }}>ÖRNEK VERİLERLE GÖSTERİLMİŞTİR</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at 50% 55%, rgba(215,248,255,${flash}), rgba(0,200,255,${flash * 0.6}) 45%, rgba(0,0,0,${flash * 0.2}) 100%)` }} />
    </AbsoluteFill>
  );
};
