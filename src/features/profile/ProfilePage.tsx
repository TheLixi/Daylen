import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Bell, Database, Share, Download, Globe, HardDrive, Info, Monitor, Moon, Palette, Plus, RefreshCw, RotateCcw, Smartphone, Sparkles, Sun, Tag, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { SegmentedControl, Switch } from '@/components/ui/Controls';
import { Logo } from '@/brand/Logo';
import { PALETTE } from '@/data/defaults';
import { storage } from '@/data/storage/indexeddb';
import type { LocalBackupMeta } from '@/data/storage/adapter';
import { createLocalBackup, flush } from '@/store/persist';
import { useInstall } from '@/app/effects';
import { focusSecondsBetween } from '@/lib/stats';
import { formatDuration } from '@/lib/date';
import { canAddToHomeScreenIOS } from '@/lib/device';
import { cn } from '@/lib/cn';
import { Avatar } from './Avatar';
import { exportJSON, importBackupFile, restoreLocalBackup } from './backup';

const VERSION = '1.0.0';

export default function ProfilePage() {
  const t = useT();
  const locale = useLocale();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const tasks = useStore((s) => s.tasks);
  const sessions = useStore((s) => s.sessions);
  const habits = useStore((s) => s.habits);
  const install = useInstall((s) => s.prompt);
  const fileRef = useRef<HTMLInputElement>(null);
  const [backups, setBackups] = useState<LocalBackupMeta[]>([]);

  const refreshBackups = () => void storage.listBackups().then(setBackups).catch(() => setBackups([]));
  useEffect(refreshBackups, []);

  const doneCount = tasks.filter((x) => x.status === 'done').length;
  const focusTotal = focusSecondsBetween(sessions, '0000-01-01', '9999-12-31');

  const notifSupported = typeof Notification !== 'undefined';
  const toggleNotifications = async (on: boolean) => {
    if (!on) return update({ notifications: { ...settings.notifications, enabled: false } });
    if (!notifSupported) return toast(t('profile.notif.unsupported'), { kind: 'error' });
    const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (perm !== 'granted') return toast(t('profile.notif.denied'), { kind: 'error' });
    update({ notifications: { ...settings.notifications, enabled: true } });
  };

  const reset = async () => {
    const ok = await confirmAction({ title: t('profile.resetConfirm'), body: t('profile.resetBody'), confirmLabel: t('profile.reset'), danger: true, requireText: t('profile.resetWord') });
    if (!ok) return;
    useStore.getState().resetAll();
    await flush();
    toast(t('profile.resetDone'));
  };

  return (
    <div>
      <PageHeader title={t('profile.title')} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          {/* identity */}
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-5">
            <span className="pointer-events-none absolute -right-16 -top-24 h-60 w-60 rounded-full opacity-30 blur-3xl" style={{ background: settings.avatarColor }} />
            <div className="relative flex items-center gap-4">
              <Avatar size={68} />
              <div className="min-w-0 flex-1">
                <input
                  value={settings.name}
                  onChange={(e) => update({ name: e.target.value.slice(0, 40) })}
                  placeholder={t('profile.namePlaceholder')}
                  aria-label={t('profile.name')}
                  className="w-full bg-transparent text-[22px] font-semibold tracking-tight outline-none placeholder:text-muted/60"
                />
                <p className="text-[12px] text-muted">
                  {t('profile.stats', { tasks: doneCount, focus: formatDuration(focusTotal, locale), habits: habits.length })}
                </p>
              </div>
            </div>
            <div className="relative mt-4 flex flex-wrap items-center gap-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  onClick={() => update({ avatarColor: c })}
                  aria-label={c}
                  aria-pressed={settings.avatarColor === c}
                  className={cn('h-7 w-7 rounded-full transition-transform', settings.avatarColor === c && 'scale-110 ring-2 ring-fg/80 ring-offset-2 ring-offset-[var(--card)]')}
                  style={{ background: c }}
                />
              ))}
              <input
                value={settings.avatarEmoji}
                onChange={(e) => update({ avatarEmoji: [...e.target.value].slice(-2).join('').trim() })}
                placeholder="🙂"
                aria-label={t('profile.emoji')}
                className="field ml-auto !w-16 !py-1.5 text-center"
              />
            </div>
          </motion.section>

          <Section icon={<Palette size={16} />} title={t('profile.appearance')}>
            <Row label={t('profile.theme')}>
              <SegmentedControl
                size="sm"
                value={settings.theme}
                onChange={(v) => update({ theme: v })}
                options={[
                  { value: 'dark', label: <Moon size={14} aria-label={t('profile.theme.dark')} /> },
                  { value: 'light', label: <Sun size={14} aria-label={t('profile.theme.light')} /> },
                  { value: 'system', label: <Monitor size={14} aria-label={t('profile.theme.system')} /> },
                ]}
              />
            </Row>
            <Row label={t('profile.language')} icon={<Globe size={14} />}>
              <SegmentedControl
                size="sm"
                value={settings.language}
                onChange={(v) => update({ language: v })}
                options={[
                  { value: 'tr', label: 'TR' },
                  { value: 'en', label: 'EN' },
                ]}
              />
            </Row>
            <Row label={t('profile.motion')} icon={<Sparkles size={14} />}>
              <SegmentedControl
                size="sm"
                value={settings.motion}
                onChange={(v) => update({ motion: v })}
                options={[
                  { value: 'full', label: t('profile.motion.full') },
                  { value: 'reduced', label: t('profile.motion.reduced') },
                  { value: 'system', label: t('profile.motion.system') },
                ]}
              />
            </Row>
            <Row label={t('profile.weekStart')}>
              <SegmentedControl
                size="sm"
                value={settings.weekStart}
                onChange={(v) => update({ weekStart: v })}
                options={[
                  { value: 1 as const, label: t('profile.monday') },
                  { value: 0 as const, label: t('profile.sunday') },
                ]}
              />
            </Row>
          </Section>

          <Section icon={<Bell size={16} />} title={t('profile.notifications')}>
            <Row label={t('profile.notif.enable')} hint={notifSupported ? t('profile.notif.enableHint') : t('profile.notif.unsupported')}>
              <Switch label={t('profile.notif.enable')} checked={settings.notifications.enabled} onChange={toggleNotifications} disabled={!notifSupported} />
            </Row>
            {(['tasks', 'events', 'habits'] as const).map((k) => (
              <Row key={k} label={t(`profile.notif.${k}`)}>
                <Switch
                  label={t(`profile.notif.${k}`)}
                  checked={settings.notifications[k]}
                  disabled={!settings.notifications.enabled}
                  onChange={(v) => update({ notifications: { ...settings.notifications, [k]: v } })}
                />
              </Row>
            ))}
          </Section>

          <CategoriesSection />
        </div>

        <div className="flex flex-col gap-4">
          <Section icon={<Database size={16} />} title={t('profile.data')}>
            <ActionRow icon={<Download size={16} />} label={t('profile.export')} hint={t('profile.exportHint')} onClick={async () => {
                try {
                  await exportJSON();
                  toast(t('profile.exported'));
                } catch (e) {
                  // the user dismissing the share sheet also rejects; only report real failures
                  if (!/cancel/i.test(String(e))) toast(t('profile.exportFailed'), { kind: 'error' });
                }
              }}
            />
            <ActionRow icon={<Upload size={16} />} label={t('profile.import')} hint={t('profile.importHint')} onClick={() => fileRef.current?.click()} />
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const res = await importBackupFile(file);
                if (res.ok) {
                  toast(t('profile.imported'));
                  refreshBackups();
                }
              }}
            />
            <ActionRow
              icon={<HardDrive size={16} />}
              label={t('profile.backup')}
              hint={settings.lastBackupAt ? t('profile.lastBackup', { d: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(settings.lastBackupAt)) }) : t('profile.backupHint')}
              onClick={async () => {
                await createLocalBackup();
                toast(t('profile.backupCreated'));
                refreshBackups();
              }}
            />
            <div className="mt-1 rounded-2xl bg-surface/50 p-3">
              <p className="mb-2 text-[12px] font-medium text-muted">{t('profile.backups')}</p>
              {backups.length === 0 ? (
                <p className="text-[12.5px] text-muted/80">{t('profile.noBackups')}</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {backups.map((b) => (
                    <li key={b.id} className="flex items-center gap-2 text-[12.5px]">
                      <span className="flex-1 tabular-nums">{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(b.createdAt))}</span>
                      <span className="text-muted">
                        {b.counts.tasks}·{b.counts.notes}·{b.counts.habits}
                      </span>
                      <button
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-neon hover:bg-neon/10"
                        onClick={async () => {
                          const ok = await confirmAction({ title: t('profile.restoreConfirm'), confirmLabel: t('profile.restore') });
                          if (ok && (await restoreLocalBackup(b.id))) toast(t('profile.restored'));
                        }}
                      >
                        <RotateCcw size={12} /> {t('profile.restore')}
                      </button>
                      <button
                        className="p-1 text-muted hover:text-[#ff8a9b]"
                        aria-label={t('common.delete')}
                        onClick={async () => {
                          await storage.deleteBackup(b.id);
                          refreshBackups();
                        }}
                      >
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <ActionRow icon={<Trash2 size={16} />} label={t('profile.reset')} hint={t('profile.resetHint')} onClick={reset} danger />
          </Section>

          <Section icon={<Smartphone size={16} />} title={t('profile.install')}>
            {install && (
              <ActionRow
                icon={<Smartphone size={16} />}
                label={t('profile.install')}
                hint={t('profile.installHint')}
                onClick={async () => {
                  await install.prompt();
                  await install.userChoice;
                  useInstall.setState({ prompt: null });
                }}
              />
            )}
            {canAddToHomeScreenIOS() && (
              <div className="flex items-start gap-3 rounded-2xl border border-neon/30 bg-neon/5 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neon/12 text-neon">
                  <Share size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px]">{t('profile.iosInstallTitle')}</span>
                  <span className="block text-[12px] leading-relaxed text-muted">{t('profile.iosInstallSteps')}</span>
                </span>
              </div>
            )}
            <ActionRow icon={<RefreshCw size={16} />} label={t('profile.replayOnboarding')} onClick={() => update({ onboarded: false })} />
          </Section>

          <Section icon={<Info size={16} />} title={t('profile.about')}>
            <div className="flex items-center gap-3">
              <Logo size={36} />
              <span className="ml-auto rounded-full border border-line px-2.5 py-1 text-[11px] text-muted">{t('profile.version', { v: VERSION })}</span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{t('profile.aboutBody')}</p>
            <p className="mt-2 text-[12px] text-neon">{t('profile.localFirst')}</p>
            <div className="mt-5 border-t border-line/60 pt-4 text-center">
              <p className="text-[13px] italic text-fg/80">“{t('brand.slogan')}”</p>
              <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-muted">Crafted by Lixi Development</p>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-4 md:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-[14px] font-medium text-muted">
        <span className="text-neon">{icon}</span>
        {title}
      </h2>
      <div className="flex flex-col gap-2.5">{children}</div>
    </motion.section>
  );
}

function Row({ label, hint, icon, children }: { label: string; hint?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[14px]">
          {icon && <span className="text-muted">{icon}</span>}
          {label}
        </p>
        {hint && <p className="text-[11.5px] text-muted">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ActionRow({ icon, label, hint, onClick, danger }: { icon: ReactNode; label: string; hint?: string; onClick: () => void; danger?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.98 }} onClick={onClick} className={cn('flex items-center gap-3 rounded-2xl border border-line bg-surface/40 p-3 text-left transition-colors hover:border-neon/30', danger && 'hover:border-[#ff8a9b]/40')}>
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', danger ? 'bg-[#ff8a9b]/12 text-[#ff8a9b]' : 'bg-neon/12 text-neon')}>{icon}</span>
      <span className="min-w-0">
        <span className={cn('block text-[14px]', danger && 'text-[#ff8a9b]')}>{label}</span>
        {hint && <span className="block text-[11.5px] text-muted">{hint}</span>}
      </span>
    </motion.button>
  );
}

function CategoriesSection() {
  const t = useT();
  const categories = useStore((s) => s.categories);
  const { addCategory, updateCategory, deleteCategory } = useStore.getState();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const add = () => {
    const n = name.trim();
    if (!n) return;
    addCategory(n, color);
    setName('');
  };
  return (
    <Section icon={<Tag size={16} />} title={t('profile.categories')}>
      <ul className="flex flex-col gap-1.5">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-2">
            <button
              className="h-5 w-5 shrink-0 rounded-full"
              style={{ background: c.color }}
              aria-label={t('common.color')}
              onClick={() => updateCategory(c.id, { color: PALETTE[(PALETTE.indexOf(c.color) + 1) % PALETTE.length] })}
            />
            <input value={c.name} onChange={(e) => updateCategory(c.id, { name: e.target.value })} className="flex-1 bg-transparent py-1 text-[14px] outline-none" aria-label={t('profile.categoryName')} />
            <button
              onClick={async () => {
                const ok = await confirmAction({ title: t('common.confirmDelete'), body: c.name, confirmLabel: t('common.delete'), danger: true });
                if (ok) deleteCategory(c.id);
              }}
              className="p-1 text-muted hover:text-[#ff8a9b]"
              aria-label={t('common.delete')}
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex items-center gap-2">
        <button className="h-6 w-6 shrink-0 rounded-full ring-2 ring-line" style={{ background: color }} onClick={() => setColor(PALETTE[(PALETTE.indexOf(color) + 1) % PALETTE.length])} aria-label={t('common.color')} />
        <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder={t('profile.categoryName')} className="field !py-2" />
        <Button size="sm" onClick={add} icon={<Plus size={15} />} aria-label={t('profile.addCategory')} className="!h-auto" />
      </div>
    </Section>
  );
}
