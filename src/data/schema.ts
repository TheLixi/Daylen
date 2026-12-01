import { COLLECTIONS, type DataSnapshot, type Settings } from './types';
import { defaultSettings } from './defaults';

/**
 * Bump this when the persisted shape changes and add a migration below.
 * Migrations run on load (IndexedDB) and on JSON import.
 */
export const SCHEMA_VERSION = 2;

export interface BackupFile {
  app: 'daylen';
  schemaVersion: number;
  exportedAt: string;
  settings: Settings;
  data: DataSnapshot;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

type Migration = (input: Record<string, unknown>) => Record<string, unknown>;

/** migrations[n] upgrades a payload from version n to n + 1 */
const migrations: Record<number, Migration> = {
  // v1 → v2: events can repeat (recurrence + exception dates)
  1: (input) => {
    const data = isObj(input.data) ? input.data : {};
    const events = Array.isArray(data.events) ? data.events : [];
    return {
      ...input,
      data: {
        ...data,
        events: events.map((e) => (isObj(e) ? { recurrence: null, exceptions: [], ...e } : e)),
      },
    };
  },
};

export function migrate(payload: Record<string, unknown>, fromVersion: number): Record<string, unknown> {
  let current = payload;
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) {
    const step = migrations[v];
    if (step) current = step(current);
  }
  return current;
}

export function emptySnapshot(): DataSnapshot {
  return { tasks: [], events: [], habits: [], goals: [], notes: [], sessions: [], categories: [] };
}

const hasId = (v: unknown) => isObj(v) && typeof v.id === 'string';

/** Merge user settings on top of defaults so missing keys never crash the UI. */
export function normalizeSettings(input: unknown): Settings {
  const base = defaultSettings();
  if (!isObj(input)) return base;
  const s = input as Partial<Settings>;
  return {
    ...base,
    ...s,
    notifications: { ...base.notifications, ...(isObj(s.notifications) ? s.notifications : {}) },
    focus: { ...base.focus, ...(isObj(s.focus) ? s.focus : {}) },
    dashboard: {
      order: Array.isArray(s.dashboard?.order) ? s.dashboard!.order : base.dashboard.order,
      hidden: Array.isArray(s.dashboard?.hidden) ? s.dashboard!.hidden : base.dashboard.hidden,
    },
    dismissedNotifications: Array.isArray(s.dismissedNotifications) ? s.dismissedNotifications : [],
  };
}

export class BackupError extends Error {}

/** Validate an imported JSON payload; throws BackupError with a readable reason. */
export function parseBackup(raw: unknown): BackupFile {
  if (!isObj(raw)) throw new BackupError('invalid_format');
  if (raw.app !== 'daylen') throw new BackupError('not_daylen');
  const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : NaN;
  if (!Number.isFinite(version)) throw new BackupError('invalid_format');
  if (version > SCHEMA_VERSION) throw new BackupError('newer_version');
  const migrated = migrate(raw, version);
  const dataIn = migrated.data;
  if (!isObj(dataIn)) throw new BackupError('invalid_format');
  const data = emptySnapshot();
  for (const name of COLLECTIONS) {
    const list = dataIn[name];
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every(hasId)) throw new BackupError('invalid_format');
    (data[name] as unknown[]) = list;
  }
  return {
    app: 'daylen',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: typeof migrated.exportedAt === 'string' ? migrated.exportedAt : new Date().toISOString(),
    settings: normalizeSettings(migrated.settings),
    data,
  };
}

export function buildBackup(settings: Settings, data: DataSnapshot): BackupFile {
  return { app: 'daylen', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), settings, data };
}
