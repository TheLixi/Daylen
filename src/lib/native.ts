/**
 * Thin bridge to Capacitor plugins. Everything is dynamically imported so the
 * web build never pays for native code, and every call is a no-op on the web.
 */
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

export async function nativeHaptic(strength: 'light' | 'medium' = 'light') {
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: strength === 'light' ? ImpactStyle.Light : ImpactStyle.Medium });
  } catch {
    /* haptics are optional */
  }
}

/** Writes a text file to the app cache and opens the system share sheet. */
export async function shareTextFile(fileName: string, contents: string, title: string) {
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  const written = await Filesystem.writeFile({ path: fileName, data: contents, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title, files: [written.uri], dialogTitle: title });
}

export async function setSystemBarsTheme(theme: 'dark' | 'light') {
  if (!isNative()) return;
  try {
    const { SystemBars, SystemBarsStyle } = await import('@capacitor/core');
    await SystemBars.setStyle({ style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  } catch {
    /* older shells */
  }
}

/**
 * Android hardware back button: close the top-most overlay first, then go back
 * in history, and only minimise the app from the root screen.
 */
export async function registerBackButton(handlers: { closeOverlay: () => boolean; canGoBack: () => boolean; goBack: () => void }) {
  if (!isNative()) return () => {};
  const { App } = await import('@capacitor/app');
  const handle = await App.addListener('backButton', () => {
    if (handlers.closeOverlay()) return;
    if (handlers.canGoBack()) handlers.goBack();
    else void App.minimizeApp();
  });
  return () => void handle.remove();
}
