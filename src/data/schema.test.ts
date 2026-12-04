import { describe, expect, it } from 'vitest';
import { BackupError, SCHEMA_VERSION, buildBackup, normalizeSettings, parseBackup, emptySnapshot } from './schema';
import { defaultSettings } from './defaults';

describe('backup schema', () => {
  it('round-trips a backup file', () => {
    const data = emptySnapshot();
    data.tasks.push({ id: 't1' } as never);
    const file = buildBackup(defaultSettings('tr'), data);
    const parsed = parseBackup(JSON.parse(JSON.stringify(file)));
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.data.tasks).toHaveLength(1);
    expect(parsed.settings.language).toBe('tr');
  });
  it('rejects foreign or malformed files with a reason', () => {
    expect(() => parseBackup({ foo: 1 })).toThrow(BackupError);
    expect(() => parseBackup({ app: 'other', schemaVersion: 1 })).toThrow('not_daylen');
    expect(() => parseBackup({ app: 'daylen', schemaVersion: SCHEMA_VERSION + 1, data: {} })).toThrow('newer_version');
    expect(() => parseBackup({ app: 'daylen', schemaVersion: 1, data: { tasks: [{ noId: true }] } })).toThrow('invalid_format');
  });
  it('fills missing settings keys from defaults', () => {
    const s = normalizeSettings({ name: 'Ada', focus: { focusMinutes: 50 } });
    expect(s.name).toBe('Ada');
    expect(s.focus.focusMinutes).toBe(50);
    expect(s.focus.shortBreakMinutes).toBe(5);
    expect(s.dashboard.order.length).toBeGreaterThan(0);
  });
});

describe('schema migrations', () => {
  it('upgrades v1 backups so events gain recurrence fields', () => {
    const v1 = {
      app: 'daylen',
      schemaVersion: 1,
      exportedAt: '2026-11-01T00:00:00.000Z',
      settings: {},
      data: { events: [{ id: 'e1', title: 'Old', date: '2026-11-02', start: '10:00', end: '11:00' }] },
    };
    const parsed = parseBackup(v1);
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.data.events[0]).toMatchObject({ id: 'e1', recurrence: null, exceptions: [] });
  });
});
