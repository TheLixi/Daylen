import { useStore } from '@/store/useStore';

export function Avatar({ size = 40 }: { size?: number }) {
  const { name, avatarColor, avatarEmoji } = useStore((s) => s.settings);
  const initial = (name.trim()[0] ?? 'D').toLocaleUpperCase();
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `radial-gradient(120% 120% at 30% 10%, ${avatarColor}, #0b1a33 85%)`,
        boxShadow: `0 0 0 1px rgba(255,255,255,0.08), 0 6px 20px -6px ${avatarColor}`,
      }}
      aria-hidden
    >
      {avatarEmoji || initial}
    </span>
  );
}
