import {
  Apple,
  Bed,
  Bike,
  BookOpen,
  Brain,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Heart,
  Leaf,
  Music,
  PenLine,
  Smile,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react';

export const HABIT_ICONS: Record<string, LucideIcon> = {
  Sparkles,
  Droplets,
  Dumbbell,
  Footprints,
  BookOpen,
  Brain,
  Leaf,
  Bed,
  Apple,
  Heart,
  Music,
  Bike,
  Coffee,
  PenLine,
  Smile,
  Sun,
};

export function HabitIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Icon = HABIT_ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} />;
}
