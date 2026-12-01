/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, existsSync } from 'node:fs';

/**
 * Daylen is a multi-page build:
 *  - `/`      → marketing landing page (index.html)
 *  - `/app/`  → the installable PWA (app/index.html, client-side routed)
 * This plugin rewrites deep links such as /app/planner to the app shell
 * in dev and preview, mirroring the Cloudflare Pages `_redirects` rule.
 */
function appFallback(): Plugin {
  const rewrite = (req: { url?: string }) => {
    const url = req.url ?? '';
    const path = url.split('?')[0];
    if (path.startsWith('/app') && !path.includes('.') && path !== '/app/index.html') {
      req.url = '/app/index.html';
    }
  };
  return {
    name: 'daylen-app-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
  };
}

/**
 * Copies the app shell to /app-shell.html so `_redirects` can rewrite deep links
 * (/app/planner …) to it. Rewriting to /app/index.html itself is rejected by
 * Cloudflare as an infinite loop, because that path normalises to /app/.
 */
function appShellCopy(outDir: string): Plugin {
  return {
    name: 'daylen-app-shell-copy',
    apply: 'build',
    closeBundle() {
      const dir = fileURLToPath(new URL(`./${outDir}/`, import.meta.url));
      if (existsSync(dir + 'app/index.html')) copyFileSync(dir + 'app/index.html', dir + 'app-shell.html');
    },
  };
}

export default defineConfig(({ mode }) => {
  /**
   * `vite build --mode artifact` produces a self-contained preview of the app
   * (relative URLs, in-memory routing, no service worker) that can be hosted
   * inside a sandboxed frame such as a claude.ai Artifact. See scripts/prepare-artifact.mjs.
   */
  const artifact = mode === 'artifact';
  return {
    base: artifact ? './' : '/',
    plugins: [
      appFallback(),
      react(),
      tailwindcss(),
      !artifact && appShellCopy('dist'),
      !artifact &&
        VitePWA({
          registerType: 'prompt',
          injectRegister: false,
          includeAssets: ['favicon.svg', 'icons/*.png', 'og.png'],
          manifest: {
            id: '/app/',
            name: 'Daylen',
            short_name: 'Daylen',
            description: 'Make every day yours. Görevler, planlayıcı, alışkanlıklar, hedefler ve odak — tek bir sakin yerde.',
            lang: 'tr',
            start_url: '/app/',
            scope: '/',
            display: 'standalone',
            orientation: 'portrait',
            background_color: '#06080D',
            theme_color: '#06080D',
            categories: ['productivity', 'lifestyle'],
            icons: [
              { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
            shortcuts: [
              { name: 'Planlayıcı', url: '/app/planner', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
              { name: 'Odak', url: '/app/focus', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
            maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
            navigateFallback: '/app/index.html',
            navigateFallbackAllowlist: [/^\/app/],
            cleanupOutdatedCaches: true,
          },
        }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1200,
      outDir: artifact ? 'dist-artifact' : 'dist',
      rollupOptions: {
        input: {
          ...(artifact ? {} : { landing: fileURLToPath(new URL('./index.html', import.meta.url)) }),
          app: fileURLToPath(new URL('./app/index.html', import.meta.url)),
        } as Record<string, string>,
      },
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
