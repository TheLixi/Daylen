import { afterEach, describe, expect, it } from 'vitest';
import { isNativeShell } from './device';

const g = globalThis as { window?: unknown };

describe('isNativeShell', () => {
  afterEach(() => {
    delete g.window;
  });
  it('is false on the web even though @capacitor/core defines window.Capacitor', () => {
    g.window = { Capacitor: { isNativePlatform: () => false } };
    expect(isNativeShell()).toBe(false);
  });
  it('is true inside the native app shell', () => {
    g.window = { Capacitor: { isNativePlatform: () => true } };
    expect(isNativeShell()).toBe(true);
  });
  it('is false without Capacitor', () => {
    g.window = {};
    expect(isNativeShell()).toBe(false);
  });
});
