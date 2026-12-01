import { COLLECTIONS, type CollectionName } from '@/data/types';
import { storage } from '@/data/storage/indexeddb';
import { buildBackup, emptySnapshot } from '@/data/schema';
import { getSnapshot, useStore } from './useStore';

let queue: Promise<unknown> = Promise.resolve();
let onError: (e: unknown) => void = (e) => console.error('[daylen] persist failed', e);

function enqueue(job: () => Promise<unknown>) {
  queue = queue.then(job).catch((e) => onError(e));
  return queue;
}

/** Wait until every pending write has been flushed to IndexedDB. */
export function flush() {
  return queue;
}

export function setPersistErrorHandler(handler: (e: unknown) => void) {
  onError = handler;
}

/**
 * Loads data from IndexedDB into the store and keeps them in sync:
 * every collection change is diffed by reference so only touched records are written.
 */
export async function startPersistence() {
  try {
    const loaded = await storage.load();
    useStore.getState().hydrate(loaded);
  } catch (e) {
    // Storage blocked (private mode, sandboxed frame): keep working in memory for this session.
    console.warn('[daylen] IndexedDB unavailable, running in memory', e);
    useStore.getState().hydrate({ settings: null, data: emptySnapshot() });
    useStore.setState({ memoryOnly: true });
    return () => {};
  }

  // First run: persist seeded defaults (categories, settings).
  const initial = useStore.getState();
  enqueue(() => storage.saveSettings(initial.settings));
  enqueue(() => storage.putItems('categories', initial.categories));

  // Import and reset also flow through this diff: removed ids are deleted, new ones written.
  const unsub = useStore.subscribe((next, prev) => {
    if (next.status !== 'ready') return;
    if (next.settings !== prev.settings) {
      const s = next.settings;
      enqueue(() => storage.saveSettings(s));
    }
    for (const name of COLLECTIONS) {
      if (next[name] !== prev[name]) diffAndWrite(name, prev[name] as Array<{ id: string }>, next[name] as Array<{ id: string }>);
    }
  });

  // Auto local backup once per day (kept in IndexedDB, last 7).
  void maybeDailyBackup();

  const onHide = () => {
    if (document.visibilityState === 'hidden') void flush();
  };
  document.addEventListener('visibilitychange', onHide);

  return () => {
    unsub();
    document.removeEventListener('visibilitychange', onHide);
  };

  function diffAndWrite(name: CollectionName, prev: Array<{ id: string }>, next: Array<{ id: string }>) {
    const prevById = new Map(prev.map((x) => [x.id, x]));
    const nextIds = new Set<string>();
    const changed: Array<{ id: string }> = [];
    for (const item of next) {
      nextIds.add(item.id);
      if (prevById.get(item.id) !== item) changed.push(item);
    }
    const removed = prev.filter((x) => !nextIds.has(x.id)).map((x) => x.id);
    if (changed.length) enqueue(() => storage.putItems(name, changed));
    if (removed.length) enqueue(() => storage.deleteItems(name, removed));
  }
}

export async function createLocalBackup() {
  const st = useStore.getState();
  await flush();
  const meta = await storage.createBackup(buildBackup(st.settings, getSnapshot()));
  st.updateSettings({ lastBackupAt: meta.createdAt });
  return meta;
}

async function maybeDailyBackup() {
  const st = useStore.getState();
  if (!st.settings.onboarded) return;
  const last = st.settings.lastBackupAt;
  if (last && Date.now() - Date.parse(last) < 20 * 3600 * 1000) return;
  const hasData = st.tasks.length + st.notes.length + st.habits.length + st.goals.length + st.events.length > 0;
  if (!hasData) return;
  try {
    await createLocalBackup();
  } catch (e) {
    onError(e);
  }
}
