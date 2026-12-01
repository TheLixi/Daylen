import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import '@/styles/index.css';
import { App } from './App';
import { startPersistence, setPersistErrorHandler } from '@/store/persist';
import { toast } from '@/store/useUI';
import { translate } from '@/i18n';
import { useStore } from '@/store/useStore';
import { ErrorBoundary } from './ErrorBoundary';
import { registerPwa } from './pwa';

setPersistErrorHandler((e) => {
  console.error('[daylen] persist', e);
  toast(translate(useStore.getState().settings.language, 'error.persist'), { kind: 'error' });
});
void startPersistence();
registerPwa();

// On the web the app lives under /app; inside Capacitor (dist-native) it is served from the root.
const basename = window.location.pathname.startsWith('/app') ? '/app' : '/';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {import.meta.env.MODE === 'artifact' ? (
        // Embedded preview: the host frame owns the URL, so routing stays in memory.
        <MemoryRouter>
          <App />
        </MemoryRouter>
      ) : (
        <BrowserRouter basename={basename}>
          <App />
        </BrowserRouter>
      )}
    </ErrorBoundary>
  </StrictMode>,
);
