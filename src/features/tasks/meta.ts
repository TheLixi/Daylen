import type { Priority } from '@/data/types';

export const PRIORITY_COLOR: Record<Priority, string> = {
  high: '#FF6B81',
  medium: '#FBBF24',
  low: '#67E8F9',
  none: 'var(--muted)',
};

export const PRIORITIES: Priority[] = ['none', 'low', 'medium', 'high'];

export function parseTags(input: string): string[] {
  return [...new Set(input.split(',').map((s) => s.trim().replace(/^#/, '')).filter(Boolean))].slice(0, 12);
}
