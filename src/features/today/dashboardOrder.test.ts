import { describe, expect, it } from 'vitest';
import { dashboardOrder } from './OrbitCard';
import { DASHBOARD_CARDS } from '@/data/defaults';

describe('dashboardOrder', () => {
  it('inserts Orbit right after Next for layouts saved before Orbit existed', () => {
    const saved = ['focus', 'stats', 'next', 'habits', 'goals', 'weekly', 'quick'] as const;
    expect(dashboardOrder([...saved])).toEqual(['focus', 'stats', 'next', 'orbit', 'habits', 'goals', 'weekly', 'quick']);
  });

  it('keeps a custom order untouched, including where the user moved Orbit', () => {
    const saved = ['quick', 'orbit', 'weekly', 'focus', 'stats', 'next', 'habits', 'goals'] as const;
    expect(dashboardOrder([...saved])).toEqual([...saved]);
  });

  it('appends Orbit at the end when Next is missing, then any other missing cards', () => {
    expect(dashboardOrder(['weekly', 'focus'])).toEqual(['weekly', 'focus', 'orbit', 'stats', 'next', 'habits', 'goals', 'quick']);
  });

  it('drops duplicates and unknown ids without losing any card', () => {
    const out = dashboardOrder(['focus', 'focus', 'legacy' as never, 'next']);
    expect(out.slice(0, 3)).toEqual(['focus', 'next', 'orbit']);
    expect([...out].sort()).toEqual([...DASHBOARD_CARDS].sort());
  });

  it('returns the default layout for an empty order', () => {
    expect([...dashboardOrder([])].sort()).toEqual([...DASHBOARD_CARDS].sort());
  });
});
