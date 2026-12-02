import { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';

/** Image / texture loading that holds the render until pixels are ready (deterministic frames). */
const imgCache = new Map<string, Promise<HTMLImageElement>>();
const imgDone = new Map<string, HTMLImageElement>();

export const loadImg = (path: string) => {
  if (!imgCache.has(path)) {
    imgCache.set(
      path,
      new Promise<HTMLImageElement>((res, rej) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        // no img.decode(): it can stall in background render tabs
        im.onload = () => {
          imgDone.set(path, im);
          res(im);
        };
        im.onerror = rej;
        im.src = staticFile(path);
      }),
    );
  }
  return imgCache.get(path)!;
};

export function useImages(paths: string[]): Record<string, HTMLImageElement> | null {
  const key = paths.join('|');
  const ready = () => paths.every((p) => imgDone.has(p));
  const [state, setState] = useState<Record<string, HTMLImageElement> | null>(() => (ready() ? Object.fromEntries(paths.map((p) => [p, imgDone.get(p)!])) : null));
  const [handle] = useState(() => (state ? null : delayRender(`images ${key}`, { timeoutInMilliseconds: 60000 })));
  useEffect(() => {
    if (state) return;
    Promise.all(paths.map(loadImg)).then((ims) => {
      setState(Object.fromEntries(paths.map((p, i) => [p, ims[i]])));
      if (handle !== null) continueRender(handle);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

const texCache = new Map<string, THREE.Texture>();
const prep = (tex: THREE.Texture) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
};

/** Static image textures (public/ path). */
export function useTextures(paths: string[]): Record<string, THREE.Texture> | null {
  const ims = useImages(paths);
  return useMemo(() => {
    if (!ims) return null;
    return Object.fromEntries(
      paths.map((p) => {
        if (!texCache.has(p)) texCache.set(p, prep(new THREE.Texture(ims[p])));
        return [p, texCache.get(p)!];
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ims]);
}

/**
 * A canvas-backed texture redrawn synchronously on every render (frame), for screens whose
 * content is composited from real captures (sheets sliding, touches, typing).
 */
export function useCanvasTexture(w: number, h: number) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const tex = new THREE.CanvasTexture(c);
    prep(tex);
    return { canvas: c, ctx: c.getContext('2d')!, tex };
  }, [w, h]);
}

/** Small procedural textures (glows, rays) drawn once. */
export function radial(stops: Array<[number, string]>, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function beam() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 512);
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 512);
  g.globalCompositeOperation = 'destination-in';
  const hz = g.createLinearGradient(0, 0, 128, 0);
  hz.addColorStop(0, 'rgba(0,0,0,0)');
  hz.addColorStop(0.5, 'rgba(0,0,0,1)');
  hz.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hz;
  g.fillRect(0, 0, 128, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Hold the frame until the app typeface is usable in <canvas> (for canvas-drawn labels). */
let fontPromise: Promise<unknown> | null = null;
export function useFontReady(spec = '600 64px Geist') {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender(`font ${spec}`, { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    fontPromise = fontPromise || Promise.all([document.fonts.load('600 64px Geist'), document.fonts.load('500 64px Geist'), document.fonts.load('400 64px Geist')]);
    fontPromise.then(() => {
      setOk(true);
      continueRender(h);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ok;
}

/** A plane with UVs cropped to [u0,v0]–[u1,v1] of a shared texture (no texture clones). */
export function cropPlane(w: number, h: number, u0: number, v0: number, u1: number, v1: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
  uv.needsUpdate = true;
  return g;
}
