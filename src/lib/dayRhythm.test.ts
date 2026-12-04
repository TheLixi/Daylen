import { describe, expect, it } from 'vitest';
import { availableWindows, dayPhase } from './dayRhythm';
describe('Daylen day rhythm', () => {
  it('uses stable local day phase boundaries', () => {
    expect([0, 299, 300, 719, 720, 1079, 1080, 1319, 1320, 1439].map(dayPhase))
      .toEqual(['night','night','morning','morning','day','day','evening','evening','night','night']);
  });
  it('merges overlap and leaves only real gaps', () => {
    expect(availableWindows([{start: 540,end:660},{start:600,end:720},{start: 780,end:840}],480,900))
      .toEqual([{start:480,end:540},{start:720,end:780},{start:840,end:900}]);
  });
  it('rounds conservatively to quarter hours', () => {
    expect(availableWindows([{start:561,end:604}], 481, 659)).toEqual([{start:495,end:555},{start:615,end:645}]);
  });
  it('omits short gaps and fully occupied ranges', () => {
    expect(availableWindows([{start: 495,end: 600}],480,615)).toEqual([]);
  });
  it('handles empty days, invalid intervals and bounds', () => {
    expect(availableWindows([{start:NaN,end:800},{start:900,end:800}],-15,1500)).toEqual([{start:0,end:1440}]);
    expect(availableWindows([], 900, 800)).toEqual([]);
    expect(availableWindows([], 0, 1440, 0)).toEqual([]);
  });
});
