import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { detectPerfTier, type PerfTier } from '@/lib/device';
import { useReducedMotionPref } from '@/lib/hooks';
import { GlassFallback } from './GlassFallback';
import { cn } from '@/lib/cn';

const GlassScene = lazy(() => import('./GlassScene'));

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

/**
 * Chooses between the WebGL glass coil and the SVG fallback, and only mounts
 * the canvas while it is on screen.
 */
export function GlassHero({ className, bloom = true, reducedOverride }: { className?: string; bloom?: boolean; reducedOverride?: boolean }) {
  const reducedPref = useReducedMotionPref();
  const reduced = reducedOverride ?? reducedPref;
  const [tier, setTier] = useState<PerfTier | null>(null);
  const [visible, setVisible] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setTier(detectPerfTier(reduced)), [reduced]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const fallback = <GlassFallback className="h-full w-full" animated={!reduced} />;
  return (
    <div
      ref={ref}
      className={cn('relative', className)}
      style={{ maskImage: MASK, WebkitMaskImage: MASK }}
    >
      {tier === 'high' && visible ? (
        <SceneBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <GlassScene bloom={bloom} className="!absolute inset-0" />
          </Suspense>
        </SceneBoundary>
      ) : tier === null ? null : (
        fallback
      )}
    </div>
  );
}
