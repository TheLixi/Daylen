import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Coffee, Maximize2, Minimize2, Pause, Play, RotateCcw, Settings2, SkipForward, Timer, Trash2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, SegmentedControl, Switch } from '@/components/ui/Controls';
import { Sheet } from '@/components/ui/Sheet';
import { EmptyState } from '@/components/ui/Feedback';
import { AnimatedNumber } from '@/components/ui/Progress';
import { focusSecondsBetween } from '@/lib/stats';
import { formatDuration, isoToLocalDate, today } from '@/lib/date';
import { useReducedMotionPref } from '@/lib/hooks';
import type { FocusKind } from '@/data/types';
import { useFocusTimer } from './useFocusTimer';
import { cn } from '@/lib/cn';

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function FocusPage() {
  const t = useT();
  const locale = useLocale();
  const timer = useFocusTimer();
  const tasks = useStore((s) => s.tasks);
  const sessions = useStore((s) => s.sessions);
  const focusSettings = useStore((s) => s.settings.focus);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [full, setFull] = useState(false);
  const fullRef = useRef<HTMLDivElement>(null);
  const running = timer.endsAt !== null;
  const td = today();

  const openTasks = useMemo(() => tasks.filter((x) => !x.archived && x.status !== 'done'), [tasks]);
  const todaySeconds = focusSecondsBetween(sessions, td, td);
  const todaySessions = sessions.filter((s) => s.kind === 'focus' && isoToLocalDate(s.startedAt) === td && s.completed).length;
  const history = useMemo(() => [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 12), [sessions]);
  const task = tasks.find((x) => x.id === timer.taskId);

  // keyboard: space toggles, f toggles fullscreen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (useFocusTimer.getState().endsAt) useFocusTimer.getState().pause();
        else useFocusTimer.getState().start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.title = running ? `${fmt(timer.remaining)} · Daylen` : 'Daylen';
    return () => {
      document.title = 'Daylen';
    };
  }, [running, timer.remaining]);

  const toggleFull = async () => {
    const next = !full;
    setFull(next);
    try {
      if (next && fullRef.current?.requestFullscreen) await fullRef.current.requestFullscreen();
      else if (!next && document.fullscreenElement) await document.exitFullscreen();
    } catch {
      /* the overlay still works without the Fullscreen API (iOS) */
    }
  };
  useEffect(() => {
    const onChange = () => !document.fullscreenElement && setFull(false);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const controls = (
    <div className="flex items-center justify-center gap-4">
      <IconButton label={t('focus.reset')} onClick={timer.reset}>
        <RotateCcw size={18} />
      </IconButton>
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={running ? timer.pause : timer.start}
        className="btn-neon relative flex h-[72px] w-[72px] items-center justify-center rounded-full"
        aria-label={running ? t('focus.pause') : timer.startedAt ? t('focus.resume') : t('focus.start')}
      >
        <span className="absolute inset-0 rounded-full bg-neon/40 blur-xl" aria-hidden />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={running ? 'p' : 's'} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="relative">
            {running ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <IconButton label={t('focus.skip')} onClick={timer.skip}>
        <SkipForward size={18} />
      </IconButton>
    </div>
  );

  return (
    <div>
      <PageHeader
        back="/"
        title={t('focus.title')}
        subtitle={t('focus.cycle', { n: (timer.completedFocus % focusSettings.longBreakEvery) + 1, total: focusSettings.longBreakEvery })}
        actions={
          <>
            <IconButton label={t('focus.settings')} onClick={() => setSettingsOpen(true)}>
              <Settings2 size={17} />
            </IconButton>
            <IconButton label={t('focus.fullscreen')} onClick={toggleFull}>
              <Maximize2 size={16} />
            </IconButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="card flex flex-col items-center px-4 pb-6 pt-5">
          <SegmentedControl
            size="sm"
            value={timer.kind}
            onChange={(k: FocusKind) => timer.setKind(k)}
            options={(['focus', 'short_break', 'long_break'] as const).map((k) => ({ value: k, label: t(`focus.mode.${k}`) }))}
          />
          <TimerRing remaining={timer.remaining} planned={timer.planned} running={running} kind={timer.kind} size={280} />
          {controls}
          <label className="mt-6 w-full max-w-sm">
            <span className="mb-1.5 block text-center text-[12px] text-muted">{t('focus.task')}</span>
            <select value={timer.taskId ?? ''} onChange={(e) => timer.setTask(e.target.value || null)} className="field text-center">
              <option value="">{t('focus.noTask')}</option>
              {openTasks.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
        </section>

        <div className="flex flex-col gap-4">
          <section className="grid grid-cols-2 gap-3">
            <div className="card p-4">
              <p className="label">{t('focus.today')}</p>
              <p className="num mt-2 text-[34px]">{formatDuration(todaySeconds, locale)}</p>
            </div>
            <div className="card p-4">
              <p className="label">{t('common.completed')}</p>
              <p className="num mt-2 text-[34px]">
                <AnimatedNumber value={todaySessions} />
              </p>
              <p className="label">{t('focus.sessionsToday', { n: todaySessions })}</p>
            </div>
          </section>
          <section className="card flex-1 p-4">
            <h2 className="mb-3 text-[15px] font-medium">{t('focus.history')}</h2>
            {history.length === 0 ? (
              <EmptyState compact icon={<Timer size={24} />} title={t('focus.empty')} />
            ) : (
              <ul className="flex flex-col">
                {history.map((s) => {
                  const linked = tasks.find((x) => x.id === s.taskId);
                  return (
                    <li key={s.id} className="group flex items-center gap-3 border-b border-line/50 py-2.5 last:border-0">
                      <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl', s.kind === 'focus' ? 'bg-neon/12 text-neon' : 'bg-surface text-muted')}>
                        {s.kind === 'focus' ? <Timer size={15} /> : <Coffee size={15} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px]">{linked?.title ?? t(`focus.mode.${s.kind}`)}</p>
                        <p className="text-[11.5px] text-muted">
                          {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(s.startedAt))}
                          {!s.completed && ` · ${t('focus.partial')}`}
                        </p>
                      </div>
                      <span className="text-[13px] tabular-nums text-muted">{formatDuration(s.seconds, locale)}</span>
                      <button onClick={() => useStore.getState().deleteSession(s.id)} className="text-muted/0 group-hover:text-muted hover:!text-[#ff8a9b] focus:text-muted" aria-label={t('common.delete')}>
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* full-screen focus */}
      <div ref={fullRef}>
        <AnimatePresence>
          {full && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-[#04060a] text-[#f5f9ff]"
            >
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_45%,rgba(0,160,255,0.18),transparent_70%)]" />
              <IconButton label={t('focus.exitFullscreen')} onClick={toggleFull} className="!absolute right-5 top-[max(20px,env(safe-area-inset-top))]">
                <Minimize2 size={16} />
              </IconButton>
              <p className="relative mb-2 text-[13px] uppercase tracking-[0.2em] text-[#8996aa]">{t(`focus.mode.${timer.kind}`)}</p>
              {task && <p className="relative mb-4 max-w-md truncate px-6 text-center text-[17px]">{task.title}</p>}
              <TimerRing remaining={timer.remaining} planned={timer.planned} running={running} kind={timer.kind} size={Math.min(380, typeof window !== 'undefined' ? window.innerWidth - 60 : 380)} />
              <div className="relative">{controls}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <FocusSettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function TimerRing({ remaining, planned, running, kind, size }: { remaining: number; planned: number; running: boolean; kind: FocusKind; size: number }) {
  const reduced = useReducedMotionPref();
  const stroke = 10;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const progress = planned > 0 ? 1 - remaining / planned : 0;
  const ticks = 60;
  const color = kind === 'focus' ? 'var(--neon)' : '#67E8F9';
  return (
    <div className="relative my-7 flex items-center justify-center" style={{ width: size, height: size }}>
      <motion.div
        className="absolute inset-[12%] rounded-full"
        style={{ background: `radial-gradient(circle, color-mix(in srgb, ${color} 22%, transparent), transparent 70%)` }}
        animate={running && !reduced ? { scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] } : { scale: 1, opacity: 0.5 }}
        transition={{ duration: 4, repeat: running ? Infinity : 0, ease: 'easeInOut' }}
      />
      <svg width={size} height={size} className="absolute -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="timer-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#67E8F9" />
            <stop offset="0.6" stopColor="#00C8FF" />
            <stop offset="1" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        {Array.from({ length: ticks }).map((_, i) => {
          const a = (i / ticks) * Math.PI * 2;
          const r1 = r + stroke + 4;
          const r2 = r1 + (i % 5 === 0 ? 7 : 3);
          const lit = i / ticks <= progress;
          return (
            <line
              key={i}
              x1={size / 2 + Math.cos(a) * r1}
              y1={size / 2 + Math.sin(a) * r1}
              x2={size / 2 + Math.cos(a) * r2}
              y2={size / 2 + Math.sin(a) * r2}
              stroke={lit ? color : 'var(--line)'}
              strokeWidth={1.4}
              strokeLinecap="round"
              opacity={lit ? 0.9 : 0.6}
            />
          );
        })}
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#timer-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - progress) }}
          transition={{ duration: 0.4, ease: 'linear' }}
          style={{ filter: 'drop-shadow(0 0 10px rgba(0,200,255,0.7))' }}
        />
      </svg>
      <div className="relative text-center">
        <p className="num text-[clamp(48px,14vw,76px)] font-light" aria-live="off">
          {fmt(remaining)}
        </p>
      </div>
    </div>
  );
}

function FocusSettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const focus = useStore((s) => s.settings.focus);
  const update = useStore((s) => s.updateSettings);
  const set = (patch: Partial<typeof focus>) => update({ focus: { ...focus, ...patch } });
  const num = (v: string, min: number, max: number) => Math.max(min, Math.min(max, Number(v) || min));
  return (
    <Sheet open={open} onClose={onClose} title={t('focus.settings')} footer={<Button block variant="primary" onClick={onClose}>{t('common.done')}</Button>}>
      <div className="flex flex-col gap-4 pb-2">
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('focus.focusLength')}>
            <input type="number" min={1} max={180} value={focus.focusMinutes} onChange={(e) => set({ focusMinutes: num(e.target.value, 1, 180) })} className="field" />
          </Field>
          <Field label={t('focus.shortLength')}>
            <input type="number" min={1} max={60} value={focus.shortBreakMinutes} onChange={(e) => set({ shortBreakMinutes: num(e.target.value, 1, 60) })} className="field" />
          </Field>
          <Field label={t('focus.longLength')}>
            <input type="number" min={1} max={90} value={focus.longBreakMinutes} onChange={(e) => set({ longBreakMinutes: num(e.target.value, 1, 90) })} className="field" />
          </Field>
        </div>
        <p className="-mt-2 text-[11.5px] text-muted">{t('common.minutes')}</p>
        <Field label={t('focus.longEvery')}>
          <div className="flex items-center gap-2">
            <input type="number" min={2} max={10} value={focus.longBreakEvery} onChange={(e) => set({ longBreakEvery: num(e.target.value, 2, 10) })} className="field !w-20" />
            <span className="text-[13px] text-muted">{t('focus.sessionsBeforeLong')}</span>
          </div>
        </Field>
        <div className="flex items-center justify-between">
          <span className="text-[14px]">{t('focus.autoBreak')}</span>
          <Switch label={t('focus.autoBreak')} checked={focus.autoStartBreaks} onChange={(v) => set({ autoStartBreaks: v })} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[14px]">{t('focus.sound')}</span>
          <Switch label={t('focus.sound')} checked={focus.sound} onChange={(v) => set({ sound: v })} />
        </div>
      </div>
    </Sheet>
  );
}
