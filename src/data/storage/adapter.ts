import type { CollectionName, DataSnapshot, Settings } from '../types';
import type { BackupFile } from '../schema';

export interface LocalBackupMeta {
  id: string;
  createdAt: string;
  counts: Record<CollectionName, number>;
}

/**
 * Storage boundary. Today it is backed by IndexedDB; a future cloud sync
 * (e.g. Supabase) can implement the same contract or wrap it.
 */
export interface StorageAdapter {
  load(): Promise<{ settings: Settings | null; data: DataSnapshot }>;
  putItems(collection: CollectionName, items: Array<{ id: string }>): Promise<void>;
  deleteItems(collection: CollectionName, ids: string[]): Promise<void>;
  replaceAll(data: DataSnapshot): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  createBackup(backup: BackupFile): Promise<LocalBackupMeta>;
  listBackups(): Promise<LocalBackupMeta[]>;
  readBackup(id: string): Promise<BackupFile | null>;
  deleteBackup(id: string): Promise<void>;
  clearAll(): Promise<void>;
}
