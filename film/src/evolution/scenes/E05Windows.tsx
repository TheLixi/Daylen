import { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { Cam, Stage, Studio, type V3 } from '../three/Stage';
import { Dust, Glow } from '../three/Light';
import { Phone, SCREEN_H, SCREEN_W } from '../three/Phone';
import { beam, useCanvasTexture, useImages, useTextures } from '../assets';
import { Label, Resolve } from '../components/Type';
import { clamp01, CUE, EASE, k, lerp, springAt, useAbs } from '../lib';
import ui from '../ui-evo.json';

/**
 * 05 — OPEN WINDOWS (23–30 s)
 * We are inside the screen: the planner's timeline seen as a landscape at grazing angle.
 * The day's events drop onto their slots on the beat as physical glass tiles (cut from the
 * real planner). One gap stays empty — light pours out of it. The camera rises to the
 * device and the real interaction plays: tap the window → the event sheet opens with
 * 12:00–12:30 → "Kitap molası" → Kaydet → the event takes its place.
 */
const IMGS = ['evo/planner-empty.png', 'evo/planner-now.png', 'evo/planner-sheet.png', 'evo/planner-sheet-typed.png', 'evo/planner-saved.png'];
const PX = 3; // capture scale
const SW = 390;
const SH = 844;
const EVENTS = ui.events.filter((e) => !e.t.startsWith('Takvimde'));
const WIN = ui.windowRegion; // the 12:00–12:30 window (pt)
const SAVE = ui.saveButton;
const SHEET_TOP = ui.sheet.y;
const local = (x: number, y: number): [number, number] => [(x / SW - 0.5) * SCREEN_W, (0.5 - y / SH) * SCREEN_H];

function camAt(T: number): { pos: V3; target: V3; up: V3; fov: number } {
  // pitch θ above the screen surface (looking up the timeline from its bottom edge), distance,
  // target and a sideways offset (ox) so the slabs read in 3D
  const g = local(WIN.x + WIN.w / 2, WIN.y + WIN.h / 2);
  let th: number;
  let dist: number;
  let tg: [number, number];
  let ox = 0;
  if (T < 23.9) {
    // continue E04's dolly: from head-on at the gap, pull back and lay the screen down
    const p = EASE.inOut(clamp01((T - 23.0) / 0.9));
    th = lerp(90, 50, p);
    dist = lerp(2.6, 11.2, EASE.out(clamp01((T - 23.0) / 0.9)));
    tg = [lerp(g[0], 0.1, p), lerp(g[1], -0.2, p)];
    ox = lerp(0, 0.7, p);
  } else if (T < 25.2) {
    const p = EASE.inOut(clamp01((T - 23.9) / 1.3));
    th = lerp(50, 42, p);
    dist = lerp(11.2, 9.6, p);
    tg = [0.1, lerp(-0.2, 0.4, p)];
    ox = lerp(0.7, -0.6, p);
  } else if (T < 26.05) {
    const p = EASE.inOut(clamp01((T - 25.2) / 0.85));
    th = lerp(42, 52, p);
    dist = lerp(9.6, 4.0, p);
    tg = [lerp(0.1, g[0], p), lerp(0.4, g[1], p)];
    ox = lerp(-0.6, -0.3, p);
  } else if (T < 28.15) {
    const p = EASE.inOut(clamp01((T - 26.05) / 0.95));
    th = lerp(52, 90, p);
    dist = lerp(4.0, 17.6, p);
    tg = [lerp(g[0], 0, p), lerp(g[1], 0.15, p)];
    ox = lerp(-0.3, 0, p);
  } else {
    // make room for the title
    const p = EASE.inOut(clamp01((T - 28.15) / 0.65));
    th = 90;
    dist = lerp(17.6, 20.5, p);
    tg = [0, lerp(0.15, 0.85, p)];
  }
  const r = (th * Math.PI) / 180;
  const pos: V3 = [tg[0] + ox, tg[1] - Math.cos(r) * dist, Math.sin(r) * dist];
  return { pos, target: [tg[0], tg[1], 0], up: [0, Math.sin(r), Math.cos(r)], fov: 30 };
}

export const E05Windows = () => {
  const { T, u } = useAbs('windows');
  const imgs = useImages(IMGS);
  const tex = useTextures(['evo/planner-now.png']);
  const { ctx, tex: screen } = useCanvasTexture(SW * PX, SH * PX);
  const beamTex = useMemo(beam, []);

  // per-event tile textures cut from the real planner
  const tiles = useMemo(() => {
    if (!tex) return null;
    return EVENTS.map((e) => {
      const t = tex['evo/planner-now.png'].clone();
      t.repeat.set(e.w / SW, e.h / SH);
      t.offset.set(e.x / SW, 1 - (e.y + e.h) / SH);
      t.needsUpdate = true;
      return t;
    });
  }, [tex]);
  const sideMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#0f1a2a', roughness: 0.25, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.2, emissive: new THREE.Color('#00c8ff'), emissiveIntensity: 0.08 }), []);

  // ---------- screen compositing (real captures, real interaction) ----------
  const landed = T >= 26.15;
  const sheetP = T < CUE.save + 0.05 ? EASE.out(clamp01((T - (CUE.tap + 0.06)) / 0.42)) : 1 - EASE.inOut(clamp01((T - (CUE.save + 0.05)) / 0.32));
  const typed = Math.floor(clamp01((T - CUE.typeStart) / 0.6) * 12 + 1e-6);
  if (imgs) {
    const I = (n: string) => imgs[`evo/${n}.png`];
    const W = SW * PX;
    const H = SH * PX;
    ctx.globalAlpha = 1;
    const saved = T >= CUE.save + 0.05;
    ctx.drawImage(I(saved ? 'planner-saved' : landed || T < 23.0 ? 'planner-now' : 'planner-empty'), 0, 0, W, H);
    // while the tiles land, the gap shows the real window outline once it glows
    if (!landed) {
      const wo = k(T, [CUE.gapGlow - 0.2, CUE.gapGlow + 0.3], [0, 1]);
      if (wo > 0) {
        ctx.globalAlpha = wo;
        const x = (WIN.x - 2) * PX;
        const y = (WIN.y - 2) * PX;
        ctx.drawImage(I('planner-now'), x, y, (WIN.w + 4) * PX, (WIN.h + 4) * PX, x, y, (WIN.w + 4) * PX, (WIN.h + 4) * PX);
        ctx.globalAlpha = 1;
      }
    }
    if (sheetP > 0.001) {
      // scrim (top of the sheet capture) + the sheet sliding up from the bottom edge
      const st = SHEET_TOP * PX;
      ctx.globalAlpha = sheetP;
      ctx.drawImage(I('planner-sheet'), 0, 0, W, st, 0, 0, W, st); // dimmed planner + status bar
      ctx.fillStyle = 'rgba(2,4,8,0.62)';
      ctx.fillRect(0, st, W, H - st);
      ctx.globalAlpha = 1;
      const off = (1 - sheetP) * (H - st);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();
      ctx.drawImage(I('planner-sheet'), 0, st, W, H - st, 0, st + off, W, H - st);
      if (typed > 0) {
        // the title types itself (reveal of the real typed capture, letter by letter)
        const tx = 18 * PX;
        const ty = 160 * PX + off;
        const full = 92 * PX;
        ctx.fillStyle = 'rgb(12,17,26)';
        ctx.fillRect(tx, ty, 110 * PX, 30 * PX);
        const w = (full * Math.min(12, typed)) / 12 + (typed >= 12 ? 4 * PX : 0);
        ctx.drawImage(I('planner-sheet-typed'), tx, 160 * PX, w, 30 * PX, tx, ty, w, 30 * PX);
        if (T < CUE.save && Math.floor(T * 3.2) % 2 === 0) {
          ctx.fillStyle = '#00C8FF';
          ctx.fillRect(tx + w + 2, ty + 7 * PX, 1.6 * PX, 18 * PX);
        }
      }
      ctx.restore();
    }
    // touches
    const ripple = (cx: number, cy: number, t0: number) => {
      const p = clamp01((T - t0) / 0.42);
      if (T < t0 || p >= 1) return;
      ctx.beginPath();
      ctx.arc(cx * PX, cy * PX, (10 + p * 30) * PX, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(160,235,255,${(1 - p) * 0.9})`;
      ctx.lineWidth = 2.2 * PX;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx * PX, cy * PX, 9 * PX * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,245,255,${(1 - p) * 0.35})`;
      ctx.fill();
    };
    ripple(WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, CUE.tap);
    ripple(SAVE.x + SAVE.w / 2, SAVE.y + SAVE.h / 2, CUE.save);
    // the new event glows into place
    const g = T > CUE.placed ? Math.exp(-(T - CUE.placed) * 2.2) : 0;
    if (g > 0.01) {
      ctx.save();
      ctx.shadowColor = '#00C8FF';
      ctx.shadowBlur = 18 * PX * g;
      ctx.strokeStyle = `rgba(0,200,255,${0.9 * g})`;
      ctx.lineWidth = 1.5 * PX;
      ctx.beginPath();
      ctx.roundRect(75 * PX, 322 * PX, 294 * PX, 28 * PX, 9 * PX);
      ctx.stroke();
      ctx.restore();
    }
    screen.needsUpdate = true;
  }

  const cam = camAt(T);
  const gap = local(WIN.x + WIN.w / 2, WIN.y + WIN.h / 2);
  const glow = k(T, [CUE.gapGlow - 0.3, CUE.gapGlow + 0.2], [0, 1]) * k(T, [25.6, 26.0, 26.1, 26.6], [1, 0.4, 0.4, 0.0]);
  const fadeIn = k(T, [23.0, 23.1], [0, 1]);

  return (
    <AbsoluteFill style={{ background: '#000', opacity: fadeIn }}>
      <Stage bloom={0.75} threshold={1.0} vignette={0.55}>
        <Cam pos={cam.pos} target={cam.target} up={cam.up} fov={cam.fov} />
        <Studio intensity={0.8} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[2, -4, 6]} intensity={1.6} color="#dff6ff" />
        <pointLight position={[gap[0], gap[1], 1.2]} color="#00c8ff" intensity={5 * glow} distance={5} decay={2} />
        <Dust time={T} count={300} box={[8, 14, 6]} center={[0, 0, 2]} opacity={0.3} size={0.025} seed={11} />
        <Phone map={imgs ? screen : null} glare={-0.5 + (T - 26.3) * 0.5} glareStrength={T > 26.3 ? 0.06 : 0} sheen={0.006}>
          {/* the day's events, landing as glass tiles */}
          {tiles &&
            !landed &&
            EVENTS.map((e, i) => {
              const at = CUE.blocks[Math.min(i, CUE.blocks.length - 1)];
              const d0 = at - 0.32;
              const lift = EASE.inOut(clamp01((T - 23.1) / Math.max(0.15, d0 - 23.1)));
              const s = T < d0 ? 1 - lift : springAt(T - d0, 1.9, 0.5);
              const [x, y] = local(e.x + e.w / 2, e.y + e.h / 2);
              const w = (e.w / SW) * SCREEN_W;
              const h = (e.h / SH) * SCREEN_H;
              const flat = EASE.inOut(clamp01((T - 25.5) / 0.6));
              const th = lerp(0.13, 0.002, flat);
              const z = Math.max(0, 1.7 * (1 - s)) + th / 2 + 0.002;
              const tilt = (1 - Math.min(1, s)) * (i % 2 ? 0.14 : -0.14);
              const mats = [sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ map: tiles[i], toneMapped: false }), sideMat];
              const land = T > at ? Math.exp(-(T - at) * 6) : 0;
              return (
                <group key={i}>
                  <mesh position={[x, y, z]} rotation={[tilt, tilt * 0.5, 0]} material={mats}>
                    <boxGeometry args={[w, h, th]} />
                  </mesh>
                  {land > 0.02 && <Glow position={[x, y, 0.05]} size={w * 1.1} opacity={land * 0.55} hdr={1.4} />}
                </group>
              );
            })}
          {/* light pouring out of the free window */}
          {glow > 0.01 && (
            <group position={[gap[0], gap[1], 0]}>
              {[0, 1].map((j) => (
                <mesh key={j} position={[0, j ? 0.12 : -0.12, 0.75]} rotation={[Math.PI / 2, 0, 0]} scale={[(WIN.w / SW) * SCREEN_W * 1.02, 1.5, 1]}>
                  <planeGeometry />
                  <meshBasicMaterial map={beamTex} color={new THREE.Color(0.3, 1.4, 2.0)} transparent opacity={glow * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              ))}
              <Glow position={[0, 0, 0.3]} size={2.2} opacity={glow * 0.32} hdr={1.25} depthTest={false} />
            </group>
          )}
        </Phone>
      </Stage>

      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 170 * u }}>
        <Resolve text="Zamanını keşfet." T={T} at={CUE.winText1} out={25.75} size={96 * u} weight={600} />
        <div style={{ height: 8 * u }} />
        <Resolve text="Kendine yer aç." T={T} at={CUE.winText2} out={25.8} size={84 * u} weight={400} color="#BFEFFF" />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 * u }}>
        <Label text="OPEN WINDOWS" T={T} at={CUE.winLabel} out={29.75} size={54 * u} sub="Boş zamanın, tek dokunuşla planda." />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
