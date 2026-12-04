import { describe, expect, it } from 'vitest';
import { nextOccurrence, occursOn } from './recurrence';

describe('nextOccurrence', () => {
  it('handles daily intervals', () => {
    expect(nextOccurrence('2026-12-01', { freq: 'daily', interval: 1 })).toBe('2026-12-02');
    expect(nextOccurrence('2026-12-01', { freq: 'daily', interval: 3 })).toBe('2026-12-04');
  });
  it('skips past occurrences when completed late', () => {
    expect(nextOccurrence('2026-12-01', { freq: 'daily', interval: 2 }, '2026-12-06')).toBe('2026-12-07');
  });
  it('handles weekly rules with explicit weekdays', () => {
    // 2026-12-01 is a Tuesday; Mon(1) + Thu(4)
    expect(nextOccurrence('2026-12-01', { freq: 'weekly', interval: 1, weekdays: [1, 4] })).toBe('2026-12-03');
    expect(nextOccurrence('2026-12-03', { freq: 'weekly', interval: 1, weekdays: [1, 4] })).toBe('2026-12-07');
  });
  it('defaults weekly rules to the same weekday', () => {
    expect(nextOccurrence('2026-12-01', { freq: 'weekly', interval: 1 })).toBe('2026-12-08');
    expect(nextOccurrence('2026-12-01', { freq: 'weekly', interval: 2 })).toBe('2026-12-15');
  });
  it('handles monthly rules and short months', () => {
    expect(nextOccurrence('2026-01-31', { freq: 'monthly', interval: 1 })).toBe('2026-02-28');
    expect(nextOccurrence('2026-12-15', { freq: 'monthly', interval: 1 })).toBe('2027-01-15');
  });
});

describe('occursOn', () => {
  it('matches daily intervals from the anchor', () => {
    const rule = { freq: 'daily' as const, interval: 2 };
    expect(occursOn('2026-12-01', rule, '2026-12-01')).toBe(true);
    expect(occursOn('2026-12-01', rule, '2026-12-02')).toBe(false);
    expect(occursOn('2026-12-01', rule, '2026-12-03')).toBe(true);
  });
  it('matches every other week on the anchor weekday', () => {
    const rule = { freq: 'weekly' as const, interval: 2 };
    expect(occursOn('2026-12-01', rule, '2026-12-08')).toBe(false);
    expect(occursOn('2026-12-01', rule, '2026-12-15')).toBe(true);
  });
  it('lands month-end series on the last day of short months', () => {
    const rule = { freq: 'monthly' as const, interval: 1 };
    expect(occursOn('2026-01-31', rule, '2026-02-28')).toBe(true);
    expect(occursOn('2026-01-31', rule, '2026-03-31')).toBe(true);
    expect(occursOn('2026-01-31', rule, '2026-03-28')).toBe(false);
  });
  it('agrees with nextOccurrence', () => {
    const rule = { freq: 'weekly' as const, interval: 1, weekdays: [1, 4] };
    let d = '2026-12-01';
    for (let i = 0; i < 6; i++) {
      d = nextOccurrence(d, rule);
      expect(occursOn('2026-12-01', rule, d)).toBe(true);
    }
  });
});
