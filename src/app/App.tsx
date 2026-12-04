import { useEffect, useState } from 'react';
import { toast } from '@/store/useUI';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { useStore } from '@/store/useStore';
import { useReducedMotionPref } from '@/lib/hooks';
import { ConfirmHost, Toaster } from '@/components/ui/Feedback';
import { Splash } from '@/features/onboarding/Splash';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { AppShell } from './AppShell';
import { useDocumentPreferences } from './effects';
import { useT } from '@/i18n';

export function App() {
  const status = useStore((s) => s.status);
  const onboarded = useStore((s) => s.settings.onboarded);
  const [splashDone, setSplashDone] = useState(false);
  const reduced = useReducedMotionPref();
  const t = useT();
  useDocumentPreferences();
  const memoryOnly = useStore((s) => s.memoryOnly);
  useEffect(() => {
    if (memoryOnly && splashDone) toast(t('error.memoryOnly'), { kind: 'info' });
  }, [memoryOnly, splashDone, t]);

  let screen: React.ReactNode;
  if (!splashDone || status === 'loading') screen = <Splash key="splash" ready={status !== 'loading'} onDone={() => setSplashDone(true)} />;
  else if (status === 'error')
    screen = (
      <div key="err" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-xl font-semibold">{t('error.title')}</h1>
        <p className="max-w-sm text-sm text-muted">{t('error.storage')}</p>
        <button className="btn-neon mt-2 rounded-full px-5 py-2.5 text-sm" onClick={() => location.reload()}>
          {t('error.reload')}
        </button>
      </div>
    );
  else if (!onboarded) screen = <Onboarding key="onboarding" />;
  else screen = <AppShell key="shell" />;

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <AnimatePresence mode="wait">{screen}</AnimatePresence>
      <Toaster />
      <ConfirmHost />
    </MotionConfig>
  );
}
