import { BackupError, buildBackup, parseBackup, type BackupFile } from '@/data/schema';
import { storage } from '@/data/storage/indexeddb';
import { getSnapshot, useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { createLocalBackup, flush } from '@/store/persist';
import { translate, type TranslationKey } from '@/i18n';
import { isNative, shareTextFile } from '@/lib/native';

const tt = (key: TranslationKey) => translate(useStore.getState().settings.language, key);

export async function exportJSON() {
  const st = useStore.getState();
  const backup = buildBackup(st.settings, getSnapshot());
  const fileName = `daylen-backup-${backup.exportedAt.slice(0, 10)}.json`;
  if (isNative()) {
    // WebViews ignore <a download>; hand the file to the Android/iOS share sheet instead.
    await shareTextFile(fileName, JSON.stringify(backup, null, 2), 'Daylen');
    st.updateSettings({ lastBackupAt: backup.exportedAt });
    return;
  }
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  st.updateSettings({ lastBackupAt: backup.exportedAt });
}

async function applyBackup(backup: BackupFile) {
  const hasData = getSnapshot().tasks.length + getSnapshot().notes.length + getSnapshot().habits.length > 0;
  if (hasData) await createLocalBackup();
  useStore.getState().replaceAll(backup);
  await flush();
}

export async function importBackupFile(file: File, opts: { skipConfirm?: boolean } = {}): Promise<{ ok: boolean }> {
  let parsed: BackupFile;
  try {
    const text = await file.text();
    parsed = parseBackup(JSON.parse(text));
  } catch (e) {
    const code = e instanceof BackupError ? e.message : e instanceof SyntaxError ? 'invalid_format' : 'read';
    toast(tt(`profile.importError.${code}` as TranslationKey), { kind: 'error' });
    return { ok: false };
  }
  if (!opts.skipConfirm) {
    const ok = await confirmAction({
      title: tt('profile.importConfirm'),
      body: tt('profile.importConfirmBody'),
      confirmLabel: tt('profile.import'),
    });
    if (!ok) return { ok: false };
  }
  await applyBackup(parsed);
  return { ok: true };
}

export async function restoreLocalBackup(id: string) {
  const backup = await storage.readBackup(id);
  if (!backup) return false;
  const parsed = parseBackup(backup);
  useStore.getState().replaceAll(parsed);
  await flush();
  return true;
}
