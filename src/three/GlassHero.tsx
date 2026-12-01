import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { detectPerfTier, type PerfTier } from '@/lib/device';
import { useReducedMotionPref } from '@/lib/hooks';
import { GlassFallback } from './GlassFallback';
import { cn } from '@/lib/cn';

const loadScene = () => import('./GlassScene');
const GlassScene = lazy(loadScene);

/** Start downloading the 3D chunk early (e.g. during the splash) so it is ready when shown. */
export function preloadGlassScene() {
  if (detectPerfTier(false) === 'high') void loadScene();
}

/** Feathers the canvas edges so the glow never shows a hard rectangle. */
const MASK = 'radial-gradient(closest-side at 50% 50%, #000 58%, transparent 100%)';

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[daylen] 3D scene disabled:', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Soft light shown while the 3D scene loads, so nothing "swaps" from one object to another. */
function Glow() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      <div className="h-[62%] w-[62%] rounded-full bg-[radial-gradient(circle,rgba(0,200,255,0.42),rgba(37,99,235,0.22)_42%,transparent_70%)] blur-2xl" />
    </div>
  );
}

/**
 * Chooses between the WebGL glass coil and the SVG fallback. On capable devices the
 * canvas mounts after the page's intro animation (shader compilation briefly blocks
 * the main thread) and fades in once its first frames are drawn.
 */
export function GlassHero({
  className,
  reducedOverride,
  delay = 700,
}: {
  className?: string;
  reducedOverride?: boolean;
  /** ms to wait before mounting the WebGL canvas */
  delay?: number;
}) {
  const reducedPref = useReducedMotionPref();
  const reduced = reducedOverride ?? reducedPref;
  const [tier, setTier] = useState<PerfTier | null>(null);
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [mobile] = useState(() => typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = detectPerfTier(reduced);
    setTier(t);
    if (t === 'high') void loadScene();
  }, [reduced]);

  useEffect(() => {
    if (tier !== 'high') return;
    const id = window.setTimeout(() => setMounted(true), delay);
    return () => window.clearTimeout(id);
  }, [tier, delay]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const fallback = <GlassFallback className="h-full w-full" animated={!reduced} />;

  return (
    <div ref={ref} className={cn('relative', className)} style={{ maskImage: MASK, WebkitMaskImage: MASK }}>
      {tier === 'high' ? (
        <>
          <Glow />
          {mounted && visible && (
            <SceneBoundary fallback={fallback}>
              <Suspense fallback={null}>
                <div className="absolute inset-0 transition-opacity duration-[900ms] ease-out" style={{ opacity: ready ? 1 : 0 }}>
                  <GlassScene mobile={mobile} onReady={() => setReady(true)} className="!absolute inset-0" />
                </div>
              </Suspense>
            </SceneBoundary>
          )}
        </>
      ) : tier === null ? null : (
        fallback
      )}
    </div>
  );
}
