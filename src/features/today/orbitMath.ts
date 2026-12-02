type Interval = { start: number; end: number };
const clamp = (n: number) => Math.min(1440, Math.max(0, n));
/** Union length, so overlapping blocks do not double-count the user's time. */
export function scheduledMinutes(items: Interval[]): number {
  const intervals = items.map(i => ({ start: clamp(i.start), end: clamp(i.end) }))
    .filter(i => i.end > i.start).sort((a,b) => a.start - b.start);
  let total = 0, end = 0;
  for (const i of intervals) {
    total += Math.max(0, i.end - Math.max(end, i.start));
    end = Math.max(end, i.end);
  }
  return total;
}
export function arcPath(start: number, end: number, r: number): string {
  const a = clamp(start), b = clamp(end);
  if (b <= a || r <= 0) return '';
  const p = (m: number) => {
    const t = m / 1440 * 2 * Math.PI - Math.PI / 2;
    return `${140 + r * Math.cos(t)} ${140 + r * Math.sin(t)}`;
  };
  if (b - a === 1440) return `M ${p(a)} A ${r} ${r} 0 0 1 ${p(a + 720)} A ${r} ${r} 0 0 1 ${p(b)}`;
  return `M ${p(a)} A ${r} ${r} 0 ${b - a > 720 ? 1 : 0} 1 ${p(b)}`;
}
