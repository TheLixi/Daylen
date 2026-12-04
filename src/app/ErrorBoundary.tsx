import { Component, type ReactNode } from 'react';
import { translate } from '@/i18n';
import { useStore } from '@/store/useStore';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('[daylen] crashed', error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const lang = useStore.getState().settings.language;
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-xl font-semibold">{translate(lang, 'error.title')}</h1>
        <p className="max-w-sm text-sm text-muted">{translate(lang, 'error.body')}</p>
        <pre className="max-w-sm overflow-auto text-xs text-muted/70">{this.state.error.message}</pre>
        <button className="btn-neon mt-2 rounded-full px-5 py-2.5 text-sm" onClick={() => location.reload()}>
          {translate(lang, 'error.reload')}
        </button>
      </div>
    );
  }
}
