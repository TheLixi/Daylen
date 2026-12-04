import React from 'react';
import { Img, staticFile } from 'remotion';
import layoutEn from '../ui-layout.json';
import layoutTr from '../ui-layout-tr.json';
import { useLang } from '../lib/lang';
import { C, FONT } from '../lib/theme';

export const SCREEN_W = 390;
export const SCREEN_H = 844;
/** iOS status bar height; app content starts below it (standalone PWA safe area). */
export const STATUS_H = 47;

type Box = { x: number; y: number; w: number; h: number };
export type Layout = Record<string, Record<string, Box>> & { plannerScroll: number };

/** Real UI captures + their layout boxes, in the film's language (public/ui or public/ui-tr). */
export const useAssets = () => {
  const lang = useLang();
  const dir = lang === 'tr' ? 'ui-tr' : 'ui';
  return {
    layout: (lang === 'tr' ? layoutTr : layoutEn) as unknown as Layout,
    ui: (name: string) => staticFile(`${dir}/${name}.png`),
  };
};

const StatusBar = () => (
  <div style={{ position: 'absolute', inset: '0 0 auto 0', height: STATUS_H, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 30px 0 40px', fontFamily: FONT, color: C.white, zIndex: 20 }}>
    <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}>10:41</span>
    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <svg width="18" height="12" viewBox="0 0 18 12">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 4.6} y={9 - i * 3} width="3.2" height={3 + i * 3} rx="1" fill={C.white} />
        ))}
      </svg>
      <svg width="16" height="12" viewBox="0 0 16 12">
        <path d="M8 11.2l2.3-2.6a3.3 3.3 0 00-4.6 0L8 11.2zM3.6 6.4a6.3 6.3 0 018.8 0l1.6-1.8a8.7 8.7 0 00-12 0l1.6 1.8z" fill={C.white} />
      </svg>
      <svg width="27" height="13" viewBox="0 0 27 13">
        <rect x="0.5" y="0.5" width="23" height="12" rx="3.6" fill="none" stroke={C.white} strokeOpacity="0.4" />
        <rect x="2" y="2" width="16" height="9" rx="2.2" fill={C.white} />
        <rect x="24.5" y="4.2" width="1.6" height="4.6" rx="0.8" fill={C.white} fillOpacity="0.45" />
      </svg>
    </span>
  </div>
);

/**
 * CSS 3D phone: titanium frame with real thickness (stacked layers), glass bezel,
 * Dynamic Island, status bar and a moving glare. `children` render in the
 * 390 × 844 logical screen space of the captured UI.
 */
