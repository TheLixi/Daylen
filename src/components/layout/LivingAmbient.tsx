import { useNow } from '@/lib/hooks';
import { dayPhase } from '@/lib/dayRhythm';

/** Decorative only: no animation loop, no new setting, no change to semantic colors. */
export function LivingAmbient() {
  const { minutes } = useNow(60_000);
  return <div className="ambient living-ambient" data-phase={dayPhase(minutes)} aria-hidden="true" />;
}
