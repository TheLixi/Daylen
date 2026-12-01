import { describe, expect, it } from 'vitest';
import { addDays, addMonths, diffDays, minutesToTime, monthGrid, startOfWeek, timeToMinutes, weekDates } from './date';

describe('date utils', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('clamps month addition to the last day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
  });
  it('computes week start for Monday and Sunday weeks', () => {
    // 2026-12-03 is a Thursday
    expect(startOfWeek('2026-12-03', 1)).toBe('2026-11-30');
    expect(startOfWeek('2026-12-03', 0)).toBe('2026-11-29');
    expect(weekDates('2026-12-03', 1)).toHaveLength(7);
  });
  it('builds a 6-week month grid starting on the week start', () => {
    const grid = monthGrid('2026-12-15', 1);
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe('2026-11-30');
  });
  it('converts between minutes and HH:MM', () => {
    expect(timeToMinutes('09:30')).toBe(570);
    expect(minutesToTime(570)).toBe('09:30');
    expect(minutesToTime(5000)).toBe('23:59');
    expect(diffDays('2026-12-10', '2026-12-01')).toBe(9);
  });
});
