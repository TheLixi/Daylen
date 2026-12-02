import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUI } from './useUI';

describe('toasts', () => {
  afterEach(() => { vi.useRealTimers(); useUI.setState({ toasts: [] }); });

  it('auto-dismisses ordinary toasts but keeps persistent ones', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const { toast } = useUI.getState();
    toast('saved');
    toast('new version ready', { kind: 'info', persistent: true, action: { label: 'Update', onClick: () => {} } });
    vi.advanceTimersByTime(60_000);
    expect(useUI.getState().toasts.map((t) => t.message)).toEqual(['new version ready']);
  });

  it('never lets a burst of toasts push a persistent one out', () => {
    vi.stubGlobal('window', globalThis);
    const { toast } = useUI.getState();
    toast('update', { persistent: true });
    for (let i = 0; i < 5; i++) toast('t' + i);
    const msgs = useUI.getState().toasts.map((t) => t.message);
    expect(msgs).toEqual(['update', 't2', 't3', 't4']);
  });
});
