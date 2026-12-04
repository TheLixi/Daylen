import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPref } from '@/lib/hooks';
import { preloadGlassScene } from '@/three/GlassHero';
import { useStore } from '@/store/useStore';

/**
 * Animated splash: the orbit "D" draws itself, the sun rises over the horizon,
 * and the wordmark resolves. Waits for data to be ready before leaving.
 */
export function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const reduced = useReducedMotionPref();
  const [played, setPlayed] = useState(false);
  const onboarded = useStore((s) => s.settings.onboarded);
  const status = useStore((s) => s.status);
  // The onboarding opens on the 3D coil: fetch its chunk while the splash plays.
  useEffect(() => {
    if (status === 'ready' && !onboarded && !reduced) preloadGlassScene();
  }, [status, onboarded, reduced]);
  useEffect(() => {
    const id = window.setTimeout(() => setPlayed(true), reduced ? 250 : 1500);
    return () => window.clearTimeout(id);
  }, [reduced]);
  useEffect(() => {
    if (played && ready) onDone();
  }, [played, ready, onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg"
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Daylen"
      role="img"
    >
      <motion.div
        className="absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,200,255,0.35),rgba(37,99,235,0.15)_45%,transparent_70%)] blur-2xl"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
      />
      <svg width="96" height="96" viewBox="0 0 64 64" fill="none" className="relative">
        <defs>
          <linearGradient id="sp-a" x1="10" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#67E8F9" />
            <stop offset="0.5" stopColor="#00C8FF" />
            <stop offset="1" stopColor="#2563EB" />
          </linearGradient>
          <radialGradient id="sp-b">
            <stop stopColor="#E6FBFF" />
            <stop offset="0.45" stopColor="#67E8F9" />
            <stop offset="1" stopColor="#00C8FF" />
          </radialGradient>
          <clipPath id="sp-clip">
            <rect x="0" y="0" width="64" height="39" />
          </clipPath>
        </defs>
        <motion.path
          d="M12 10.5v43"
          stroke="url(#sp-a)"
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
        <motion.path
          d="M20 10.5h12c12.426 0 22 9.574 22 21.5S44.426 53.5 32 53.5H20"
          stroke="url(#sp-a)"
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.65, 0, 0.35, 1] }}
        />
        <g clipPath="url(#sp-clip)">
          <motion.circle
            cx="32"
            cy="39"
            r="9.5"
            fill="url(#sp-b)"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.55 }}
            style={{ filter: 'drop-shadow(0 0 6px #00C8FF)' }}
          />
        </g>
        <motion.path
          d="M20 43.5h24"
          stroke="url(#sp-a)"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        />
      </svg>
      <motion.p
        className="relative mt-5 text-[26px] font-semibold tracking-[-0.045em]"
        initial={{ opacity: 0, y: 10, letterSpacing: '0.1em' }}
        animate={{ opacity: 1, y: 0, letterSpacing: '-0.045em' }}
        transition={{ duration: 0.8, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        Daylen
      </motion.p>
      <motion.p
        className="relative mt-1 text-[12px] tracking-[0.2em] text-muted uppercase"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.0, duration: 0.6 }}
      >
        Make every day yours
      </motion.p>
      <motion.p
        className="absolute bottom-[max(28px,env(safe-area-inset-bottom))] text-[11px] tracking-[0.18em] text-muted/70 uppercase"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1 }}
      >
        Lixi Development
      </motion.p>
    </motion.div>
  );
}
