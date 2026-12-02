import { describe, expect, it } from 'vitest';
import { calendarWindows } from './dayRhythm';
const now = { date: '2026-12-02', minutes: 641 };
describe('calendar window suggestions', () => {
  it('keeps today suggestions ahead of now and limits the number', () => {
    expect(calendarWindows([{start: 660,end:720},{start:780,end:810},{start:870,end:900},{start:960,end:990},{start:1050,end:1080}], now.date, now)).toEqual([{start:720,end:780},{start:810,end:870},{start:900,end:960}]);
  });
  it('shows no suggestions for past days', () => expect(calendarWindows([], '2026-12-01', now)).toEqual([]));
  it('starts future empty days at 08:00', () => expect(calendarWindows([], '2026-12-03', now)).toEqual([{start:480,end:1320}]));
  it('excludes short and past evening gaps', () => expect(calendarWindows([], now.date, {...now, minutes:1300})).toEqual([]));
});
