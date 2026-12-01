export type PerfTier = 'high' | 'low' | 'none';

/**
 * Decide whether the 3D glass scene should run. Low-end devices, data-saver
 * mode, reduced motion and missing WebGL fall back to the CSS/SVG glass object.
 */
export function detectPerfTier(reducedMotion: boolean): PerfTier {
  if (typeof window === 'undefined') return 'none';
  // QA override: ?gl=high forces the WebGL scene, ?gl=low forces the SVG fallback.
  const forced = new URLSearchParams(window.location.search).get('gl');
  if (forced === 'high' || forced === 'low') return forced;
  if (reducedMotion) return 'low';
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'none';
    // Software rasterizers (no GPU) cannot run transmission + bloom smoothly.
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return 'low';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return 'none';
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'low';
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return 'low';
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) return 'low';
  return 'high';
}

/** iPhone/iPad Safari that is not already running as an installed web app. */
export function canAddToHomeScreenIOS(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const native = isNativeShell();
  return ios && !standalone && !native && window.self === window.top;
}

export function isMac(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

/**
 * True only inside the Android/iOS app shell. Note: `'Capacitor' in window` is
 * not enough, because @capacitor/core also defines that global on the web.
 */
export function isNativeShell(): boolean {
  if (typeof window === 'undefined') return false;
  return (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() === true;
}

export function haptic(pattern: number | number[] = 8) {
  if (isNativeShell()) {
    void import('./native').then((m) => m.nativeHaptic(typeof pattern === 'number' && pattern >= 12 ? 'medium' : 'light'));
    return;
  }
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    /* not supported */
  }
}
