import { openDB, type IDBPDatabase } from 'idb';
import { COLLECTIONS, type CollectionName, type DataSnapshot, type Settings } from '../types';
import { SCHEMA_VERSION, emptySnapshot, migrate, normalizeSettings, type BackupFile } from '../schema';
import type { LocalBackupMeta, StorageAdapter } from './adapter';

const DB_NAME = 'daylen';
/** IndexedDB structural version (object stores). Data shape is versioned by SCHEMA_VERSION. */
const DB_VERSION = 1;
const MAX_LOCAL_BACKUPS = 7;

interface BackupRecord extends LocalBackupMeta {
  payload: BackupFile;
}

export class IndexedDBAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBPDatabase> | null = null;

  private db(): Promise<IDBPDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
          for (const name of COLLECTIONS) {
            if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
          if (!db.objectStoreNames.contains('backups')) db.createObjectStore('backups', { keyPath: 'id' });
        },
      });
    }
    return this.dbPromise;
  }

  async load() {
    const db = await this.db();
    const data = emptySnapshot();
    const tx = db.transaction([...COLLECTIONS, 'meta'], 'readonly');
    await Promise.all(
      COLLECTIONS.map(async (name) => {
        (data[name] as unknown[]) = await tx.objectStore(name).getAll();
      }),
    );
    const rawSettings = await tx.objectStore('meta').get('settings');
    const storedVersion = ((await tx.objectStore('meta').get('schemaVersion')) as number | undefined) ?? SCHEMA_VERSION;
    await tx.done;

    let settings: Settings | null = rawSettings ? normalizeSettings(rawSettings) : null;
    if (storedVersion < SCHEMA_VERSION) {
      const migrated = migrate({ settings, data }, storedVersion);
      settings = migrated.settings ? normalizeSettings(migrated.settings) : null;
      const next = migrated.data as DataSnapshot;
      await this.replaceAll(next);
      if (settings) await this.saveSettings(settings);
      return { settings, data: next };
    }
    return { settings, data };
  }

  async putItems(collection: CollectionName, items: Array<{ id: string }>) {
    if (items.length === 0) return;
    const db = await this.db();
    const tx = db.transaction(collection, 'readwrite');
    await Promise.all(items.map((item) => tx.store.put(item)));
    await tx.done;
  }

  async deleteItems(collection: CollectionName, ids: string[]) {
    if (ids.length === 0) return;
    const db = await this.db();
    const tx = db.transaction(collection, 'readwrite');
    await Promise.all(ids.map((id) => tx.store.delete(id)));
    await tx.done;
  }

  async replaceAll(data: DataSnapshot) {
    const db = await this.db();
    const tx = db.transaction([...COLLECTIONS, 'meta'], 'readwrite');
    for (const name of COLLECTIONS) {
      const store = tx.objectStore(name);
      await store.clear();
      for (const item of data[name]) await store.put(item);
    }
    await tx.objectStore('meta').put(SCHEMA_VERSION, 'schemaVersion');
    await tx.done;
  }

  async saveSettings(settings: Settings) {
    const db = await this.db();
    const tx = db.transaction('meta', 'readwrite');
    await tx.store.put(settings, 'settings');
    await tx.store.put(SCHEMA_VERSION, 'schemaVersion');
    await tx.done;
  }

  async createBackup(payload: BackupFile): Promise<LocalBackupMeta> {
    const db = await this.db();
    const counts = Object.fromEntries(COLLECTIONS.map((c) => [c, payload.data[c].length])) as LocalBackupMeta['counts'];
    const record: BackupRecord = { id: `bk_${Date.now()}`, createdAt: payload.exportedAt, counts, payload };
    await db.put('backups', record);
    const all = (await db.getAll('backups')) as BackupRecord[];
    const stale = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(MAX_LOCAL_BACKUPS);
    for (const s of stale) await db.delete('backups', s.id);
    return { id: record.id, createdAt: record.createdAt, counts };
  }

  async listBackups(): Promise<LocalBackupMeta[]> {
    const db = await this.db();
    const all = (await db.getAll('backups')) as BackupRecord[];
    return all
      .map(({ id, createdAt, counts }) => ({ id, createdAt, counts }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async readBackup(id: string) {
    const db = await this.db();
    const rec = (await db.get('backups', id)) as BackupRecord | undefined;
    return rec?.payload ?? null;
  }

  async deleteBackup(id: string) {
    const db = await this.db();
    await db.delete('backups', id);
  }

  async clearAll() {
    const db = await this.db();
    const tx = db.transaction([...COLLECTIONS, 'meta'], 'readwrite');
    for (const name of COLLECTIONS) await tx.objectStore(name).clear();
    await tx.objectStore('meta').clear();
    await tx.done;
  }
}

export const storage: StorageAdapter = new IndexedDBAdapter();
