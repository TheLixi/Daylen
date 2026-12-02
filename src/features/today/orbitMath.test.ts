import { describe, expect, it } from 'vitest';
import { arcPath, scheduledMinutes } from './orbitMath';
describe('Orbit', () => {
  it('does not count overlapping blocks twice', () => {
    expect(scheduledMinutes([{start:60,end:180},{start:120,end:240},{start:300,end:330}])).toBe(210);
  });
  it('clamps intervals to one day', () => {
    expect(scheduledMinutes([{start:-20,end:60},{start:1380,end:1500}])).toBe(120);
  });
  it('supports a full day as two arcs', () => {
    expect((arcPath(0,1440,98).match(/ A /g)||[]).length).toBe(2);
  });
  it('skips zero-length intervals', () => {
    expect(arcPath(60,60,98)).toBe('');
    expect(scheduledMinutes([])).toBe(0);
  });
});
