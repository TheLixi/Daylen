import { toast } from '@/store/useUI';
import { translate } from '@/i18n';
import { useStore } from '@/store/useStore';
import { isNativeShell } from '@/lib/device';

/**
 * Registers the service worker at startup (production web only) so the app
 * works offline from the very first visit, and offers updates via a toast.
 */
export function registerPwa() {
  // @capacitor/core defines window.Capacitor on the web too, so ask it directly.
  const isNative = isNativeShell();
  if (isNative || import.meta.env.MODE === 'artifact' || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  void import('virtual:pwa-register').then(({ registerSW }) => {
    const lang = () => useStore.getState().settings.language;
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        toast(translate(lang(), 'pwa.update'), {
          kind: 'info',
          persistent: true,
          action: { label: translate(lang(), 'pwa.reload'), onClick: () => void update(true) },
        });
      },
      onOfflineReady() {
        toast(translate(lang(), 'pwa.offline'), { kind: 'info' });
      },
      onRegisterError(e) {
        console.warn('[daylen] service worker registration failed', e);
      },
    });
  });
}
