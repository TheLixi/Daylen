import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Briefcase, Check, GraduationCap, Heart, Monitor, Moon, Scale, Sun } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useT } from '@/i18n';
import type { DashboardCardId, Purpose, ThemePref } from '@/data/types';
import { GlassHero } from '@/three/GlassHero';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { LogoMark } from '@/brand/Logo';
import { importBackupFile } from '@/features/profile/backup';
import { toast } from '@/store/useUI';

const STEPS = 5;

const PURPOSE_LAYOUT: Record<Purpose, DashboardCardId[]> = {
  work: ['focus', 'stats', 'next', 'orbit', 'goals', 'weekly', 'habits', 'quick'],
  study: ['focus', 'stats', 'next', 'orbit', 'weekly', 'habits', 'goals', 'quick'],
  personal: ['focus', 'habits', 'next', 'orbit', 'stats', 'goals', 'weekly', 'quick'],
  balance: ['focus', 'stats', 'next', 'orbit', 'habits', 'goals', 'weekly', 'quick'],
};

export function Onboarding() {
  const t = useT();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };
  const finish = () => {
    update({ onboarded: true, dashboard: { order: PURPOSE_LAYOUT[settings.purpose], hidden: [] } });
  };

  const purposes: Array<{ id: Purpose; icon: typeof Briefcase }> = [
    { id: 'work', icon: Briefcase },
    { id: 'study', icon: GraduationCap },
    { id: 'personal', icon: Heart },
    { id: 'balance', icon: Scale },
  ];
  const themes: Array<{ id: ThemePref; icon: typeof Moon; label: string }> = [
    { id: 'dark', icon: Moon, label: t('profile.theme.dark') },
    { id: 'light', icon: Sun, label: t('profile.theme.light') },
    { id: 'system', icon: Monitor, label: t('profile.theme.system') },
  ];

  return (
    <motion.div
      className="relative flex min-h-dvh flex-col overflow-hidden bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.5 }}
    >
      {/* deep blue light wash */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_55%_at_70%_20%,rgba(0,120,255,0.28),transparent_70%),radial-gradient(60%_50%_at_0%_100%,rgba(0,200,255,0.12),transparent_70%)]" />

      {/* top bar: progress segments + skip */}
      <div className="relative z-20 mx-auto flex w-full max-w-md items-center gap-3 px-6 pt-[max(18px,env(safe-area-inset-top))]">
        <div className="flex flex-1 gap-1.5" aria-label={t('onb.step', { n: step + 1, total: STEPS })}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-fg/15">
              <motion.div
                className="h-full rounded-full bg-fg"
                initial={false}
                animate={{ width: i <= step ? '100%' : '0%' }}
                transition={{ type: 'spring', stiffness: 160, damping: 24 }}
              />
            </div>
          ))}
        </div>
        {step < STEPS - 1 && (
          <button onClick={finish} className="text-[13px] text-muted hover:text-fg">
            {t('common.skip')}
          </button>
        )}
      </div>

      {/* hero glass object */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-0 z-0 mx-auto h-[66dvh] max-w-xl"
        animate={step === 0 ? { y: 0, scale: 1, opacity: 1 } : { y: '-14%', scale: 0.62, opacity: 0.75 }}
        transition={{ type: 'spring', stiffness: 90, damping: 20 }}
      >
        <GlassHero className="h-full w-full" delay={450} />
      </motion.div>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-end px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="flex flex-col"
          >
            {step === 0 && (
              <>
                <motion.h1
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 120, damping: 18 }}
                  className="whitespace-pre-line text-[44px] font-normal leading-[1.02] tracking-[-0.045em] drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]"
                >
                  {t('onb.welcome.title')}
                </motion.h1>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-3 text-[14.5px] leading-relaxed text-muted">
                  {t('onb.welcome.body')}
                </motion.p>
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-9 flex flex-col items-center gap-4">
                  <Button variant="light" size="lg" block onClick={() => go(1)}>
                    {t('onb.getStarted')}
                  </Button>
                  <button onClick={() => fileRef.current?.click()} className="text-[13px] text-muted">
                    {t('onb.haveData')} <span className="text-neon">→</span>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    hidden
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const res = await importBackupFile(file, { skipConfirm: true });
                      if (res.ok) toast(t('profile.imported'));
                    }}
                  />
                </motion.div>
              </>
            )}

            {step === 1 && (
              <StepBody title={t('onb.name.title')} body={t('onb.name.body')}>
                <input
                  autoFocus
                  value={settings.name}
                  onChange={(e) => update({ name: e.target.value.slice(0, 40) })}
                  onKeyDown={(e) => e.key === 'Enter' && go(2)}
                  placeholder={t('profile.namePlaceholder')}
                  className="field !rounded-2xl !py-4 !text-[18px]"
                  autoComplete="given-name"
                  enterKeyHint="next"
                />
              </StepBody>
            )}

            {step === 2 && (
              <StepBody title={t('onb.purpose.title')} body={t('onb.purpose.body')}>
                <div className="grid grid-cols-2 gap-2.5">
                  {purposes.map((p, i) => {
                    const active = settings.purpose === p.id;
                    const Icon = p.icon;
                    return (
                      <motion.button
                        key={p.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => update({ purpose: p.id })}
                        className={cn(
                          'relative flex flex-col items-start gap-3 rounded-[20px] border p-4 text-left transition-colors',
                          active ? 'border-neon/60 bg-neon/10 shadow-[0_0_30px_-10px_rgba(0,200,255,0.6)]' : 'glass border-line',
                        )}
                        aria-pressed={active}
                      >
                        <Icon size={20} className={active ? 'text-neon' : 'text-muted'} />
                        <span>
                          <span className="block text-[14px] font-medium">{t(`onb.purpose.${p.id}`)}</span>
                          <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{t(`onb.purpose.${p.id}.d`)}</span>
                        </span>
                        {active && (
                          <motion.span layoutId="purpose-check" className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-neon text-on-neon">
                            <Check size={12} strokeWidth={3} />
                          </motion.span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </StepBody>
            )}

            {step === 3 && (
              <StepBody title={t('onb.theme.title')} body={t('onb.theme.body')}>
                <div className="grid grid-cols-3 gap-2.5">
                  {themes.map((th) => {
                    const active = settings.theme === th.id;
                    const Icon = th.icon;
                    return (
                      <motion.button
                        key={th.id}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => update({ theme: th.id })}
                        aria-pressed={active}
                        className={cn('flex flex-col items-center gap-2 rounded-[20px] border p-3 transition-colors', active ? 'border-neon/60 bg-neon/10' : 'glass border-line')}
                      >
                        <ThemePreview kind={th.id} />
                        <span className="flex items-center gap-1.5 text-[13px] font-medium">
                          <Icon size={14} className={active ? 'text-neon' : 'text-muted'} />
                          {th.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                <div className="mt-4 flex justify-center gap-2">
                  {(['tr', 'en'] as const).map((l) => (
                    <button key={l} data-active={settings.language === l} className="chip" onClick={() => update({ language: l, weekStart: l === 'tr' ? 1 : settings.weekStart })}>
                      {l === 'tr' ? 'Türkçe' : 'English'}
                    </button>
                  ))}
                </div>
              </StepBody>
            )}

            {step === 4 && (
              <StepBody
                title={settings.name.trim() ? t('onb.ready.title', { name: settings.name.trim() }) : t('onb.ready.titleNoName')}
                body={t('onb.ready.body')}
                icon
              />
            )}

            {step > 0 && (
              <div className="mt-8 flex items-center gap-3">
                <Button size="lg" onClick={() => go(step - 1)} className="!px-5">
                  {t('nav.back')}
                </Button>
                {step < STEPS - 1 ? (
                  <Button variant="light" size="lg" block onClick={() => go(step + 1)}>
                    {t('common.next')}
                  </Button>
                ) : (
                  <Button variant="primary" size="lg" block onClick={finish}>
                    {t('onb.start')}
                  </Button>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function StepBody({ title, body, children, icon }: { title: string; body: string; children?: React.ReactNode; icon?: boolean }) {
  return (
    <div>
      {icon && (
        <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} className="mb-5">
          <LogoMark size={56} />
        </motion.div>
      )}
      <h2 className="text-[30px] font-normal leading-[1.08] tracking-[-0.04em]">{title}</h2>
      <p className="mb-6 mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
      {children}
    </div>
  );
}

function ThemePreview({ kind }: { kind: ThemePref }) {
  const dark = { bg: '#06080D', card: '#111722', line: '#202C3D' };
  const light = { bg: '#F3F6FA', card: '#FFFFFF', line: '#DBE3ED' };
  const half = kind === 'system';
  const c = kind === 'light' ? light : dark;
  return (
    <div className="relative h-20 w-full overflow-hidden rounded-xl border border-line" style={{ background: c.bg }}>
      {half && <div className="absolute inset-y-0 right-0 w-1/2" style={{ background: light.bg }} />}
      <div className="absolute left-2 right-2 top-2 h-5 rounded-md" style={{ background: 'linear-gradient(110deg,#0b2a52,#0a6fbf)' }} />
      <div className="absolute bottom-2 left-2 h-7 w-[42%] rounded-md border" style={{ background: c.card, borderColor: c.line }} />
      <div className="absolute bottom-2 right-2 h-7 w-[42%] rounded-md border" style={{ background: half ? light.card : c.card, borderColor: half ? light.line : c.line }} />
    </div>
  );
}
