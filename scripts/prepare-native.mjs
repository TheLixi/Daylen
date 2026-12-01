/**
 * Builds the web bundle for Capacitor: copies dist/ to dist-native/ and makes the
 * app shell (not the landing page) the root index.html. Run after `vite build`.
 *   npm run build:native
 */
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = root + 'dist';
const out = root + 'dist-native';
if (!existsSync(src + '/app/index.html')) {
  console.error('dist/app/index.html not found — run `npm run build` first.');
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
const appHtml = readFileSync(out + '/app/index.html', 'utf8');
writeFileSync(out + '/index.html', appHtml);
rmSync(out + '/app', { recursive: true, force: true });
// Native shells do not need the web service worker or Cloudflare files.
for (const f of ['sw.js', '_redirects', '_headers', 'robots.txt', 'sitemap.xml']) rmSync(out + '/' + f, { force: true });
console.log('dist-native ready for `npx cap sync`');