export const Phone = ({
  width,
  children,
  glare = 0.5,
  transform,
  style,
  screenGlow = 0,
  statusBar = true,
  overlay,
}: {
  width: number;
  children?: React.ReactNode;
  glare?: number;
  transform?: string;
  style?: React.CSSProperties;
  screenGlow?: number;
  statusBar?: boolean;
  /** layers living in the phone's 3D space (logical screen coords, not clipped) */
  overlay?: React.ReactNode;
}) => {
  const bezel = width * 0.035;
  const screenW = width - bezel * 2;
  const s = screenW / SCREEN_W;
  const height = SCREEN_H * s + bezel * 2;
  const radius = width * 0.165;
  const depth = width * 0.075;
  const layers = 12;
  return (
    <div style={{ position: 'absolute', width, height, transformStyle: 'preserve-3d', transform, ...style }}>
      {/* thickness: stacked titanium rings */}
      {Array.from({ length: layers }).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            transform: `translateZ(${-(i + 1) * (depth / layers)}px)`,
            background: `linear-gradient(135deg, #3a4556, #141a24 40%, #2b3443 70%, #0c1018)`,
            filter: `brightness(${0.85 - i * 0.03})`,
          }}
        />
      ))}
      {/* back glass */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: radius, transform: `translateZ(${-depth}px) rotateY(180deg)`, background: 'linear-gradient(160deg,#1b2230,#0a0e15)', backfaceVisibility: 'hidden' }} />
      {/* front frame */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          background: 'linear-gradient(140deg, #5d6878 0%, #1d232e 22%, #0b0f16 50%, #2a3240 78%, #6b7686 100%)',
          boxShadow: `0 ${width * 0.12}px ${width * 0.3}px -${width * 0.08}px rgba(0,0,0,0.9), 0 0 ${width * 0.4}px -${width * 0.12}px rgba(0,160,255,${0.25 + screenGlow * 0.5})`,
        }}
      >
        <div style={{ position: 'absolute', inset: width * 0.008, borderRadius: radius * 0.96, background: '#000' }} />
        {/* screen */}
        <div
          style={{
            position: 'absolute',
            left: bezel,
            top: bezel,
            width: screenW,
            height: SCREEN_H * s,
            borderRadius: radius - bezel * 0.9,
            overflow: 'hidden',
            background: C.black,
          }}
        >
          <div style={{ position: 'absolute', left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, transform: `scale(${s})`, transformOrigin: '0 0', overflow: 'hidden' }}>
            {children}
            {statusBar && <StatusBar />}
            {/* Dynamic Island */}
            <div style={{ position: 'absolute', left: SCREEN_W / 2 - 62, top: 11, width: 124, height: 36, borderRadius: 20, background: '#000', zIndex: 30 }} />
            {/* home indicator */}
            <div style={{ position: 'absolute', left: SCREEN_W / 2 - 67, bottom: 8, width: 134, height: 5, borderRadius: 3, background: 'rgba(245,249,255,0.85)', zIndex: 30 }} />
          </div>
          {/* glass glare */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `linear-gradient(${115 + glare * 40}deg, transparent ${20 + glare * 40}%, rgba(255,255,255,0.10) ${30 + glare * 40}%, transparent ${42 + glare * 40}%)`,
              mixBlendMode: 'screen',
              pointerEvents: 'none',
            }}
          />
        </div>
        {/* edge highlight */}
        <div style={{ position: 'absolute', inset: 0, borderRadius: radius, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14), inset 0 1px 0 rgba(255,255,255,0.35)', pointerEvents: 'none' }} />
      </div>
      {overlay && (
        <div style={{ position: 'absolute', left: bezel, top: bezel, width: SCREEN_W, height: SCREEN_H, transform: `translateZ(0.5px) scale(${s})`, transformOrigin: '0 0', transformStyle: 'preserve-3d' }}>
          {overlay}
        </div>
      )}
      {/* side buttons */}
      <div style={{ position: 'absolute', right: -width * 0.012, top: height * 0.26, width: width * 0.014, height: height * 0.11, borderRadius: 3, background: 'linear-gradient(90deg,#2a3240,#59647a)' }} />
      <div style={{ position: 'absolute', left: -width * 0.012, top: height * 0.2, width: width * 0.014, height: height * 0.05, borderRadius: 3, background: 'linear-gradient(270deg,#2a3240,#59647a)' }} />
      <div style={{ position: 'absolute', left: -width * 0.012, top: height * 0.28, width: width * 0.014, height: height * 0.08, borderRadius: 3, background: 'linear-gradient(270deg,#2a3240,#59647a)' }} />
    </div>
  );
};

export const phoneHeight = (width: number) => {
  const bezel = width * 0.035;
  return (SCREEN_H * (width - bezel * 2)) / SCREEN_W + bezel * 2;
};

/** App viewport height below the status bar (what was captured). */
export const APP_H = SCREEN_H - STATUS_H;

/** A captured screen placed under the status bar, exactly as the PWA renders on an iPhone. */
export const Screen = ({ name, children, scrollY = 0 }: { name: string; children?: React.ReactNode; scrollY?: number }) => {
  const { ui } = useAssets();
  return (
    <div style={{ position: 'absolute', left: 0, top: STATUS_H, width: SCREEN_W, height: APP_H, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: -scrollY, width: SCREEN_W }}>
        <Img src={ui(name)} style={{ width: SCREEN_W, display: 'block' }} />
        {children}
      </div>
    </div>
  );
};

/** The real floating nav + FAB, pinned where it sits on the device. */
export const NavBar = ({ style }: { style?: React.CSSProperties }) => {
  const { ui } = useAssets();
  return <Img src={ui('today-nav')} style={{ position: 'absolute', left: 0, top: STATUS_H + APP_H - 78, width: 390, height: 78, zIndex: 10, ...style }} />;
};
